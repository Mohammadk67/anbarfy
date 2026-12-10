// Stage 4 purchase domain: suppliers, internal purchase invoices, supplier
// ledger/payments and purchase returns. Finalized documents are immutable;
// corrections are cancellation/reversal/return documents with audit history.
// Supplier balance is always SUM(party_ledger_entries), never a stored copy.
import { normalizeName } from './inventory.js';

export function lineTotalToman(qtyMilli, unitPriceToman, discountToman = 0) {
  const gross = (BigInt(qtyMilli) * BigInt(unitPriceToman) + 500n) / 1000n;
  const total = gross - BigInt(discountToman);
  if (total < 0n || total > 1000000000000000n) throw new Error('line_total_out_of_range');
  return { grossToman: Number(gross), totalToman: Number(total) };
}
export function documentTotals({ lines, documentDiscountToman = 0, taxBps = 0, shippingToman = 0, otherChargesToman = 0 }) {
  const subtotalToman = lines.reduce((s, l) => s + l.grossToman, 0);
  const lineDiscountToman = lines.reduce((s, l) => s + l.lineDiscountToman, 0);
  const taxable = subtotalToman - lineDiscountToman - documentDiscountToman;
  if (taxable < 0) throw new Error('discount_exceeds_subtotal');
  const taxToman = Number((BigInt(taxable) * BigInt(taxBps) + 5000n) / 10000n);
  const totalToman = taxable + taxToman + shippingToman + otherChargesToman;
  if (!Number.isSafeInteger(totalToman) || totalToman < 0 || totalToman > 1000000000000000) throw new Error('total_out_of_range');
  return { subtotalToman, lineDiscountToman, documentDiscountToman, taxBps, taxToman, shippingToman, otherChargesToman, totalToman };
}

export function createPurchases(deps) {
  const { db, HttpError, requireCustomer, withLock, auditStatement, readJson,
    requireObject, cleanText, normalizeDigits, uuid, nowFn, json } = deps;
  const fa = v => String(v).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const qtyText = milli => fa(String(milli / 1000).replace(/\.?0+$/, '') || '0');
  const err = (status, code, message) => { throw new HttpError(status, code, message); };

  function parseQty(value, label = 'مقدار') {
    const text = normalizeDigits(value).trim();
    if (!/^\d+(\.\d{1,3})?$/.test(text)) err(400, 'validation', `${label} معتبر نیست و حداکثر سه رقم اعشار دارد`);
    const [whole, frac = ''] = text.split('.');
    const milli = Number(whole) * 1000 + Number((frac + '000').slice(0, 3));
    if (!Number.isSafeInteger(milli) || milli <= 0 || milli > 1000000000) err(400, 'validation', `${label} معتبر نیست`);
    return milli;
  }
  function parseMoney(value, label, { required = false, allowZero = true } = {}) {
    if (value === undefined || value === null || value === '') {
      if (required) err(400, 'validation', `${label} لازم است`);
      return allowZero ? 0 : null;
    }
    const text = normalizeDigits(value).trim().replace(/[,٬\s]/g, '');
    if (!/^\d+$/.test(text) || Number(text) > 1000000000000 || (!allowZero && Number(text) === 0)) {
      err(400, 'validation', `${label} باید مبلغ تومان کامل و ${allowZero ? 'نامنفی' : 'بزرگ‌تر از صفر'} باشد`);
    }
    return Number(text);
  }
  function parseSignedMoney(value, label) {
    if (value === undefined || value === null || value === '') return 0;
    const text = normalizeDigits(value).trim().replace(/[,٬\s]/g, '');
    if (!/^-?\d+$/.test(text) || Math.abs(Number(text)) > 1000000000000) err(400, 'validation', `${label} معتبر نیست`);
    return Number(text);
  }
  function parseTaxBps(body) {
    if (body.taxBps !== undefined && body.taxBps !== null && body.taxBps !== '') {
      const n = Number(normalizeDigits(body.taxBps));
      if (!Number.isInteger(n) || n < 0 || n > 10000) err(400, 'validation', 'نرخ مالیات معتبر نیست');
      return n;
    }
    if (body.taxPercent === undefined || body.taxPercent === null || body.taxPercent === '') return 0;
    const text = normalizeDigits(body.taxPercent).trim();
    if (!/^\d+(\.\d{1,2})?$/.test(text)) err(400, 'validation', 'درصد مالیات معتبر نیست');
    const [w, f = ''] = text.split('.');
    const bps = Number(w) * 100 + Number((f + '00').slice(0, 2));
    if (bps > 10000) err(400, 'validation', 'درصد مالیات نمی‌تواند بیش از صد باشد');
    return bps;
  }
  function parseDate(value, label, required = true) {
    if ((value === undefined || value === null || value === '') && !required) return null;
    const text = normalizeDigits(value).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(Date.parse(`${text}T00:00:00Z`))) err(400, 'validation', `${label} معتبر نیست`);
    return text;
  }
  function today() { return new Date(nowFn()).toISOString().slice(0, 10); }
  function optionalText(value, max, label) {
    if (value === undefined || value === null || String(value).trim() === '') return null;
    return cleanText(value, 1, max, label);
  }
  function clientRequestId(body) {
    if (body.clientRequestId === undefined || body.clientRequestId === null || body.clientRequestId === '') return null;
    return cleanText(body.clientRequestId, 8, 100, 'شناسه درخواست');
  }
  async function context(req, meta, csrf = false) {
    const { session, tenant } = await requireCustomer(req, meta, csrf);
    if (session.user_kind !== 'owner') err(403, 'owner_only', 'فقط مالک کسب‌وکار به خرید و تأمین‌کننده دسترسی دارد');
    const onboarding = await db.first('SELECT * FROM tenant_onboarding WHERE tenant_id=?', [tenant.id]);
    if (!onboarding) err(409, 'setup_required', 'اول راه‌اندازی نوع کسب‌وکار را کامل کنید');
    return { session, tenant };
  }
  async function audit(meta, ctx, action, entityType, entityId, before, after, reason) {
    return auditStatement(meta, { tenantId: ctx.tenant.id, actorType: 'owner', actorUserId: ctx.session.user_id,
      action, entityType, entityId, before, after, reason });
  }
  const supplierSql = `SELECT s.*, COALESCE((SELECT SUM(l.signed_amount_toman) FROM party_ledger_entries l WHERE l.tenant_id=s.tenant_id AND l.supplier_id=s.id),0) balance_toman,
    (SELECT COUNT(*) FROM purchase_invoices i WHERE i.tenant_id=s.tenant_id AND i.supplier_id=s.id AND i.status='finalized') finalized_purchases,
    (SELECT COUNT(*) FROM supplier_products sp WHERE sp.tenant_id=s.tenant_id AND sp.supplier_id=s.id AND sp.status='active') catalog_count
    FROM suppliers s`;
  const mapSupplier = r => ({ id: r.id, name: r.name, phone: r.phone, city: r.city, address: r.address,
    economicCode: r.economic_code, nationalId: r.national_id, delivererName: r.deliverer_name,
    deliveryMethod: r.delivery_method, freightCostToman: Number(r.freight_cost_toman), notes: r.notes,
    status: r.status, balanceToman: Number(r.balance_toman || 0), finalizedPurchases: Number(r.finalized_purchases || 0),
    catalogCount: Number(r.catalog_count || 0), version: r.version, createdAt: r.created_at, updatedAt: r.updated_at });
  async function getSupplier(tenantId, id, required = true) {
    const row = await db.first(`${supplierSql} WHERE s.tenant_id=? AND s.id=?`, [tenantId, id]);
    if (!row && required) err(404, 'not_found', 'تأمین‌کننده پیدا نشد');
    return row;
  }
  function supplierInput(body) {
    const deliveryMethod = body.deliveryMethod || 'at_supplier';
    if (!['at_supplier', 'by_supplier', 'two_way'].includes(deliveryMethod)) err(400, 'validation', 'روش تحویل معتبر نیست');
    return {
      name: cleanText(body.name, 2, 160, 'نام تأمین‌کننده'),
      phone: optionalText(normalizeDigits(body.phone ?? ''), 30, 'تلفن'),
      city: optionalText(body.city, 80, 'شهر'), address: optionalText(body.address, 500, 'نشانی'),
      economicCode: optionalText(normalizeDigits(body.economicCode ?? ''), 30, 'کد اقتصادی'),
      nationalId: optionalText(normalizeDigits(body.nationalId ?? ''), 30, 'شناسه ملی'),
      delivererName: optionalText(body.delivererName, 120, 'نام تحویل‌دهنده'), deliveryMethod,
      freightCostToman: parseMoney(body.freightCostToman, 'هزینه حمل پیش‌فرض'),
      notes: optionalText(body.notes, 1000, 'توضیح')
    };
  }
  const mapCatalog = r => ({ id: r.id, supplierId: r.supplier_id, name: r.name, code: r.code, categoryText: r.category_text,
    color: r.color, dimensions: r.dimensions, unitName: r.unit_name,
    purchasePriceToman: r.purchase_price_toman === null ? null : Number(r.purchase_price_toman),
    qtyPerCartonMilli: r.qty_per_carton_milli === null ? null : Number(r.qty_per_carton_milli),
    cartonPriceToman: r.carton_price_toman === null ? null : Number(r.carton_price_toman),
    notes: r.notes, status: r.status, version: r.version });
  function catalogInput(body) {
    return { name: cleanText(body.name, 1, 160, 'نام کالای تأمین‌کننده'), code: optionalText(body.code, 64, 'کد'),
      categoryText: optionalText(body.categoryText, 100, 'دسته'), color: optionalText(body.color, 60, 'رنگ'),
      dimensions: optionalText(body.dimensions, 120, 'ابعاد'), unitName: optionalText(body.unitName, 60, 'واحد'),
      purchasePriceToman: body.purchasePriceToman === '' || body.purchasePriceToman == null ? null : parseMoney(body.purchasePriceToman, 'قیمت خرید'),
      qtyPerCartonMilli: body.qtyPerCarton === '' || body.qtyPerCarton == null ? null : parseQty(body.qtyPerCarton, 'تعداد در کارتن'),
      cartonPriceToman: body.cartonPriceToman === '' || body.cartonPriceToman == null ? null : parseMoney(body.cartonPriceToman, 'قیمت کارتن'),
      notes: optionalText(body.notes, 500, 'توضیح') };
  }

  const invoiceSql = `SELECT i.*, s.name supplier_name, w.name warehouse_name,
    COALESCE((SELECT SUM(a.amount_toman) FROM supplier_payment_allocations a WHERE a.tenant_id=i.tenant_id AND a.invoice_id=i.id AND a.status='active'),0) allocated_toman,
    COALESCE((SELECT SUM(r.total_toman) FROM purchase_returns r WHERE r.tenant_id=i.tenant_id AND r.original_invoice_id=i.id AND r.status='finalized'),0) returned_toman
    FROM purchase_invoices i
    JOIN suppliers s ON s.tenant_id=i.tenant_id AND s.id=i.supplier_id
    JOIN warehouses w ON w.tenant_id=i.tenant_id AND w.id=i.warehouse_id`;
  const mapInvoice = r => {
    const allocated = Number(r.allocated_toman || 0), returned = Number(r.returned_toman || 0);
    const open = r.status === 'finalized' ? Math.max(0, Number(r.total_toman) - allocated - returned) : 0;
    return { id: r.id, supplierId: r.supplier_id, supplierName: r.supplier_name, warehouseId: r.warehouse_id,
      warehouseName: r.warehouse_name, status: r.status, documentNumber: r.document_number, documentYear: r.document_year,
      displayNumber: r.document_number ? `${fa(r.document_year)}-${fa(r.document_number)}` : 'پیش‌نویس بدون شماره',
      supplierInvoiceNumber: r.supplier_invoice_number, invoiceDate: r.invoice_date, dueDate: r.due_date,
      subtotalToman: Number(r.subtotal_toman), lineDiscountToman: Number(r.line_discount_toman),
      documentDiscountToman: Number(r.document_discount_toman), taxBps: Number(r.tax_bps), taxToman: Number(r.tax_toman),
      shippingToman: Number(r.shipping_toman), otherChargesToman: Number(r.other_charges_toman),
      totalToman: Number(r.total_toman), allocatedToman: allocated, returnedToman: returned, openToman: open,
      paymentState: r.status !== 'finalized' ? r.status : open === 0 ? 'settled' : allocated + returned > 0 ? 'partial' : 'open',
      notes: r.notes, version: r.version, createdAt: r.created_at, updatedAt: r.updated_at,
      finalizedAt: r.finalized_at, cancelledAt: r.cancelled_at, cancelReason: r.cancel_reason };
  };
  async function getInvoice(tenantId, id, required = true) {
    const row = await db.first(`${invoiceSql} WHERE i.tenant_id=? AND i.id=?`, [tenantId, id]);
    if (!row && required) err(404, 'not_found', 'فاکتور خرید پیدا نشد');
    return row;
  }
  async function invoiceItems(tenantId, invoiceId) {
    const rows = await db.all(`SELECT it.*, COALESCE((SELECT SUM(ri.qty_milli) FROM purchase_return_items ri
      JOIN purchase_returns r ON r.tenant_id=ri.tenant_id AND r.id=ri.return_id AND r.status='finalized'
      WHERE ri.tenant_id=it.tenant_id AND ri.original_item_id=it.id),0) returned_qty_milli
      FROM purchase_invoice_items it WHERE it.tenant_id=? AND it.invoice_id=? ORDER BY it.created_at, it.id`, [tenantId, invoiceId]);
    return rows.map(r => ({ id: r.id, productId: r.product_id, productName: r.product_name_snapshot,
      unitName: r.unit_name_snapshot, qtyMilli: Number(r.qty_milli), returnedQtyMilli: Number(r.returned_qty_milli || 0),
      remainingQtyMilli: Number(r.qty_milli) - Number(r.returned_qty_milli || 0),
      unitPriceToman: Number(r.unit_price_toman), lineDiscountToman: Number(r.line_discount_toman),
      lineTotalToman: Number(r.line_total_toman) }));
  }
  async function validateInvoiceInput(ctx, body) {
    if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 200) err(400, 'validation', 'فاکتور خرید دست‌کم یک قلم کالا لازم دارد');
    const supplier = await getSupplier(ctx.tenant.id, String(body.supplierId || ''));
    if (supplier.status !== 'active') err(409, 'invalid_state', 'تأمین‌کننده بایگانی است و برای خرید تازه اول آن را فعال کنید');
    const warehouse = await db.first('SELECT * FROM warehouses WHERE tenant_id=? AND id=?', [ctx.tenant.id, String(body.warehouseId || '')]);
    if (!warehouse) err(404, 'not_found', 'انبار پیدا نشد');
    if (warehouse.status !== 'active') err(409, 'invalid_state', 'انبار مقصد فعال نیست');
    const seen = new Set(); const lines = [];
    for (const raw of body.items) {
      if (!raw || typeof raw !== 'object') err(400, 'validation', 'قلم فاکتور معتبر نیست');
      const productId = String(raw.productId || '');
      if (seen.has(productId)) err(400, 'validation', 'هر کالا در یک فاکتور فقط یک ردیف دارد و مقدارها را در همان ردیف جمع کنید');
      seen.add(productId);
      const product = await db.first(`SELECT p.*, u.name unit_name FROM products p JOIN units u ON u.tenant_id=p.tenant_id AND u.id=p.unit_id
        WHERE p.tenant_id=? AND p.id=?`, [ctx.tenant.id, productId]);
      if (!product) err(404, 'not_found', 'یکی از کالاهای فاکتور پیدا نشد');
      if (product.status !== 'active') err(409, 'invalid_state', `کالای ${product.name} فعال نیست و نمی‌توان برای آن خرید ثبت کرد`);
      const qtyMilli = raw.qtyMilli !== undefined ? Number(raw.qtyMilli) : parseQty(raw.quantity, `مقدار ${product.name}`);
      if (!Number.isInteger(qtyMilli) || qtyMilli <= 0 || qtyMilli > 1000000000) err(400, 'validation', `مقدار ${product.name} معتبر نیست`);
      const unitPriceToman = parseMoney(raw.unitPriceToman, `قیمت خرید ${product.name}`, { required: true });
      const lineDiscountToman = parseMoney(raw.lineDiscountToman, `تخفیف ردیف ${product.name}`);
      let calc;
      try { calc = lineTotalToman(qtyMilli, unitPriceToman, lineDiscountToman); }
      catch { err(400, 'validation', `تخفیف ردیف ${product.name} از مبلغ ردیف بیشتر است یا مبلغ ردیف بیش از حد بزرگ است`); }
      lines.push({ id: uuid(), productId, productName: product.name, unitName: product.unit_name, qtyMilli,
        unitPriceToman, lineDiscountToman, grossToman: calc.grossToman, lineTotalToman: calc.totalToman });
    }
    let totals;
    try {
      totals = documentTotals({ lines, documentDiscountToman: parseMoney(body.documentDiscountToman, 'تخفیف کلی'),
        taxBps: parseTaxBps(body), shippingToman: parseMoney(body.shippingToman, 'هزینه حمل'),
        otherChargesToman: parseMoney(body.otherChargesToman, 'سایر هزینه‌ها') });
    } catch { err(400, 'validation', 'تخفیف کلی از جمع فاکتور بیشتر است یا مبلغ نهایی معتبر نیست'); }
    return { supplier, warehouse, lines, totals,
      invoiceDate: parseDate(body.invoiceDate || today(), 'تاریخ فاکتور'),
      dueDate: parseDate(body.dueDate, 'تاریخ سررسید', false),
      supplierInvoiceNumber: optionalText(normalizeDigits(body.supplierInvoiceNumber ?? ''), 80, 'شماره فاکتور تأمین‌کننده'),
      notes: optionalText(body.notes, 1000, 'توضیح') };
  }
  function invoiceHeaderParams(v) {
    return [v.supplier.id, v.warehouse.id, v.supplierInvoiceNumber, v.invoiceDate, v.dueDate,
      v.totals.subtotalToman, v.totals.lineDiscountToman, v.totals.documentDiscountToman, v.totals.taxBps,
      v.totals.taxToman, v.totals.shippingToman, v.totals.otherChargesToman, v.totals.totalToman, v.notes];
  }
  function invoiceItemStatements(tenantId, invoiceId, lines, now) {
    return lines.map(l => ({ sql: `INSERT INTO purchase_invoice_items(tenant_id,id,invoice_id,product_id,product_name_snapshot,unit_name_snapshot,qty_milli,unit_price_toman,line_discount_toman,line_total_toman,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`, params: [tenantId, l.id, invoiceId, l.productId, l.productName, l.unitName, l.qtyMilli, l.unitPriceToman, l.lineDiscountToman, l.lineTotalToman, now] }));
  }

  const returnSql = `SELECT r.*, s.name supplier_name, w.name warehouse_name, i.document_number original_number, i.document_year original_year
    FROM purchase_returns r JOIN suppliers s ON s.tenant_id=r.tenant_id AND s.id=r.supplier_id
    JOIN warehouses w ON w.tenant_id=r.tenant_id AND w.id=r.warehouse_id
    JOIN purchase_invoices i ON i.tenant_id=r.tenant_id AND i.id=r.original_invoice_id`;
  const mapReturn = r => ({ id: r.id, supplierId: r.supplier_id, supplierName: r.supplier_name, warehouseId: r.warehouse_id,
    warehouseName: r.warehouse_name, originalInvoiceId: r.original_invoice_id,
    originalDisplayNumber: r.original_number ? `${fa(r.original_year)}-${fa(r.original_number)}` : '',
    status: r.status, documentNumber: r.document_number, documentYear: r.document_year,
    displayNumber: r.document_number ? `${fa(r.document_year)}-${fa(r.document_number)}` : 'پیش‌نویس بدون شماره',
    returnDate: r.return_date, reason: r.reason, subtotalToman: Number(r.subtotal_toman),
    lineDiscountToman: Number(r.line_discount_toman), documentDiscountToman: Number(r.document_discount_toman),
    taxToman: Number(r.tax_toman), shippingToman: Number(r.shipping_toman), totalToman: Number(r.total_toman),
    notes: r.notes, version: r.version, createdAt: r.created_at, finalizedAt: r.finalized_at,
    cancelledAt: r.cancelled_at, cancelReason: r.cancel_reason });
  async function getReturn(tenantId, id, required = true) {
    const row = await db.first(`${returnSql} WHERE r.tenant_id=? AND r.id=?`, [tenantId, id]);
    if (!row && required) err(404, 'not_found', 'سند برگشت خرید پیدا نشد');
    return row;
  }
  async function returnItems(tenantId, returnId) {
    const rows = await db.all('SELECT * FROM purchase_return_items WHERE tenant_id=? AND return_id=? ORDER BY created_at,id', [tenantId, returnId]);
    return rows.map(r => ({ id: r.id, originalItemId: r.original_item_id, productId: r.product_id,
      productName: r.product_name_snapshot, unitName: r.unit_name_snapshot, qtyMilli: Number(r.qty_milli),
      unitPriceToman: Number(r.unit_price_toman), lineDiscountToman: Number(r.line_discount_toman),
      lineTotalToman: Number(r.line_total_toman) }));
  }
  async function validateReturnInput(ctx, body, excludeReturnId = null) {
    const invoice = await getInvoice(ctx.tenant.id, String(body.originalInvoiceId || ''));
    if (invoice.status !== 'finalized') err(409, 'invalid_state', 'برگشت خرید فقط برای فاکتور خرید نهایی‌شده ثبت می‌شود');
    const warehouseId = String(body.warehouseId || invoice.warehouse_id);
    const warehouse = await db.first('SELECT * FROM warehouses WHERE tenant_id=? AND id=?', [ctx.tenant.id, warehouseId]);
    if (!warehouse) err(404, 'not_found', 'انبار پیدا نشد');
    if (warehouse.status !== 'active') err(409, 'invalid_state', 'انبار برگشت فعال نیست');
    if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 200) err(400, 'validation', 'برگشت خرید دست‌کم یک قلم لازم دارد');
    const originalItems = await invoiceItems(ctx.tenant.id, invoice.id);
    const byId = new Map(originalItems.map(x => [x.id, x]));
    const seen = new Set(); const lines = [];
    for (const raw of body.items) {
      const originalItemId = String(raw?.originalItemId || '');
      if (seen.has(originalItemId)) err(400, 'validation', 'هر ردیف فاکتور اصلی در برگشت فقط یک بار می‌آید');
      seen.add(originalItemId);
      const original = byId.get(originalItemId);
      if (!original) err(404, 'not_found', 'ردیف فاکتور اصلی پیدا نشد');
      let already = original.returnedQtyMilli;
      if (excludeReturnId) {
        const own = await db.first(`SELECT COALESCE(SUM(ri.qty_milli),0) q FROM purchase_return_items ri
          JOIN purchase_returns r ON r.tenant_id=ri.tenant_id AND r.id=ri.return_id AND r.status='finalized'
          WHERE ri.tenant_id=? AND ri.return_id=? AND ri.original_item_id=?`, [ctx.tenant.id, excludeReturnId, originalItemId]);
        already -= Number(own.q || 0);
      }
      const qtyMilli = raw.qtyMilli !== undefined ? Number(raw.qtyMilli) : parseQty(raw.quantity, `مقدار برگشت ${original.productName}`);
      if (!Number.isInteger(qtyMilli) || qtyMilli <= 0) err(400, 'validation', `مقدار برگشت ${original.productName} معتبر نیست`);
      if (qtyMilli > original.qtyMilli - already) {
        err(409, 'return_exceeds_original', `مقدار برگشت ${original.productName} از مقدار باقی‌مانده فاکتور اصلی بیشتر است و حداکثر ${qtyText(original.qtyMilli - already)} ${original.unitName} قابل برگشت است`);
      }
      const gross = lineTotalToman(qtyMilli, original.unitPriceToman, 0).grossToman;
      const lineDiscountToman = original.qtyMilli === qtyMilli && already === 0
        ? original.lineDiscountToman
        : Number((BigInt(original.lineDiscountToman) * BigInt(qtyMilli) + BigInt(original.qtyMilli) / 2n) / BigInt(original.qtyMilli));
      const calc = lineTotalToman(qtyMilli, original.unitPriceToman, Math.min(lineDiscountToman, gross));
      lines.push({ id: uuid(), originalItemId, productId: original.productId, productName: original.productName,
        unitName: original.unitName, qtyMilli, unitPriceToman: original.unitPriceToman,
        lineDiscountToman: Math.min(lineDiscountToman, gross), grossToman: calc.grossToman, lineTotalToman: calc.totalToman });
    }
    const documentDiscountToman = parseMoney(body.documentDiscountToman, 'تخفیف کلی برگشت');
    const taxToman = parseMoney(body.taxToman, 'مالیات برگشت');
    const shippingToman = parseMoney(body.shippingToman, 'هزینه حمل برگشت');
    const subtotalToman = lines.reduce((s, l) => s + l.grossToman, 0);
    const lineDiscountToman = lines.reduce((s, l) => s + l.lineDiscountToman, 0);
    const totalToman = subtotalToman - lineDiscountToman - documentDiscountToman + taxToman + shippingToman;
    if (totalToman < 0 || !Number.isSafeInteger(totalToman)) err(400, 'validation', 'مبلغ نهایی برگشت معتبر نیست');
    const prior = await db.first(`SELECT COALESCE(SUM(total_toman),0) total FROM purchase_returns
      WHERE tenant_id=? AND original_invoice_id=? AND status='finalized' AND id<>?`,
      [ctx.tenant.id, invoice.id, excludeReturnId || '']);
    if (Number(prior.total) + totalToman > Number(invoice.total_toman)) {
      err(409, 'return_exceeds_original', 'جمع مبلغ برگشت‌ها نمی‌تواند از مبلغ فاکتور خرید اصلی بیشتر شود');
    }
    return { invoice, warehouse, lines, totals: { subtotalToman, lineDiscountToman, documentDiscountToman, taxToman, shippingToman, totalToman },
      returnDate: parseDate(body.returnDate || today(), 'تاریخ برگشت'),
      reason: cleanText(body.reason, 2, 500, 'دلیل برگشت'), notes: optionalText(body.notes, 1000, 'توضیح') };
  }
  function returnItemStatements(tenantId, returnId, lines, now) {
    return lines.map(l => ({ sql: `INSERT INTO purchase_return_items(tenant_id,id,return_id,original_item_id,product_id,product_name_snapshot,unit_name_snapshot,qty_milli,unit_price_toman,line_discount_toman,line_total_toman,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, params: [tenantId, l.id, returnId, l.originalItemId, l.productId, l.productName, l.unitName, l.qtyMilli, l.unitPriceToman, l.lineDiscountToman, l.lineTotalToman, now] }));
  }

  const mapPayment = r => ({ id: r.id, supplierId: r.supplier_id, supplierName: r.supplier_name, kind: r.kind,
    status: r.status, amountToman: Number(r.amount_toman), method: r.method, paymentDate: r.payment_date,
    reference: r.reference, notes: r.notes, reversalOfId: r.reversal_of_id, reversalReason: r.reversal_reason,
    allocatedToman: Number(r.allocated_toman || 0), createdAt: r.created_at, version: r.version });
  const paymentSql = `SELECT p.*, s.name supplier_name,
    COALESCE((SELECT SUM(a.amount_toman) FROM supplier_payment_allocations a WHERE a.tenant_id=p.tenant_id AND a.payment_id=p.id AND a.status='active'),0) allocated_toman
    FROM supplier_payments p JOIN suppliers s ON s.tenant_id=p.tenant_id AND s.id=p.supplier_id`;
  async function getPayment(tenantId, id, required = true) {
    const row = await db.first(`${paymentSql} WHERE p.tenant_id=? AND p.id=?`, [tenantId, id]);
    if (!row && required) err(404, 'not_found', 'پرداخت تأمین‌کننده پیدا نشد');
    return row;
  }
  function ledgerStatement(ctx, supplierId, entryType, signedAmount, sourceType, sourceId, occurredDate, notes, now) {
    if (signedAmount === 0) return null;
    return { sql: `INSERT INTO party_ledger_entries(tenant_id,id,supplier_id,entry_type,signed_amount_toman,source_type,source_id,occurred_date,notes,actor_user_id,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`, params: [ctx.tenant.id, uuid(), supplierId, entryType, signedAmount, sourceType, sourceId, occurredDate, notes || null, ctx.session.user_id, now] };
  }
  async function stockStatements(ctx, { warehouseId, items, sign, movementType, sourceType, sourceId, reason, now }) {
    const stmts = []; const groupId = uuid();
    for (const item of items) {
      const balance = await db.first('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=? AND warehouse_id=?',
        [ctx.tenant.id, item.productId, warehouseId]);
      const beforeQty = Number(balance?.qty_milli || 0);
      const delta = sign * item.qtyMilli;
      const afterQty = beforeQty + delta;
      if (afterQty < 0) {
        err(409, 'negative_stock', `موجودی ${item.productName} در انبار انتخاب‌شده کافی نیست و موجودی فعلی ${qtyText(beforeQty)} ${item.unitName} است و این سند موجودی را منفی نمی‌کند`);
      }
      stmts.push({ sql: `INSERT INTO stock_balances(tenant_id,product_id,warehouse_id,qty_milli,updated_at,version) VALUES (?,?,?,?,?,1)
        ON CONFLICT(tenant_id,product_id,warehouse_id) DO UPDATE SET qty_milli=excluded.qty_milli,updated_at=excluded.updated_at,version=stock_balances.version+1`,
        params: [ctx.tenant.id, item.productId, warehouseId, afterQty, now] });
      stmts.push({ sql: `INSERT INTO stock_movements(tenant_id,id,product_id,warehouse_id,movement_type,qty_delta_milli,balance_after_milli,movement_group_id,source_type,source_id,source_item_id,unit_cost_toman,reason,actor_user_id,created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, params: [ctx.tenant.id, uuid(), item.productId, warehouseId, movementType, delta, afterQty,
        groupId, sourceType, sourceId, item.id, item.unitPriceToman ?? null, reason, ctx.session.user_id, now] });
    }
    return stmts;
  }
  async function nextDocumentNumber(ctx, docType, date, now) {
    const yearKey = date.slice(0, 4);
    const row = await db.first('SELECT next_number FROM document_sequences WHERE tenant_id=? AND doc_type=? AND year_key=?',
      [ctx.tenant.id, docType, yearKey]);
    const number = Number(row?.next_number || 1);
    const stmt = { sql: `INSERT INTO document_sequences(tenant_id,doc_type,year_key,next_number,updated_at) VALUES (?,?,?,?,?)
      ON CONFLICT(tenant_id,doc_type,year_key) DO UPDATE SET next_number=excluded.next_number,updated_at=excluded.updated_at`,
      params: [ctx.tenant.id, docType, yearKey, number + 1, now] };
    return { yearKey, number, stmt };
  }

  async function handle(req, url, meta) {
    const path = url.pathname;
    if (!path.startsWith('/api/purchases')) return null;
    if (req.method === 'DELETE') err(405, 'delete_forbidden', 'حذف تأمین‌کننده و سند خرید مجاز نیست و فقط بایگانی، برگشت یا سند اصلاحی ثبت می‌شود');
    const ctx = await context(req, meta, req.method !== 'GET');
    const execute = async () => {
      const now = nowFn();

      if (req.method === 'GET' && path === '/api/purchases/bootstrap') {
        const [suppliers, products, warehouses, summary] = await Promise.all([
          db.all(`${supplierSql} WHERE s.tenant_id=? ORDER BY s.status,s.normalized_name`, [ctx.tenant.id]),
          db.all(`SELECT p.id,p.name,p.code,p.barcode,p.purchase_price_toman,p.status,u.name unit_name,
            COALESCE((SELECT SUM(b.qty_milli) FROM stock_balances b WHERE b.tenant_id=p.tenant_id AND b.product_id=p.id),0) total_qty_milli
            FROM products p JOIN units u ON u.tenant_id=p.tenant_id AND u.id=p.unit_id
            WHERE p.tenant_id=? ORDER BY p.status,p.normalized_name`, [ctx.tenant.id]),
          db.all('SELECT * FROM warehouses WHERE tenant_id=? ORDER BY is_default DESC,status,normalized_name', [ctx.tenant.id]),
          db.first(`SELECT
            (SELECT COUNT(*) FROM suppliers WHERE tenant_id=? AND status='active') active_suppliers,
            (SELECT COALESCE(SUM(signed_amount_toman),0) FROM party_ledger_entries WHERE tenant_id=?) net_balance,
            (SELECT COUNT(*) FROM purchase_invoices WHERE tenant_id=? AND status='draft') draft_invoices,
            (SELECT COUNT(*) FROM purchase_invoices WHERE tenant_id=? AND status='finalized') finalized_invoices,
            (SELECT COALESCE(SUM(total_toman),0) FROM purchase_invoices WHERE tenant_id=? AND status='finalized') finalized_total,
            (SELECT COALESCE(SUM(amount_toman),0) FROM supplier_payments WHERE tenant_id=? AND kind='payment' AND status='posted') payments_total`,
            [ctx.tenant.id, ctx.tenant.id, ctx.tenant.id, ctx.tenant.id, ctx.tenant.id, ctx.tenant.id])
        ]);
        const openRows = await db.all(`${invoiceSql} WHERE i.tenant_id=? AND i.status='finalized'`, [ctx.tenant.id]);
        const open = openRows.map(mapInvoice).filter(x => x.openToman > 0);
        return json({ ok: true, suppliers: suppliers.map(mapSupplier),
          products: products.map(p => ({ id: p.id, name: p.name, code: p.code, barcode: p.barcode, status: p.status,
            unitName: p.unit_name, purchasePriceToman: p.purchase_price_toman === null ? null : Number(p.purchase_price_toman),
            totalQtyMilli: Number(p.total_qty_milli || 0) })),
          warehouses: warehouses.map(w => ({ id: w.id, name: w.name, status: w.status, isDefault: Boolean(w.is_default) })),
          summary: { activeSuppliers: Number(summary.active_suppliers), netBalanceToman: Number(summary.net_balance),
            draftInvoices: Number(summary.draft_invoices), finalizedInvoices: Number(summary.finalized_invoices),
            finalizedTotalToman: Number(summary.finalized_total), paymentsTotalToman: Number(summary.payments_total),
            openInvoices: open.length, openToman: open.reduce((s, x) => s + x.openToman, 0) } });
      }

      if (req.method === 'GET' && path === '/api/purchases/suppliers') {
        const q = normalizeName(url.searchParams.get('q') || '');
        const status = url.searchParams.get('status') || '';
        const balance = url.searchParams.get('balance') || '';
        let rows = await db.all(`${supplierSql} WHERE s.tenant_id=? ORDER BY s.status,s.normalized_name`, [ctx.tenant.id]);
        rows = rows.filter(r => (!q || r.normalized_name.includes(q) || normalizeName(r.phone || '').includes(q) || normalizeName(r.city || '').includes(q))
          && (!status || r.status === status)
          && (!balance || (balance === 'payable' && Number(r.balance_toman) > 0) || (balance === 'credit' && Number(r.balance_toman) < 0) || (balance === 'zero' && Number(r.balance_toman) === 0)));
        return json({ ok: true, items: rows.map(mapSupplier) });
      }
      if (req.method === 'POST' && path === '/api/purchases/suppliers') {
        const body = await readJson(req);
        requireObject(body, ['name','phone','city','address','economicCode','nationalId','delivererName','deliveryMethod','freightCostToman','notes','openingBalanceToman','clientRequestId']);
        const requestId = clientRequestId(body);
        if (requestId) {
          const existing = await db.first(`${supplierSql} WHERE s.tenant_id=? AND s.client_request_id=?`, [ctx.tenant.id, requestId]);
          if (existing) return json({ ok: true, item: mapSupplier(existing), duplicate: true, message: 'این تأمین‌کننده قبلاً با همین درخواست ثبت شده بود' });
        }
        const input = supplierInput(body);
        const opening = parseSignedMoney(body.openingBalanceToman, 'مانده اول دوره');
        const duplicate = await db.first('SELECT id,status FROM suppliers WHERE tenant_id=? AND normalized_name=?', [ctx.tenant.id, normalizeName(input.name)]);
        if (duplicate) err(409, 'duplicate', duplicate.status === 'archived'
          ? 'تأمین‌کننده‌ای با همین نام بایگانی شده است و از فهرست بایگانی آن را دوباره فعال کنید'
          : 'تأمین‌کننده‌ای با همین نام از قبل وجود دارد');
        const id = uuid();
        const stmts = [{ sql: `INSERT INTO suppliers(tenant_id,id,name,normalized_name,phone,city,address,economic_code,national_id,deliverer_name,delivery_method,freight_cost_toman,notes,status,client_request_id,version,created_at,updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'active',?,1,?,?)`, params: [ctx.tenant.id, id, input.name, normalizeName(input.name), input.phone, input.city,
          input.address, input.economicCode, input.nationalId, input.delivererName, input.deliveryMethod, input.freightCostToman, input.notes, requestId, now, now] }];
        const openingStmt = ledgerStatement(ctx, id, 'opening', opening, 'supplier', id, today(), 'مانده اول دوره تأمین‌کننده', now);
        if (openingStmt) stmts.push(openingStmt);
        stmts.push(await audit(meta, ctx, 'purchase.supplier_create', 'supplier', id, null, { ...input, openingBalanceToman: opening, status: 'active' }));
        await db.batch(stmts);
        return json({ ok: true, item: mapSupplier(await getSupplier(ctx.tenant.id, id)), message: 'تأمین‌کننده ثبت شد' }, 201);
      }
      const supplierMatch = path.match(/^\/api\/purchases\/suppliers\/([^/]+)$/);
      const supplierStatusMatch = path.match(/^\/api\/purchases\/suppliers\/([^/]+)\/status$/);
      const supplierCatalogMatch = path.match(/^\/api\/purchases\/suppliers\/([^/]+)\/catalog(?:\/([^/]+))?$/);
      const supplierCatalogStatusMatch = path.match(/^\/api\/purchases\/suppliers\/([^/]+)\/catalog\/([^/]+)\/status$/);
      if (req.method === 'GET' && supplierMatch) {
        const id = decodeURIComponent(supplierMatch[1]);
        const supplier = await getSupplier(ctx.tenant.id, id);
        const [invoices, returns, payments, catalog, ledger] = await Promise.all([
          db.all(`${invoiceSql} WHERE i.tenant_id=? AND i.supplier_id=? ORDER BY i.invoice_date DESC,i.created_at DESC LIMIT 100`, [ctx.tenant.id, id]),
          db.all(`${returnSql} WHERE r.tenant_id=? AND r.supplier_id=? ORDER BY r.return_date DESC,r.created_at DESC LIMIT 100`, [ctx.tenant.id, id]),
          db.all(`${paymentSql} WHERE p.tenant_id=? AND p.supplier_id=? ORDER BY p.payment_date DESC,p.created_at DESC LIMIT 100`, [ctx.tenant.id, id]),
          db.all('SELECT * FROM supplier_products WHERE tenant_id=? AND supplier_id=? ORDER BY status,normalized_name', [ctx.tenant.id, id]),
          db.all('SELECT * FROM party_ledger_entries WHERE tenant_id=? AND supplier_id=? ORDER BY occurred_date DESC,created_at DESC LIMIT 100', [ctx.tenant.id, id])
        ]);
        return json({ ok: true, item: mapSupplier(supplier), invoices: invoices.map(mapInvoice), returns: returns.map(mapReturn),
          payments: payments.map(mapPayment), catalog: catalog.map(mapCatalog),
          ledger: ledger.map(r => ({ id: r.id, entryType: r.entry_type, signedAmountToman: Number(r.signed_amount_toman),
            sourceType: r.source_type, sourceId: r.source_id, occurredDate: r.occurred_date, notes: r.notes, createdAt: r.created_at })) });
      }
      if (req.method === 'PUT' && supplierMatch) {
        const body = await readJson(req);
        requireObject(body, ['name','phone','city','address','economicCode','nationalId','delivererName','deliveryMethod','freightCostToman','notes']);
        const id = decodeURIComponent(supplierMatch[1]);
        const before = await getSupplier(ctx.tenant.id, id);
        const input = supplierInput(body);
        const duplicate = await db.first('SELECT id FROM suppliers WHERE tenant_id=? AND normalized_name=? AND id<>?', [ctx.tenant.id, normalizeName(input.name), id]);
        if (duplicate) err(409, 'duplicate', 'تأمین‌کننده دیگری با همین نام وجود دارد');
        await db.batch([{ sql: `UPDATE suppliers SET name=?,normalized_name=?,phone=?,city=?,address=?,economic_code=?,national_id=?,deliverer_name=?,delivery_method=?,freight_cost_toman=?,notes=?,updated_at=?,version=version+1
          WHERE tenant_id=? AND id=?`, params: [input.name, normalizeName(input.name), input.phone, input.city, input.address, input.economicCode,
          input.nationalId, input.delivererName, input.deliveryMethod, input.freightCostToman, input.notes, now, ctx.tenant.id, id] },
          await audit(meta, ctx, 'purchase.supplier_update', 'supplier', id, mapSupplier(before), input)]);
        return json({ ok: true, item: mapSupplier(await getSupplier(ctx.tenant.id, id)), message: 'تأمین‌کننده ویرایش شد' });
      }
      if (req.method === 'POST' && supplierStatusMatch) {
        const body = await readJson(req); requireObject(body, ['status']);
        if (!['active', 'archived'].includes(body.status)) err(400, 'validation', 'وضعیت تأمین‌کننده معتبر نیست');
        const id = decodeURIComponent(supplierStatusMatch[1]);
        const before = await getSupplier(ctx.tenant.id, id);
        await db.batch([{ sql: 'UPDATE suppliers SET status=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=?', params: [body.status, now, ctx.tenant.id, id] },
          await audit(meta, ctx, 'purchase.supplier_status', 'supplier', id, { status: before.status, balanceToman: Number(before.balance_toman) }, { status: body.status })]);
        return json({ ok: true, item: mapSupplier(await getSupplier(ctx.tenant.id, id)),
          message: body.status === 'active' ? 'تأمین‌کننده دوباره فعال شد' : 'تأمین‌کننده بایگانی شد و مانده و سابقه او حفظ می‌شود' });
      }
      if ((req.method === 'POST' || req.method === 'PUT') && supplierCatalogMatch) {
        const body = await readJson(req);
        requireObject(body, ['name','code','categoryText','color','dimensions','unitName','purchasePriceToman','qtyPerCarton','cartonPriceToman','notes']);
        const supplierId = decodeURIComponent(supplierCatalogMatch[1]);
        await getSupplier(ctx.tenant.id, supplierId);
        const input = catalogInput(body);
        const params = [input.name, normalizeName(input.name), input.code, input.categoryText, input.color, input.dimensions,
          input.unitName, input.purchasePriceToman, input.qtyPerCartonMilli, input.cartonPriceToman, input.notes];
        if (req.method === 'POST' && !supplierCatalogMatch[2]) {
          const id = uuid();
          await db.batch([{ sql: `INSERT INTO supplier_products(tenant_id,id,supplier_id,name,normalized_name,code,category_text,color,dimensions,unit_name,purchase_price_toman,qty_per_carton_milli,carton_price_toman,notes,status,version,created_at,updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,'active',1,?,?)`, params: [ctx.tenant.id, id, supplierId, ...params, now, now] },
            await audit(meta, ctx, 'purchase.supplier_catalog_create', 'supplier_product', id, null, { supplierId, ...input })]);
          const row = await db.first('SELECT * FROM supplier_products WHERE tenant_id=? AND id=?', [ctx.tenant.id, id]);
          return json({ ok: true, item: mapCatalog(row), message: 'کالای کاتالوگ تأمین‌کننده ثبت شد و موجودی انبار تغییر نکرد' }, 201);
        }
        if (req.method === 'PUT' && supplierCatalogMatch[2]) {
          const id = decodeURIComponent(supplierCatalogMatch[2]);
          const before = await db.first('SELECT * FROM supplier_products WHERE tenant_id=? AND supplier_id=? AND id=?', [ctx.tenant.id, supplierId, id]);
          if (!before) err(404, 'not_found', 'کالای کاتالوگ پیدا نشد');
          await db.batch([{ sql: `UPDATE supplier_products SET name=?,normalized_name=?,code=?,category_text=?,color=?,dimensions=?,unit_name=?,purchase_price_toman=?,qty_per_carton_milli=?,carton_price_toman=?,notes=?,updated_at=?,version=version+1
            WHERE tenant_id=? AND supplier_id=? AND id=?`, params: [...params, now, ctx.tenant.id, supplierId, id] },
            await audit(meta, ctx, 'purchase.supplier_catalog_update', 'supplier_product', id, mapCatalog(before), { supplierId, ...input })]);
          const row = await db.first('SELECT * FROM supplier_products WHERE tenant_id=? AND id=?', [ctx.tenant.id, id]);
          return json({ ok: true, item: mapCatalog(row), message: 'کالای کاتالوگ تأمین‌کننده ویرایش شد' });
        }
      }
      if (req.method === 'POST' && supplierCatalogStatusMatch) {
        const body = await readJson(req); requireObject(body, ['status']);
        if (!['active', 'archived'].includes(body.status)) err(400, 'validation', 'وضعیت کالای کاتالوگ معتبر نیست');
        const supplierId = decodeURIComponent(supplierCatalogStatusMatch[1]);
        const id = decodeURIComponent(supplierCatalogStatusMatch[2]);
        const before = await db.first('SELECT * FROM supplier_products WHERE tenant_id=? AND supplier_id=? AND id=?', [ctx.tenant.id, supplierId, id]);
        if (!before) err(404, 'not_found', 'کالای کاتالوگ پیدا نشد');
        await db.batch([{ sql: 'UPDATE supplier_products SET status=?,updated_at=?,version=version+1 WHERE tenant_id=? AND supplier_id=? AND id=?',
          params: [body.status, now, ctx.tenant.id, supplierId, id] },
          await audit(meta, ctx, 'purchase.supplier_catalog_status', 'supplier_product', id, { status: before.status }, { status: body.status })]);
        return json({ ok: true, message: body.status === 'active' ? 'کالای کاتالوگ دوباره فعال شد' : 'کالای کاتالوگ بایگانی شد' });
      }

      if (req.method === 'GET' && path === '/api/purchases/invoices') {
        const q = normalizeName(url.searchParams.get('q') || '');
        const status = url.searchParams.get('status') || '';
        const supplierId = url.searchParams.get('supplierId') || '';
        let rows = await db.all(`${invoiceSql} WHERE i.tenant_id=? ORDER BY i.invoice_date DESC,i.created_at DESC LIMIT 300`, [ctx.tenant.id]);
        rows = rows.filter(r => (!status || r.status === status) && (!supplierId || r.supplier_id === supplierId)
          && (!q || normalizeName(r.supplier_name).includes(q) || normalizeName(r.supplier_invoice_number || '').includes(q)
            || String(r.document_number || '').includes(normalizeDigits(q))));
        return json({ ok: true, items: rows.map(mapInvoice) });
      }
      if (req.method === 'POST' && path === '/api/purchases/invoices') {
        const body = await readJson(req);
        requireObject(body, ['supplierId','warehouseId','invoiceDate','dueDate','supplierInvoiceNumber','items','documentDiscountToman','taxBps','taxPercent','shippingToman','otherChargesToman','notes','clientRequestId','finalize']);
        const requestId = clientRequestId(body);
        if (requestId) {
          const existing = await db.first(`${invoiceSql} WHERE i.tenant_id=? AND i.client_request_id=?`, [ctx.tenant.id, requestId]);
          if (existing) {
            if (body.finalize && existing.status === 'draft') return finalizeInvoice(ctx, meta, existing.id);
            return json({ ok: true, item: mapInvoice(existing), items: await invoiceItems(ctx.tenant.id, existing.id), duplicate: true,
              message: 'این فاکتور قبلاً با همین درخواست ثبت شده بود و دوباره ساخته نشد' });
          }
        }
        const v = await validateInvoiceInput(ctx, body);
        const id = uuid();
        const stmts = [{ sql: `INSERT INTO purchase_invoices(tenant_id,id,supplier_id,warehouse_id,status,supplier_invoice_number,invoice_date,due_date,subtotal_toman,line_discount_toman,document_discount_toman,tax_bps,tax_toman,shipping_toman,other_charges_toman,total_toman,notes,client_request_id,version,created_by,created_at,updated_at)
          VALUES (?,?,?,?,'draft',?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?)`,
          params: [ctx.tenant.id, id, ...invoiceHeaderParams(v), requestId, ctx.session.user_id, now, now] },
          ...invoiceItemStatements(ctx.tenant.id, id, v.lines, now),
          await audit(meta, ctx, 'purchase.invoice_draft_create', 'purchase_invoice', id, null,
            { supplierId: v.supplier.id, warehouseId: v.warehouse.id, totalToman: v.totals.totalToman, itemCount: v.lines.length, status: 'draft' })];
        await db.batch(stmts);
        if (body.finalize) return finalizeInvoice(ctx, meta, id);
        return json({ ok: true, item: mapInvoice(await getInvoice(ctx.tenant.id, id)), items: await invoiceItems(ctx.tenant.id, id),
          message: 'پیش‌نویس فاکتور خرید ثبت شد و هنوز موجودی و مانده تأمین‌کننده تغییر نکرده است' }, 201);
      }
      async function finalizeInvoice(ctx2, meta2, id) {
        const invoice = await getInvoice(ctx2.tenant.id, id);
        if (invoice.status === 'finalized') {
          return json({ ok: true, item: mapInvoice(invoice), items: await invoiceItems(ctx2.tenant.id, id), duplicate: true,
            message: 'این فاکتور قبلاً نهایی شده بود و موجودی و مانده دوباره ثبت نشد' });
        }
        if (invoice.status !== 'draft') err(409, 'invalid_state', 'فاکتور لغوشده نهایی نمی‌شود');
        const supplier = await getSupplier(ctx2.tenant.id, invoice.supplier_id);
        if (supplier.status !== 'active') err(409, 'invalid_state', 'تأمین‌کننده بایگانی است و فاکتور نهایی نمی‌شود');
        const warehouse = await db.first('SELECT * FROM warehouses WHERE tenant_id=? AND id=?', [ctx2.tenant.id, invoice.warehouse_id]);
        if (!warehouse || warehouse.status !== 'active') err(409, 'invalid_state', 'انبار مقصد فعال نیست');
        const items = await invoiceItems(ctx2.tenant.id, id);
        if (!items.length) err(409, 'invalid_state', 'فاکتور بدون قلم نهایی نمی‌شود');
        for (const item of items) {
          const product = await db.first('SELECT status,name FROM products WHERE tenant_id=? AND id=?', [ctx2.tenant.id, item.productId]);
          if (!product || product.status !== 'active') err(409, 'invalid_state', `کالای ${item.productName} فعال نیست و فاکتور نهایی نمی‌شود`);
        }
        const seq = await nextDocumentNumber(ctx2, 'purchase_invoice', invoice.invoice_date, now);
        const stmts = [seq.stmt,
          { sql: `UPDATE purchase_invoices SET status='finalized',document_number=?,document_year=?,finalized_at=?,updated_at=?,version=version+1
            WHERE tenant_id=? AND id=? AND status='draft'`, params: [seq.number, seq.yearKey, now, now, ctx2.tenant.id, id] },
          ...await stockStatements(ctx2, { warehouseId: invoice.warehouse_id, items, sign: 1, movementType: 'purchase_in',
            sourceType: 'purchase_invoice', sourceId: id, reason: `رسید خرید داخلی ${fa(seq.yearKey)}-${fa(seq.number)}`, now })];
        const ledger = ledgerStatement(ctx2, invoice.supplier_id, 'purchase', Number(invoice.total_toman), 'purchase_invoice', id,
          invoice.invoice_date, `فاکتور خرید داخلی ${fa(seq.yearKey)}-${fa(seq.number)}`, now);
        if (ledger) stmts.push(ledger);
        stmts.push(await audit(meta2, ctx2, 'purchase.invoice_finalize', 'purchase_invoice', id,
          { status: 'draft', totalToman: Number(invoice.total_toman) },
          { status: 'finalized', documentNumber: seq.number, documentYear: seq.yearKey, supplierId: invoice.supplier_id,
            warehouseId: invoice.warehouse_id, totalToman: Number(invoice.total_toman), itemCount: items.length }));
        await db.batch(stmts);
        return json({ ok: true, item: mapInvoice(await getInvoice(ctx2.tenant.id, id)), items,
          message: 'فاکتور خرید داخلی نهایی شد و موجودی انبار و مانده تأمین‌کننده از همان سند به‌روز شد' });
      }
      const invoiceMatch = path.match(/^\/api\/purchases\/invoices\/([^/]+)$/);
      const invoiceActionMatch = path.match(/^\/api\/purchases\/invoices\/([^/]+)\/(finalize|cancel)$/);
      if (req.method === 'GET' && invoiceMatch) {
        const id = decodeURIComponent(invoiceMatch[1]);
        return json({ ok: true, item: mapInvoice(await getInvoice(ctx.tenant.id, id)), items: await invoiceItems(ctx.tenant.id, id) });
      }
      if (req.method === 'PUT' && invoiceMatch) {
        const body = await readJson(req);
        requireObject(body, ['supplierId','warehouseId','invoiceDate','dueDate','supplierInvoiceNumber','items','documentDiscountToman','taxBps','taxPercent','shippingToman','otherChargesToman','notes']);
        const id = decodeURIComponent(invoiceMatch[1]);
        const before = await getInvoice(ctx.tenant.id, id);
        if (before.status !== 'draft') err(409, 'invalid_state', 'فاکتور نهایی‌شده یا لغوشده مستقیم ویرایش نمی‌شود و اصلاح آن با برگشت یا سند اصلاحی است');
        const v = await validateInvoiceInput(ctx, body);
        await db.batch([
          { sql: `UPDATE purchase_invoices SET supplier_id=?,warehouse_id=?,supplier_invoice_number=?,invoice_date=?,due_date=?,subtotal_toman=?,line_discount_toman=?,document_discount_toman=?,tax_bps=?,tax_toman=?,shipping_toman=?,other_charges_toman=?,total_toman=?,notes=?,updated_at=?,version=version+1
            WHERE tenant_id=? AND id=? AND status='draft'`, params: [...invoiceHeaderParams(v), now, ctx.tenant.id, id] },
          { sql: 'DELETE FROM purchase_invoice_items WHERE tenant_id=? AND invoice_id=?', params: [ctx.tenant.id, id] },
          ...invoiceItemStatements(ctx.tenant.id, id, v.lines, now),
          await audit(meta, ctx, 'purchase.invoice_draft_update', 'purchase_invoice', id,
            { totalToman: Number(before.total_toman), supplierId: before.supplier_id },
            { totalToman: v.totals.totalToman, supplierId: v.supplier.id, itemCount: v.lines.length })]);
        return json({ ok: true, item: mapInvoice(await getInvoice(ctx.tenant.id, id)), items: await invoiceItems(ctx.tenant.id, id),
          message: 'پیش‌نویس فاکتور خرید ویرایش شد' });
      }
      if (req.method === 'POST' && invoiceActionMatch && invoiceActionMatch[2] === 'finalize') {
        const body = await readJson(req); requireObject(body, []);
        return finalizeInvoice(ctx, meta, decodeURIComponent(invoiceActionMatch[1]));
      }
      if (req.method === 'POST' && invoiceActionMatch && invoiceActionMatch[2] === 'cancel') {
        const body = await readJson(req); requireObject(body, ['reason']);
        const reason = cleanText(body.reason, 2, 500, 'دلیل لغو');
        const id = decodeURIComponent(invoiceActionMatch[1]);
        const invoice = await getInvoice(ctx.tenant.id, id);
        if (invoice.status === 'cancelled') return json({ ok: true, item: mapInvoice(invoice), duplicate: true, message: 'این فاکتور قبلاً لغو شده بود' });
        const items = await invoiceItems(ctx.tenant.id, id);
        const stmts = [];
        if (invoice.status === 'finalized') {
          const finalizedReturns = await db.first(`SELECT COUNT(*) c FROM purchase_returns WHERE tenant_id=? AND original_invoice_id=? AND status='finalized'`, [ctx.tenant.id, id]);
          if (Number(finalizedReturns.c) > 0) err(409, 'invalid_state', 'برای این فاکتور برگشت خرید نهایی ثبت شده است و لغو کامل ممکن نیست');
          stmts.push(...await stockStatements(ctx, { warehouseId: invoice.warehouse_id, items, sign: -1,
            movementType: 'purchase_cancel_out', sourceType: 'purchase_invoice_cancellation', sourceId: id,
            reason: `لغو فاکتور خرید داخلی: ${reason}`, now }));
          const ledger = ledgerStatement(ctx, invoice.supplier_id, 'purchase_cancellation', -Number(invoice.total_toman),
            'purchase_invoice', id, today(), reason, now);
          if (ledger) stmts.push(ledger);
          stmts.push({ sql: `UPDATE supplier_payment_allocations SET status='released',released_at=? WHERE tenant_id=? AND invoice_id=? AND status='active'`,
            params: [now, ctx.tenant.id, id] });
        }
        stmts.push({ sql: `UPDATE purchase_invoices SET status='cancelled',cancelled_at=?,cancel_reason=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=?`,
          params: [now, reason, now, ctx.tenant.id, id] });
        stmts.push(await audit(meta, ctx, 'purchase.invoice_cancel', 'purchase_invoice', id,
          { status: invoice.status, totalToman: Number(invoice.total_toman) }, { status: 'cancelled', totalToman: Number(invoice.total_toman) }, reason));
        await db.batch(stmts);
        return json({ ok: true, item: mapInvoice(await getInvoice(ctx.tenant.id, id)),
          message: invoice.status === 'draft' ? 'پیش‌نویس لغو شد و سابقه آن حفظ می‌شود' : 'فاکتور با سند لغو اصلاح شد و موجودی و مانده تأمین‌کننده برگشت' });
      }

      if (req.method === 'GET' && path === '/api/purchases/payments') {
        const supplierId = url.searchParams.get('supplierId') || '';
        const rows = supplierId
          ? await db.all(`${paymentSql} WHERE p.tenant_id=? AND p.supplier_id=? ORDER BY p.payment_date DESC,p.created_at DESC LIMIT 300`, [ctx.tenant.id, supplierId])
          : await db.all(`${paymentSql} WHERE p.tenant_id=? ORDER BY p.payment_date DESC,p.created_at DESC LIMIT 300`, [ctx.tenant.id]);
        return json({ ok: true, items: rows.map(mapPayment) });
      }
      if (req.method === 'POST' && path === '/api/purchases/payments') {
        const body = await readJson(req);
        requireObject(body, ['supplierId','amountToman','method','paymentDate','reference','notes','allocations','clientRequestId']);
        const requestId = clientRequestId(body);
        if (requestId) {
          const existing = await db.first(`${paymentSql} WHERE p.tenant_id=? AND p.client_request_id=?`, [ctx.tenant.id, requestId]);
          if (existing) return json({ ok: true, item: mapPayment(existing), duplicate: true, message: 'این پرداخت قبلاً با همین درخواست ثبت شده بود و دوباره از مانده کم نشد' });
        }
        const supplier = await getSupplier(ctx.tenant.id, String(body.supplierId || ''));
        const amount = parseMoney(body.amountToman, 'مبلغ پرداخت', { required: true, allowZero: false });
        const method = String(body.method || 'transfer');
        if (!['cash', 'card', 'transfer', 'cheque', 'other'].includes(method)) err(400, 'validation', 'روش پرداخت معتبر نیست');
        const paymentDate = parseDate(body.paymentDate || today(), 'تاریخ پرداخت');
        let allocations = [];
        if (Array.isArray(body.allocations) && body.allocations.length) {
          const seen = new Set();
          for (const raw of body.allocations) {
            const invoiceId = String(raw?.invoiceId || '');
            if (seen.has(invoiceId)) err(400, 'validation', 'هر فاکتور در تخصیص پرداخت فقط یک بار می‌آید');
            seen.add(invoiceId);
            const invoice = await getInvoice(ctx.tenant.id, invoiceId);
            if (invoice.supplier_id !== supplier.id || invoice.status !== 'finalized') err(409, 'invalid_state', 'پرداخت فقط به فاکتور نهایی‌شده همان تأمین‌کننده تخصیص می‌یابد');
            const allocAmount = parseMoney(raw.amountToman, 'مبلغ تخصیص', { required: true, allowZero: false });
            const open = mapInvoice(invoice).openToman;
            if (allocAmount > open) err(409, 'allocation_exceeds_open', `مبلغ تخصیص از مانده باز فاکتور ${mapInvoice(invoice).displayNumber} بیشتر است`);
            allocations.push({ invoiceId, amountToman: allocAmount });
          }
          if (allocations.reduce((s, a) => s + a.amountToman, 0) > amount) err(400, 'validation', 'جمع تخصیص‌ها از مبلغ پرداخت بیشتر است');
        } else {
          const openRows = (await db.all(`${invoiceSql} WHERE i.tenant_id=? AND i.supplier_id=? AND i.status='finalized'
            ORDER BY i.due_date IS NULL,i.due_date,i.invoice_date,i.created_at`, [ctx.tenant.id, supplier.id])).map(mapInvoice).filter(x => x.openToman > 0);
          let remaining = amount;
          for (const invoice of openRows) {
            if (remaining <= 0) break;
            const allocAmount = Math.min(remaining, invoice.openToman);
            allocations.push({ invoiceId: invoice.id, amountToman: allocAmount });
            remaining -= allocAmount;
          }
        }
        const id = uuid();
        const stmts = [{ sql: `INSERT INTO supplier_payments(tenant_id,id,supplier_id,kind,status,amount_toman,method,payment_date,reference,notes,client_request_id,version,created_by,created_at,updated_at)
          VALUES (?,?,?,'payment','posted',?,?,?,?,?,?,1,?,?,?)`, params: [ctx.tenant.id, id, supplier.id, amount, method, paymentDate,
          optionalText(normalizeDigits(body.reference ?? ''), 120, 'شماره پیگیری'), optionalText(body.notes, 1000, 'توضیح'),
          requestId, ctx.session.user_id, now, now] },
          ...allocations.map(a => ({ sql: `INSERT INTO supplier_payment_allocations(tenant_id,id,payment_id,invoice_id,amount_toman,status,created_at)
            VALUES (?,?,?,?,?,'active',?)`, params: [ctx.tenant.id, uuid(), id, a.invoiceId, a.amountToman, now] }))];
        const ledger = ledgerStatement(ctx, supplier.id, 'payment', -amount, 'supplier_payment', id, paymentDate, 'پرداخت به تأمین‌کننده', now);
        if (ledger) stmts.push(ledger);
        stmts.push(await audit(meta, ctx, 'purchase.supplier_payment_create', 'supplier_payment', id, null,
          { supplierId: supplier.id, amountToman: amount, method, paymentDate, allocations,
            balanceBeforeToman: Number(supplier.balance_toman), balanceAfterToman: Number(supplier.balance_toman) - amount }));
        await db.batch(stmts);
        const after = await getSupplier(ctx.tenant.id, supplier.id);
        return json({ ok: true, item: mapPayment(await getPayment(ctx.tenant.id, id)), allocations,
          supplierBalanceToman: Number(after.balance_toman),
          message: Number(after.balance_toman) < 0 ? 'پرداخت ثبت شد و مبلغ اضافه به صورت طلب شما از تأمین‌کننده در مانده دیده می‌شود' : 'پرداخت تأمین‌کننده ثبت شد' }, 201);
      }
      const paymentReverseMatch = path.match(/^\/api\/purchases\/payments\/([^/]+)\/reverse$/);
      if (req.method === 'POST' && paymentReverseMatch) {
        const body = await readJson(req); requireObject(body, ['reason']);
        const reason = cleanText(body.reason, 2, 500, 'دلیل برگشت پرداخت');
        const id = decodeURIComponent(paymentReverseMatch[1]);
        const payment = await getPayment(ctx.tenant.id, id);
        if (payment.kind !== 'payment') err(409, 'invalid_state', 'سند برگشت پرداخت دوباره برگشت نمی‌خورد');
        if (payment.status === 'reversed') {
          const reversal = await db.first(`${paymentSql} WHERE p.tenant_id=? AND p.reversal_of_id=?`, [ctx.tenant.id, id]);
          return json({ ok: true, item: mapPayment(payment), reversal: reversal ? mapPayment(reversal) : null, duplicate: true,
            message: 'این پرداخت قبلاً برگشت خورده بود و دوباره به مانده اضافه نشد' });
        }
        const reversalId = uuid();
        const stmts = [
          { sql: `UPDATE supplier_payments SET status='reversed',updated_at=?,version=version+1 WHERE tenant_id=? AND id=?`, params: [now, ctx.tenant.id, id] },
          { sql: `INSERT INTO supplier_payments(tenant_id,id,supplier_id,kind,status,amount_toman,method,payment_date,reference,notes,reversal_of_id,reversal_reason,version,created_by,created_at,updated_at)
            VALUES (?,?,?,'reversal','posted',?,?,?,?,?,?,?,1,?,?,?)`, params: [ctx.tenant.id, reversalId, payment.supplier_id,
            Number(payment.amount_toman), payment.method, today(), payment.reference, payment.notes, id, reason, ctx.session.user_id, now, now] },
          { sql: `UPDATE supplier_payment_allocations SET status='released',released_at=? WHERE tenant_id=? AND payment_id=? AND status='active'`, params: [now, ctx.tenant.id, id] }];
        const ledger = ledgerStatement(ctx, payment.supplier_id, 'payment_reversal', Number(payment.amount_toman),
          'supplier_payment', reversalId, today(), reason, now);
        if (ledger) stmts.push(ledger);
        stmts.push(await audit(meta, ctx, 'purchase.supplier_payment_reverse', 'supplier_payment', id,
          { status: 'posted', amountToman: Number(payment.amount_toman) },
          { status: 'reversed', reversalId, amountToman: Number(payment.amount_toman) }, reason));
        await db.batch(stmts);
        return json({ ok: true, item: mapPayment(await getPayment(ctx.tenant.id, id)),
          reversal: mapPayment(await getPayment(ctx.tenant.id, reversalId)),
          message: 'پرداخت با سند برگشت اصلاح شد و پرداخت اصلی و سابقه آن حذف نشد' });
      }

      if (req.method === 'GET' && path === '/api/purchases/returns') {
        const status = url.searchParams.get('status') || '';
        const supplierId = url.searchParams.get('supplierId') || '';
        let rows = await db.all(`${returnSql} WHERE r.tenant_id=? ORDER BY r.return_date DESC,r.created_at DESC LIMIT 300`, [ctx.tenant.id]);
        rows = rows.filter(r => (!status || r.status === status) && (!supplierId || r.supplier_id === supplierId));
        return json({ ok: true, items: rows.map(mapReturn) });
      }
      if (req.method === 'POST' && path === '/api/purchases/returns') {
        const body = await readJson(req);
        requireObject(body, ['originalInvoiceId','warehouseId','returnDate','reason','items','documentDiscountToman','taxToman','shippingToman','notes','clientRequestId','finalize']);
        const requestId = clientRequestId(body);
        if (requestId) {
          const existing = await db.first(`${returnSql} WHERE r.tenant_id=? AND r.client_request_id=?`, [ctx.tenant.id, requestId]);
          if (existing) {
            if (body.finalize && existing.status === 'draft') return finalizeReturn(ctx, meta, existing.id);
            return json({ ok: true, item: mapReturn(existing), items: await returnItems(ctx.tenant.id, existing.id), duplicate: true,
              message: 'این برگشت خرید قبلاً با همین درخواست ثبت شده بود' });
          }
        }
        const v = await validateReturnInput(ctx, body);
        const id = uuid();
        await db.batch([{ sql: `INSERT INTO purchase_returns(tenant_id,id,supplier_id,warehouse_id,original_invoice_id,status,return_date,reason,subtotal_toman,line_discount_toman,document_discount_toman,tax_toman,shipping_toman,total_toman,notes,client_request_id,version,created_by,created_at,updated_at)
          VALUES (?,?,?,?,?,'draft',?,?,?,?,?,?,?,?,?,?,1,?,?,?)`, params: [ctx.tenant.id, id, v.invoice.supplier_id, v.warehouse.id, v.invoice.id,
          v.returnDate, v.reason, v.totals.subtotalToman, v.totals.lineDiscountToman, v.totals.documentDiscountToman,
          v.totals.taxToman, v.totals.shippingToman, v.totals.totalToman, v.notes, requestId, ctx.session.user_id, now, now] },
          ...returnItemStatements(ctx.tenant.id, id, v.lines, now),
          await audit(meta, ctx, 'purchase.return_draft_create', 'purchase_return', id, null,
            { originalInvoiceId: v.invoice.id, supplierId: v.invoice.supplier_id, totalToman: v.totals.totalToman, status: 'draft' }, v.reason)]);
        if (body.finalize) return finalizeReturn(ctx, meta, id);
        return json({ ok: true, item: mapReturn(await getReturn(ctx.tenant.id, id)), items: await returnItems(ctx.tenant.id, id),
          message: 'پیش‌نویس برگشت خرید ثبت شد و هنوز موجودی و مانده تغییر نکرده است' }, 201);
      }
      async function finalizeReturn(ctx2, meta2, id) {
        const ret = await getReturn(ctx2.tenant.id, id);
        if (ret.status === 'finalized') return json({ ok: true, item: mapReturn(ret), items: await returnItems(ctx2.tenant.id, id), duplicate: true,
          message: 'این برگشت خرید قبلاً نهایی شده بود و موجودی و مانده دوباره تغییر نکرد' });
        if (ret.status !== 'draft') err(409, 'invalid_state', 'برگشت لغوشده نهایی نمی‌شود');
        const items = await returnItems(ctx2.tenant.id, id);
        const body = { originalInvoiceId: ret.original_invoice_id, warehouseId: ret.warehouse_id, returnDate: ret.return_date,
          reason: ret.reason, documentDiscountToman: Number(ret.document_discount_toman), taxToman: Number(ret.tax_toman),
          shippingToman: Number(ret.shipping_toman), notes: ret.notes,
          items: items.map(x => ({ originalItemId: x.originalItemId, qtyMilli: x.qtyMilli })) };
        const v = await validateReturnInput(ctx2, body, id);
        if (v.totals.totalToman !== Number(ret.total_toman)) err(409, 'invalid_state', 'مبلغ برگشت با فاکتور اصلی هم‌خوان نیست و پیش‌نویس را دوباره بررسی کنید');
        const seq = await nextDocumentNumber(ctx2, 'purchase_return', ret.return_date, now);
        const stmts = [seq.stmt,
          { sql: `UPDATE purchase_returns SET status='finalized',document_number=?,document_year=?,finalized_at=?,updated_at=?,version=version+1
            WHERE tenant_id=? AND id=? AND status='draft'`, params: [seq.number, seq.yearKey, now, now, ctx2.tenant.id, id] },
          ...await stockStatements(ctx2, { warehouseId: ret.warehouse_id, items, sign: -1, movementType: 'purchase_return_out',
            sourceType: 'purchase_return', sourceId: id, reason: `برگشت خرید داخلی ${fa(seq.yearKey)}-${fa(seq.number)}: ${ret.reason}`, now })];
        const ledger = ledgerStatement(ctx2, ret.supplier_id, 'purchase_return', -Number(ret.total_toman), 'purchase_return', id,
          ret.return_date, ret.reason, now);
        if (ledger) stmts.push(ledger);
        stmts.push(await audit(meta2, ctx2, 'purchase.return_finalize', 'purchase_return', id,
          { status: 'draft', totalToman: Number(ret.total_toman) },
          { status: 'finalized', documentNumber: seq.number, documentYear: seq.yearKey, originalInvoiceId: ret.original_invoice_id,
            supplierId: ret.supplier_id, warehouseId: ret.warehouse_id, totalToman: Number(ret.total_toman) }, ret.reason));
        await db.batch(stmts);
        return json({ ok: true, item: mapReturn(await getReturn(ctx2.tenant.id, id)), items,
          message: 'برگشت خرید نهایی شد و موجودی و مانده تأمین‌کننده از همان سند کم شد' });
      }
      const returnMatch = path.match(/^\/api\/purchases\/returns\/([^/]+)$/);
      const returnActionMatch = path.match(/^\/api\/purchases\/returns\/([^/]+)\/(finalize|cancel)$/);
      if (req.method === 'GET' && returnMatch) {
        const id = decodeURIComponent(returnMatch[1]);
        return json({ ok: true, item: mapReturn(await getReturn(ctx.tenant.id, id)), items: await returnItems(ctx.tenant.id, id) });
      }
      if (req.method === 'PUT' && returnMatch) {
        const body = await readJson(req);
        requireObject(body, ['originalInvoiceId','warehouseId','returnDate','reason','items','documentDiscountToman','taxToman','shippingToman','notes']);
        const id = decodeURIComponent(returnMatch[1]);
        const before = await getReturn(ctx.tenant.id, id);
        if (before.status !== 'draft') err(409, 'invalid_state', 'برگشت نهایی‌شده یا لغوشده مستقیم ویرایش نمی‌شود');
        const v = await validateReturnInput(ctx, body, id);
        await db.batch([
          { sql: `UPDATE purchase_returns SET supplier_id=?,warehouse_id=?,original_invoice_id=?,return_date=?,reason=?,subtotal_toman=?,line_discount_toman=?,document_discount_toman=?,tax_toman=?,shipping_toman=?,total_toman=?,notes=?,updated_at=?,version=version+1
            WHERE tenant_id=? AND id=? AND status='draft'`, params: [v.invoice.supplier_id, v.warehouse.id, v.invoice.id, v.returnDate, v.reason,
            v.totals.subtotalToman, v.totals.lineDiscountToman, v.totals.documentDiscountToman, v.totals.taxToman,
            v.totals.shippingToman, v.totals.totalToman, v.notes, now, ctx.tenant.id, id] },
          { sql: 'DELETE FROM purchase_return_items WHERE tenant_id=? AND return_id=?', params: [ctx.tenant.id, id] },
          ...returnItemStatements(ctx.tenant.id, id, v.lines, now),
          await audit(meta, ctx, 'purchase.return_draft_update', 'purchase_return', id,
            { totalToman: Number(before.total_toman) }, { totalToman: v.totals.totalToman, originalInvoiceId: v.invoice.id }, v.reason)]);
        return json({ ok: true, item: mapReturn(await getReturn(ctx.tenant.id, id)), items: await returnItems(ctx.tenant.id, id),
          message: 'پیش‌نویس برگشت خرید ویرایش شد' });
      }
      if (req.method === 'POST' && returnActionMatch && returnActionMatch[2] === 'finalize') {
        const body = await readJson(req); requireObject(body, []);
        return finalizeReturn(ctx, meta, decodeURIComponent(returnActionMatch[1]));
      }
      if (req.method === 'POST' && returnActionMatch && returnActionMatch[2] === 'cancel') {
        const body = await readJson(req); requireObject(body, ['reason']);
        const reason = cleanText(body.reason, 2, 500, 'دلیل لغو برگشت');
        const id = decodeURIComponent(returnActionMatch[1]);
        const ret = await getReturn(ctx.tenant.id, id);
        if (ret.status === 'cancelled') return json({ ok: true, item: mapReturn(ret), duplicate: true, message: 'این برگشت قبلاً لغو شده بود' });
        if (ret.status === 'finalized') err(409, 'invalid_state', 'برگشت خرید نهایی‌شده لغو مستقیم نمی‌شود و اصلاح آن با سند خرید یا اصلاحی تازه است');
        await db.batch([{ sql: `UPDATE purchase_returns SET status='cancelled',cancelled_at=?,cancel_reason=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=?`,
          params: [now, reason, now, ctx.tenant.id, id] },
          await audit(meta, ctx, 'purchase.return_cancel', 'purchase_return', id, { status: ret.status }, { status: 'cancelled' }, reason)]);
        return json({ ok: true, item: mapReturn(await getReturn(ctx.tenant.id, id)), message: 'پیش‌نویس برگشت لغو شد و سابقه آن حفظ می‌شود' });
      }

      err(404, 'not_found', 'مسیر خرید و تأمین‌کننده پیدا نشد');
    };
    // Reads take no lock; writes serialize only within this tenant so
    // document sequences, stock and supplier ledger stay consistent
    // without blocking other businesses, logins or admin reads.
    return req.method === 'GET' ? execute() : withLock(`tenant:${ctx.tenant.id}`, execute);
  }
  return { handle };
}
