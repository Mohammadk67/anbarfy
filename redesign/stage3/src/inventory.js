// Stage 3 inventory domain: categories, units, warehouses, products,
// bounded photos and the server-side stock ledger.
//
// Data-flow contract:
// - tenant identity always comes from the server session, never the body;
// - stock_movements is the immutable source of truth and stock_balances is
//   updated in the same D1 batch, so balances always equal the ledger sum;
// - products/categories/units/warehouses are never hard-deleted here, only
//   paused/archived/reactivated, preserving movement and audit history;
// - purchase invoices are Stage 4, so opening stock and reasoned manual
//   adjustments are the only stock-in paths in this stage and are labelled
//   as such in the UI and audit log.

export const MAX_PHOTO_BYTES = 307200;

const FIELD_DEFS = [
  ['technicalCode', 'شماره فنی', 'technicalCode'],
  ['vehicleFit', 'مناسب چه خودرو یا دستگاهی است؟', 'compatibility'],
  ['substitutes', 'کالای جایگزین', 'substitutes'],
  ['variant', 'رنگ، اندازه یا مدل', 'variants'],
  ['colorCode', 'کد رنگ', 'colorVariants'],
  ['batch', 'سری ساخت', 'batch'],
  ['expiryDate', 'تاریخ انقضا', 'expiry'],
  ['serialNote', 'توضیح شماره سریال و گارانتی', 'serial'],
  ['dimensions', 'ابعاد', 'bulky'],
  ['material', 'جنس', 'bulky']
];

export function normalizeName(value) {
  return String(value ?? '')
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/‌/g, ' ')
    .trim().replace(/\s+/g, ' ').toLowerCase();
}

export function fieldsForFeatures(features = {}) {
  return FIELD_DEFS
    .filter(([, , flag]) => features[flag])
    .map(([key, label]) => ({ key, label, type: key === 'expiryDate' ? 'date' : 'text' }));
}

export function createInventory(deps) {
  const { db, HttpError, requireCustomer, withLock, auditStatement, readJson, readJsonLarge,
    requireObject, cleanText, normalizeDigits, uuid, nowFn, json, headers } = deps;

  const fa = v => String(v).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const qtyText = milli => fa(String(milli / 1000).replace(/\.?0+$/, '') || '0');

  function parseQtyMilli(value, { allowZero = false, label = 'مقدار' } = {}) {
    const text = normalizeDigits(value).trim();
    if (!/^\d+(\.\d{1,3})?$/.test(text)) throw new HttpError(400, 'validation', `${label} معتبر نیست و حداکثر سه رقم اعشار دارد`);
    const [whole, frac = ''] = text.split('.');
    const milli = Number(whole) * 1000 + Number((frac + '000').slice(0, 3));
    if (!Number.isSafeInteger(milli) || milli > 10000000000 || (allowZero ? milli < 0 : milli <= 0)) {
      throw new HttpError(400, 'validation', `${label} معتبر نیست`);
    }
    return milli;
  }
  function parseMoney(value, label) {
    if (value === undefined || value === null || value === '') return null;
    const text = normalizeDigits(value).trim().replace(/[,٬\s]/g, '');
    if (!/^\d+$/.test(text) || Number(text) > 1000000000000) throw new HttpError(400, 'validation', `${label} باید مبلغ تومان کامل و نامنفی باشد`);
    return Number(text);
  }
  function optionalText(value, max, label, min = 1) {
    if (value === undefined || value === null || String(value).trim() === '') return null;
    return cleanText(value, min, max, label);
  }
  function requireOwner(session) {
    if (session.user_kind !== 'owner') throw new HttpError(403, 'owner_only', 'فقط مالک کسب‌وکار به بخش کالا و موجودی دسترسی دارد');
  }
  async function context(req, meta, csrf = false) {
    const { session, tenant } = await requireCustomer(req, meta, csrf);
    requireOwner(session);
    const onboarding = await db.first('SELECT * FROM tenant_onboarding WHERE tenant_id=?', [tenant.id]);
    if (!onboarding) throw new HttpError(409, 'setup_required', 'اول راه‌اندازی نوع کسب‌وکار را کامل کنید');
    return { session, tenant, onboarding, features: JSON.parse(onboarding.features_json || '{}') };
  }

  async function ensureDefaults(ctx, meta) {
    const now = nowFn(); const stmts = []; const created = [];
    const unitCount = await db.first('SELECT COUNT(*) c FROM units WHERE tenant_id=?', [ctx.tenant.id]);
    if (Number(unitCount.c) === 0) {
      const names = ctx.features.measuredUnits
        ? [['عدد', null], ['کارتن', null], ['کیلوگرم', 'kg'], ['گرم', 'g'], ['لیتر', 'L'], ['متر', 'm']]
        : [['عدد', null], ['کارتن', null]];
      for (const [name, symbol] of names) {
        stmts.push({ sql: 'INSERT INTO units(tenant_id,id,name,normalized_name,symbol,status,created_at,updated_at) VALUES (?,?,?,?,?,\'active\',?,?)',
          params: [ctx.tenant.id, uuid(), name, normalizeName(name), symbol, now, now] });
        created.push(`unit:${name}`);
      }
    }
    const whCount = await db.first('SELECT COUNT(*) c FROM warehouses WHERE tenant_id=?', [ctx.tenant.id]);
    if (Number(whCount.c) === 0) {
      stmts.push({ sql: 'INSERT INTO warehouses(tenant_id,id,name,normalized_name,is_default,status,created_at,updated_at) VALUES (?,?,?, ?,1,\'active\',?,?)',
        params: [ctx.tenant.id, uuid(), 'انبار اصلی', normalizeName('انبار اصلی'), now, now] });
      created.push('warehouse:انبار اصلی');
    }
    if (stmts.length) {
      stmts.push(await auditStatement(meta, { tenantId: ctx.tenant.id, actorType: 'owner', actorUserId: ctx.session.user_id,
        action: 'inventory.defaults_create', entityType: 'inventory', entityId: ctx.tenant.id, after: { created } }));
      await db.batch(stmts);
    }
  }

  async function ensureDefaultsIfNeeded(ctx, meta) {
    const counts = await db.first(`SELECT (SELECT COUNT(*) FROM units WHERE tenant_id=?) units,
      (SELECT COUNT(*) FROM warehouses WHERE tenant_id=?) warehouses`, [ctx.tenant.id, ctx.tenant.id]);
    if (Number(counts.units) > 0 && Number(counts.warehouses) > 0) return;
    await withLock(`tenant:${ctx.tenant.id}`, () => ensureDefaults(ctx, meta));
  }

  const mapUnit = r => ({ id: r.id, name: r.name, symbol: r.symbol, status: r.status, version: r.version });
  const mapCategory = r => ({ id: r.id, name: r.name, description: r.description, status: r.status, version: r.version, productCount: Number(r.product_count || 0), activeProductCount: Number(r.active_product_count || 0) });
  const mapWarehouse = r => ({ id: r.id, name: r.name, address: r.address, isDefault: Boolean(r.is_default), status: r.status, totalQtyMilli: Number(r.total_qty_milli || 0), version: r.version });

  async function lists(tenantId) {
    const [units, categories, warehouses] = await Promise.all([
      db.all('SELECT * FROM units WHERE tenant_id=? ORDER BY status, normalized_name', [tenantId]),
      db.all(`SELECT c.*, COUNT(p.id) product_count, SUM(CASE WHEN p.status='active' THEN 1 ELSE 0 END) active_product_count
        FROM categories c LEFT JOIN products p ON p.tenant_id=c.tenant_id AND p.category_id=c.id
        WHERE c.tenant_id=? GROUP BY c.id ORDER BY c.status, c.normalized_name`, [tenantId]),
      db.all(`SELECT w.*, COALESCE(SUM(b.qty_milli),0) total_qty_milli FROM warehouses w
        LEFT JOIN stock_balances b ON b.tenant_id=w.tenant_id AND b.warehouse_id=w.id
        WHERE w.tenant_id=? GROUP BY w.id ORDER BY w.is_default DESC, w.status, w.normalized_name`, [tenantId])
    ]);
    return { units: units.map(mapUnit), categories: categories.map(mapCategory), warehouses: warehouses.map(mapWarehouse) };
  }

  async function productRows(tenantId) {
    const products = await db.all(`SELECT p.*, c.name category_name, u.name unit_name, u.symbol unit_symbol,
        CASE WHEN ph.product_id IS NULL THEN 0 ELSE 1 END has_photo
      FROM products p
      LEFT JOIN categories c ON c.tenant_id=p.tenant_id AND c.id=p.category_id
      JOIN units u ON u.tenant_id=p.tenant_id AND u.id=p.unit_id
      LEFT JOIN product_photos ph ON ph.tenant_id=p.tenant_id AND ph.product_id=p.id
      WHERE p.tenant_id=? ORDER BY p.status, p.normalized_name`, [tenantId]);
    const balances = await db.all(`SELECT b.*, w.name warehouse_name, w.status warehouse_status
      FROM stock_balances b JOIN warehouses w ON w.tenant_id=b.tenant_id AND w.id=b.warehouse_id
      WHERE b.tenant_id=? ORDER BY w.is_default DESC, w.normalized_name`, [tenantId]);
    const byProduct = new Map();
    for (const b of balances) {
      if (!byProduct.has(b.product_id)) byProduct.set(b.product_id, []);
      byProduct.get(b.product_id).push({ warehouseId: b.warehouse_id, warehouseName: b.warehouse_name, warehouseStatus: b.warehouse_status, qtyMilli: Number(b.qty_milli) });
    }
    return products.map(p => {
      const stock = byProduct.get(p.id) || [];
      const totalQtyMilli = stock.reduce((sum, x) => sum + x.qtyMilli, 0);
      return {
        id: p.id, name: p.name, code: p.code, barcode: p.barcode, description: p.description,
        categoryId: p.category_id, categoryName: p.category_name, unitId: p.unit_id, unitName: p.unit_name, unitSymbol: p.unit_symbol,
        purchasePriceToman: p.purchase_price_toman, salePriceToman: p.sale_price_toman,
        lowStockThresholdMilli: Number(p.low_stock_threshold_milli), attributes: JSON.parse(p.attributes_json || '{}'),
        status: p.status, hasPhoto: Boolean(p.has_photo), stock, totalQtyMilli,
        lowStock: p.status === 'active' && totalQtyMilli <= Number(p.low_stock_threshold_milli),
        version: p.version, createdAt: p.created_at, updatedAt: p.updated_at
      };
    });
  }

  async function summary(tenantId) {
    const row = await db.first(`SELECT
      (SELECT COUNT(*) FROM products WHERE tenant_id=? AND status='active') active_products,
      (SELECT COUNT(*) FROM products WHERE tenant_id=? AND status='paused') paused_products,
      (SELECT COUNT(*) FROM products WHERE tenant_id=? AND status='archived') archived_products,
      (SELECT COUNT(*) FROM categories WHERE tenant_id=? AND status='active') active_categories,
      (SELECT COUNT(*) FROM warehouses WHERE tenant_id=? AND status='active') active_warehouses,
      (SELECT COUNT(*) FROM stock_movements WHERE tenant_id=?) movements`, [tenantId, tenantId, tenantId, tenantId, tenantId, tenantId]);
    const products = await productRows(tenantId);
    const lowStock = products.filter(p => p.lowStock);
    return {
      activeProducts: Number(row.active_products), pausedProducts: Number(row.paused_products),
      archivedProducts: Number(row.archived_products), activeCategories: Number(row.active_categories),
      activeWarehouses: Number(row.active_warehouses), movements: Number(row.movements),
      lowStockCount: lowStock.length, lowStock
    };
  }

  async function recentMovements(tenantId, productId = null, limit = 30) {
    const rows = await db.all(`SELECT m.*, p.name product_name, u.name unit_name, w.name warehouse_name
      FROM stock_movements m
      JOIN products p ON p.tenant_id=m.tenant_id AND p.id=m.product_id
      JOIN units u ON u.tenant_id=p.tenant_id AND u.id=p.unit_id
      JOIN warehouses w ON w.tenant_id=m.tenant_id AND w.id=m.warehouse_id
      WHERE m.tenant_id=? AND (? IS NULL OR m.product_id=?)
      ORDER BY m.created_at DESC, m.id DESC LIMIT ?`, [tenantId, productId, productId, Math.min(100, Math.max(1, limit))]);
    return rows.map(r => ({ id: r.id, productId: r.product_id, productName: r.product_name, unitName: r.unit_name,
      warehouseId: r.warehouse_id, warehouseName: r.warehouse_name, type: r.movement_type,
      qtyDeltaMilli: Number(r.qty_delta_milli), balanceAfterMilli: Number(r.balance_after_milli),
      movementGroupId: r.movement_group_id, reason: r.reason, createdAt: r.created_at }));
  }

  function validateAttributes(input, features) {
    if (input === undefined || input === null) return {};
    if (typeof input !== 'object' || Array.isArray(input)) throw new HttpError(400, 'validation', 'مشخصات کالا معتبر نیست');
    const allowed = new Map(fieldsForFeatures(features).map(f => [f.key, f]));
    const out = {};
    for (const [key, value] of Object.entries(input)) {
      if (!allowed.has(key)) throw new HttpError(400, 'validation', 'مشخصه‌ای که برای این کسب‌وکار فعال نیست ارسال شده است');
      if (value === null || String(value).trim() === '') continue;
      const text = cleanText(value, 1, 200, allowed.get(key).label);
      if (key === 'expiryDate') {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(Date.parse(text))) throw new HttpError(400, 'validation', 'تاریخ انقضا معتبر نیست');
      }
      out[key] = text;
    }
    return out;
  }

  async function validateProductBody(ctx, body, existingId = null) {
    requireObject(body, ['name','categoryId','unitId','code','barcode','description','purchasePriceToman','salePriceToman','lowStockThreshold','attributes','openingStock','stockAdjustment','clientRequestId']);
    const name = cleanText(body.name, 1, 160, 'نام کالا');
    const unitId = cleanText(body.unitId, 1, 80, 'واحد کالا');
    const unit = await db.first('SELECT * FROM units WHERE tenant_id=? AND id=?', [ctx.tenant.id, unitId]);
    if (!unit) throw new HttpError(404, 'not_found', 'واحد کالا پیدا نشد');
    if (unit.status !== 'active' && (!existingId || true)) {
      const current = existingId ? await db.first('SELECT unit_id FROM products WHERE tenant_id=? AND id=?', [ctx.tenant.id, existingId]) : null;
      if (!current || current.unit_id !== unitId) throw new HttpError(409, 'invalid_state', 'این واحد بایگانی شده است و برای کالای تازه قابل انتخاب نیست');
    }
    let categoryId = null;
    if (body.categoryId) {
      categoryId = cleanText(body.categoryId, 1, 80, 'دسته کالا');
      const category = await db.first('SELECT * FROM categories WHERE tenant_id=? AND id=?', [ctx.tenant.id, categoryId]);
      if (!category) throw new HttpError(404, 'not_found', 'دسته کالا پیدا نشد');
      if (category.status !== 'active') {
        const current = existingId ? await db.first('SELECT category_id FROM products WHERE tenant_id=? AND id=?', [ctx.tenant.id, existingId]) : null;
        if (!current || current.category_id !== categoryId) throw new HttpError(409, 'invalid_state', 'این دسته بایگانی شده است و برای انتخاب تازه قابل استفاده نیست');
      }
    }
    const code = optionalText(body.code, 64, 'کد کالا');
    const barcode = optionalText(body.barcode, 64, 'بارکد', 3);
    if (barcode && !/^[A-Za-z0-9._-]+$/.test(normalizeDigits(barcode))) throw new HttpError(400, 'validation', 'بارکد معتبر نیست');
    for (const [field, value, label] of [['code', code, 'کد کالا'], ['barcode', barcode && normalizeDigits(barcode), 'بارکد']]) {
      if (!value) continue;
      const dup = await db.first(`SELECT id FROM products WHERE tenant_id=? AND ${field}=? AND (? IS NULL OR id<>?)`, [ctx.tenant.id, value, existingId, existingId]);
      if (dup) throw new HttpError(409, 'duplicate', `${label} برای کالای دیگری ثبت شده است`);
    }
    return {
      name, normalizedName: normalizeName(name), categoryId, unitId, code,
      barcode: barcode && normalizeDigits(barcode),
      description: optionalText(body.description, 500, 'توضیح کالا'),
      purchasePriceToman: parseMoney(body.purchasePriceToman, 'قیمت خرید'),
      salePriceToman: parseMoney(body.salePriceToman, 'قیمت فروش'),
      lowStockThresholdMilli: body.lowStockThreshold === undefined || body.lowStockThreshold === ''
        ? 0 : parseQtyMilli(body.lowStockThreshold, { allowZero: true, label: 'حد هشدار کمبود' }),
      attributes: validateAttributes(body.attributes, ctx.features)
    };
  }
  const productSnapshot = p => p && ({ name: p.name, categoryId: p.category_id, unitId: p.unit_id, code: p.code, barcode: p.barcode,
    purchasePriceToman: p.purchase_price_toman, salePriceToman: p.sale_price_toman,
    lowStockThresholdMilli: Number(p.low_stock_threshold_milli), attributes: JSON.parse(p.attributes_json || '{}'), status: p.status, version: p.version });

  async function getProduct(tenantId, id) {
    const row = await db.first('SELECT * FROM products WHERE tenant_id=? AND id=?', [tenantId, id]);
    if (!row) throw new HttpError(404, 'not_found', 'کالا پیدا نشد');
    return row;
  }
  async function getWarehouse(tenantId, id) {
    const row = await db.first('SELECT * FROM warehouses WHERE tenant_id=? AND id=?', [tenantId, id]);
    if (!row) throw new HttpError(404, 'not_found', 'انبار پیدا نشد');
    return row;
  }
  function requireMovable(product, warehouse) {
    if (product.status !== 'active') throw new HttpError(409, 'invalid_state', 'کالای متوقف یا بایگانی‌شده تغییر موجودی ندارد و اول باید فعال شود');
    if (warehouse.status !== 'active') throw new HttpError(409, 'invalid_state', 'این انبار فعال نیست و تغییر موجودی در آن ممکن نیست');
  }
  async function balanceOf(tenantId, productId, warehouseId) {
    const row = await db.first('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=? AND warehouse_id=?', [tenantId, productId, warehouseId]);
    return row ? Number(row.qty_milli) : 0;
  }
  function movementStmts(ctx, legs, groupId, reason) {
    const now = nowFn(); const stmts = [];
    for (const leg of legs) {
      // Insert the (non-negative) resulting balance so the CHECK constraint
      // also holds for the proposed row; on conflict apply the signed delta.
      stmts.push({ sql: `INSERT INTO stock_balances(tenant_id,product_id,warehouse_id,qty_milli,updated_at,version) VALUES (?,?,?,?,?,1)
        ON CONFLICT(tenant_id,product_id,warehouse_id) DO UPDATE SET qty_milli=qty_milli+?,updated_at=excluded.updated_at,version=stock_balances.version+1`,
        params: [ctx.tenant.id, leg.productId, leg.warehouseId, leg.balanceAfterMilli, now, leg.deltaMilli] });
      stmts.push({ sql: `INSERT INTO stock_movements(tenant_id,id,product_id,warehouse_id,movement_type,qty_delta_milli,balance_after_milli,movement_group_id,reason,actor_user_id,created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        params: [ctx.tenant.id, uuid(), leg.productId, leg.warehouseId, leg.type, leg.deltaMilli, leg.balanceAfterMilli, groupId, reason, ctx.session.user_id, now] });
    }
    return stmts;
  }

  async function handle(req, url, meta) {
    const path = url.pathname;
    if (!path.startsWith('/api/inventory')) return null;
    if (req.method === 'DELETE') {
      throw new HttpError(405, 'delete_forbidden', 'حذف کالا و دسته و واحد و انبار مجاز نیست و فقط توقف یا بایگانی و فعال‌سازی دوباره ممکن است');
    }

    if (req.method === 'GET' && path === '/api/inventory/bootstrap') {
      const ctx = await context(req, meta);
      {
        await ensureDefaultsIfNeeded(ctx, meta);
        const [base, sum, recent] = [await lists(ctx.tenant.id), await summary(ctx.tenant.id), await recentMovements(ctx.tenant.id, null, 10)];
        return json({ ok: true, fields: fieldsForFeatures(ctx.features), ...base, summary: sum, recentMovements: recent });
      }
    }
    if (req.method === 'GET' && path === '/api/inventory/dashboard') {
      const ctx = await context(req, meta);
      await ensureDefaultsIfNeeded(ctx, meta);
      return json({ ok: true, summary: await summary(ctx.tenant.id), recentMovements: await recentMovements(ctx.tenant.id, null, 10) });
    }
    if (req.method === 'GET' && path === '/api/inventory/products') {
      const ctx = await context(req, meta);
      {
        await ensureDefaultsIfNeeded(ctx, meta);
        let items = await productRows(ctx.tenant.id);
        const q = normalizeName(url.searchParams.get('q') || '');
        const categoryId = url.searchParams.get('categoryId') || '';
        const warehouseId = url.searchParams.get('warehouseId') || '';
        const status = url.searchParams.get('status') || '';
        if (status && !['active','paused','archived'].includes(status)) throw new HttpError(400, 'validation', 'وضعیت کالا معتبر نیست');
        if (q) items = items.filter(p => normalizeName([p.name, p.code, p.barcode, p.categoryName, ...Object.values(p.attributes)].filter(Boolean).join(' ')).includes(q)
          || normalizeDigits(p.barcode || '').includes(normalizeDigits(q)));
        if (categoryId) items = items.filter(p => p.categoryId === categoryId);
        if (warehouseId) items = items.filter(p => p.stock.some(s => s.warehouseId === warehouseId));
        if (status) items = items.filter(p => p.status === status);
        if (url.searchParams.get('lowStock') === '1') items = items.filter(p => p.lowStock);
        return json({ ok: true, items });
      }
    }
    if (req.method === 'GET' && path === '/api/inventory/movements') {
      const ctx = await context(req, meta);
      const productId = url.searchParams.get('productId') || null;
      if (productId) await getProduct(ctx.tenant.id, productId);
      return json({ ok: true, items: await recentMovements(ctx.tenant.id, productId, Number(url.searchParams.get('limit') || 30)) });
    }

    const photoMatch = path.match(/^\/api\/inventory\/products\/([^/]+)\/photo$/);
    if (req.method === 'GET' && photoMatch) {
      const ctx = await context(req, meta);
      const productId = decodeURIComponent(photoMatch[1]);
      const photo = await db.first('SELECT * FROM product_photos WHERE tenant_id=? AND product_id=?', [ctx.tenant.id, productId]);
      if (!photo) throw new HttpError(404, 'not_found', 'عکس کالا پیدا نشد');
      const bin = atob(photo.data_base64); const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Response(bytes, { headers: headers({ 'content-type': photo.mime_type, 'cache-control': 'private, no-store' }) });
    }

    // All remaining inventory routes mutate and therefore require CSRF
    // (enforced by requireCustomer) plus a per-tenant write lock, so one
    // business never blocks another; the audit hash chain is serialized
    // separately and briefly at insert time in core.js.
    const ctx = await context(req, meta, true);
    const body = req.method === 'POST' && photoMatch ? await readJsonLarge(req) : await readJson(req);

    return withLock(`tenant:${ctx.tenant.id}`, async () => {
      await ensureDefaults(ctx, meta);
      const now = nowFn();

      if (req.method === 'POST' && path === '/api/inventory/products') {
        let clientRequestId = null;
        if (body.clientRequestId !== undefined && body.clientRequestId !== null && String(body.clientRequestId).trim() !== '') {
          clientRequestId = cleanText(body.clientRequestId, 8, 80, 'شناسه درخواست');
          if (!/^[A-Za-z0-9._-]+$/.test(clientRequestId)) throw new HttpError(400, 'validation', 'شناسه درخواست معتبر نیست');
          const prior = await db.first('SELECT entity_id FROM idempotency_keys WHERE tenant_id=? AND scope=? AND request_key=?', [ctx.tenant.id, 'product_create', clientRequestId]);
          if (prior) {
            const item = (await productRows(ctx.tenant.id)).find(p => p.id === prior.entity_id);
            if (item) return json({ ok: true, item, duplicate: true, message: 'این کالا قبلاً با همین درخواست ثبت شده است' });
          }
        }
        if (body.stockAdjustment !== undefined) throw new HttpError(400, 'validation', 'اصلاح موجودی فقط هنگام ویرایش کالا ثبت می‌شود');
        const data = await validateProductBody(ctx, body);
        const id = uuid(); const stmts = [];
        let opening = null;
        if (body.openingStock && body.openingStock.quantity !== undefined && String(body.openingStock.quantity).trim() !== '') {
          requireObject(body.openingStock, ['warehouseId','quantity']);
          const qtyMilli = parseQtyMilli(body.openingStock.quantity, { allowZero: true, label: 'تعداد موجودی فعلی' });
          let warehouse = null;
          if (body.openingStock.warehouseId) warehouse = await getWarehouse(ctx.tenant.id, cleanText(body.openingStock.warehouseId, 1, 80, 'انبار'));
          else warehouse = await db.first("SELECT * FROM warehouses WHERE tenant_id=? AND status='active' ORDER BY is_default DESC, normalized_name LIMIT 1", [ctx.tenant.id]);
          if (!warehouse) throw new HttpError(409, 'invalid_state', 'انبار فعالی برای ثبت موجودی وجود ندارد');
          if (warehouse.status !== 'active') throw new HttpError(409, 'invalid_state', 'این انبار فعال نیست');
          opening = { warehouse, qtyMilli };
        }
        stmts.push({ sql: `INSERT INTO products(tenant_id,id,category_id,unit_id,name,normalized_name,code,barcode,description,purchase_price_toman,sale_price_toman,low_stock_threshold_milli,attributes_json,status,created_at,updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'active',?,?)`,
          params: [ctx.tenant.id, id, data.categoryId, data.unitId, data.name, data.normalizedName, data.code, data.barcode, data.description,
            data.purchasePriceToman, data.salePriceToman, data.lowStockThresholdMilli, JSON.stringify(data.attributes), now, now] });
        if (opening && opening.qtyMilli > 0) {
          stmts.push(...movementStmts(ctx, [{ productId: id, warehouseId: opening.warehouse.id, type: 'opening', deltaMilli: opening.qtyMilli, balanceAfterMilli: opening.qtyMilli }],
            uuid(), 'موجودی اول دوره پیش از فعال شدن فاکتور خرید'));
        }
        if (clientRequestId) stmts.push({ sql: 'INSERT INTO idempotency_keys(tenant_id,scope,request_key,entity_id,created_at) VALUES (?,?,?,?,?)',
          params: [ctx.tenant.id, 'product_create', clientRequestId, id, now] });
        stmts.push(await auditStatement(meta, { tenantId: ctx.tenant.id, actorType: 'owner', actorUserId: ctx.session.user_id,
          action: 'inventory.product_create', entityType: 'product', entityId: id,
          after: { ...data, status: 'active', openingStock: opening ? { warehouseId: opening.warehouse.id, qtyMilli: opening.qtyMilli } : null } }));
        await db.batch(stmts);
        const item = (await productRows(ctx.tenant.id)).find(p => p.id === id);
        return json({ ok: true, item, message: 'کالا ثبت شد' }, 201);
      }

      const productMatch = path.match(/^\/api\/inventory\/products\/([^/]+)$/);
      if (req.method === 'PUT' && productMatch) {
        const id = decodeURIComponent(productMatch[1]);
        const before = await getProduct(ctx.tenant.id, id);
        if (body.openingStock !== undefined) throw new HttpError(400, 'validation', 'موجودی اول دوره فقط هنگام ساخت کالا ثبت می‌شود');
        if (body.clientRequestId !== undefined) throw new HttpError(400, 'validation', 'شناسه درخواست فقط هنگام ساخت کالا پذیرفته می‌شود');
        const data = await validateProductBody(ctx, body, id);
        let adjustment = null;
        if (body.stockAdjustment && body.stockAdjustment.quantity !== undefined && String(body.stockAdjustment.quantity).trim() !== '') {
          requireObject(body.stockAdjustment, ['warehouseId','direction','quantity','reason']);
          const warehouse = await getWarehouse(ctx.tenant.id, cleanText(body.stockAdjustment.warehouseId, 1, 80, 'انبار'));
          requireMovable(before, warehouse);
          if (!['in','out'].includes(body.stockAdjustment.direction)) throw new HttpError(400, 'validation', 'جهت اصلاح موجودی معتبر نیست');
          const qtyMilli = parseQtyMilli(body.stockAdjustment.quantity, { label: 'مقدار اصلاح موجودی' });
          const reason = cleanText(body.stockAdjustment.reason, 2, 300, 'دلیل اصلاح موجودی');
          const balance = await balanceOf(ctx.tenant.id, id, warehouse.id);
          const delta = body.stockAdjustment.direction === 'in' ? qtyMilli : -qtyMilli;
          if (balance + delta < 0) throw new HttpError(409, 'insufficient_stock', `موجودی این انبار فقط ${qtyText(balance)} است و کاهش بیشتر ممکن نیست و موجودی منفی ساخته نمی‌شود`);
          adjustment = { warehouse, balance, delta, reason, type: body.stockAdjustment.direction === 'in' ? 'adjustment_in' : 'adjustment_out', groupId: uuid() };
        } else if (body.stockAdjustment && (body.stockAdjustment.reason || body.stockAdjustment.direction)) {
          throw new HttpError(400, 'validation', 'برای اصلاح موجودی مقدار و دلیل هر دو لازم است');
        }
        if (data.unitId !== before.unit_id) {
          const moved = await db.first('SELECT COUNT(*) c FROM stock_movements WHERE tenant_id=? AND product_id=?', [ctx.tenant.id, id]);
          if (Number(moved.c) > 0) throw new HttpError(409, 'invalid_state', 'واحد کالایی که سابقه موجودی دارد تغییر نمی‌کند تا دفتر موجودی سالم بماند');
        }
        const auditStmt = await auditStatement(meta, { tenantId: ctx.tenant.id, actorType: 'owner', actorUserId: ctx.session.user_id,
          action: 'inventory.product_update', entityType: 'product', entityId: id,
          before: { ...productSnapshot(before), stockAdjustment: adjustment ? { warehouseId: adjustment.warehouse.id, qtyMilli: adjustment.balance } : null },
          after: { ...data, status: before.status, version: before.version + 1,
            stockAdjustment: adjustment ? { warehouseId: adjustment.warehouse.id, qtyMilli: adjustment.balance + adjustment.delta, deltaMilli: adjustment.delta, movementType: adjustment.type, movementGroupId: adjustment.groupId } : null },
          reason: adjustment ? adjustment.reason : null });
        const stmts = [
          { sql: `UPDATE products SET category_id=?,unit_id=?,name=?,normalized_name=?,code=?,barcode=?,description=?,purchase_price_toman=?,sale_price_toman=?,low_stock_threshold_milli=?,attributes_json=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=?`,
            params: [data.categoryId, data.unitId, data.name, data.normalizedName, data.code, data.barcode, data.description, data.purchasePriceToman, data.salePriceToman, data.lowStockThresholdMilli, JSON.stringify(data.attributes), now, ctx.tenant.id, id] }];
        if (adjustment) stmts.push(...movementStmts(ctx, [{ productId: id, warehouseId: adjustment.warehouse.id, type: adjustment.type, deltaMilli: adjustment.delta, balanceAfterMilli: adjustment.balance + adjustment.delta }], adjustment.groupId, adjustment.reason));
        stmts.push(auditStmt);
        await db.batch(stmts);
        return json({ ok: true, item: (await productRows(ctx.tenant.id)).find(p => p.id === id), message: adjustment ? 'کالا و اصلاح موجودی با دلیل ثبت شد' : 'کالا به‌روز شد' });
      }

      const productAction = path.match(/^\/api\/inventory\/products\/([^/]+)\/(status|opening-stock|adjustment|photo)$/);
      if (req.method === 'POST' && productAction) {
        const id = decodeURIComponent(productAction[1]); const action = productAction[2];
        const product = await getProduct(ctx.tenant.id, id);
        if (action === 'status') {
          requireObject(body, ['status']);
          const status = body.status;
          if (!['active','paused','archived'].includes(status)) throw new HttpError(400, 'validation', 'وضعیت کالا معتبر نیست');
          if (status === product.status) return json({ ok: true, message: 'وضعیت کالا همین است' });
          const auditStmt = await auditStatement(meta, { tenantId: ctx.tenant.id, actorType: 'owner', actorUserId: ctx.session.user_id,
            action: 'inventory.product_status', entityType: 'product', entityId: id, before: { status: product.status }, after: { status } });
          await db.batch([{ sql: 'UPDATE products SET status=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=?', params: [status, now, ctx.tenant.id, id] }, auditStmt]);
          return json({ ok: true, message: status === 'active' ? 'کالا دوباره فعال شد' : status === 'paused' ? 'کالا متوقف شد و سابقه آن حفظ می‌شود' : 'کالا بایگانی شد و سابقه آن حفظ می‌شود' });
        }
        if (action === 'photo') {
          requireObject(body, ['dataBase64','mimeType']);
          const mime = body.mimeType;
          if (!['image/jpeg','image/png','image/webp'].includes(mime)) throw new HttpError(400, 'validation', 'فقط عکس JPEG یا PNG یا WebP مجاز است');
          const base64 = String(body.dataBase64 || '').replace(/\s/g, '');
          if (!base64 || base64.length > Math.ceil(MAX_PHOTO_BYTES * 4 / 3) + 8 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
            throw new HttpError(413, 'too_large', 'حجم عکس باید حداکثر ۳۰۰ کیلوبایت باشد');
          }
          let bin; try { bin = atob(base64); } catch { throw new HttpError(400, 'validation', 'فایل عکس معتبر نیست'); }
          if (bin.length < 1 || bin.length > MAX_PHOTO_BYTES) throw new HttpError(413, 'too_large', 'حجم عکس باید حداکثر ۳۰۰ کیلوبایت باشد');
          const b = i => bin.charCodeAt(i);
          const magicOk = mime === 'image/jpeg' ? (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff)
            : mime === 'image/png' ? (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47)
            : (bin.slice(0, 4) === 'RIFF' && bin.slice(8, 12) === 'WEBP');
          if (!magicOk) throw new HttpError(400, 'validation', 'نوع واقعی فایل با عکس اعلام‌شده یکی نیست');
          const beforePhoto = await db.first('SELECT mime_type,byte_size,version FROM product_photos WHERE tenant_id=? AND product_id=?', [ctx.tenant.id, id]);
          const auditStmt = await auditStatement(meta, { tenantId: ctx.tenant.id, actorType: 'owner', actorUserId: ctx.session.user_id,
            action: 'inventory.product_photo_update', entityType: 'product', entityId: id,
            before: beforePhoto ? { mimeType: beforePhoto.mime_type, byteSize: beforePhoto.byte_size } : null,
            after: { mimeType: mime, byteSize: bin.length } });
          await db.batch([
            { sql: `INSERT INTO product_photos(tenant_id,product_id,mime_type,byte_size,data_base64,created_at,updated_at,version) VALUES (?,?,?,?,?,?,?,1)
              ON CONFLICT(tenant_id,product_id) DO UPDATE SET mime_type=excluded.mime_type,byte_size=excluded.byte_size,data_base64=excluded.data_base64,updated_at=excluded.updated_at,version=product_photos.version+1`,
              params: [ctx.tenant.id, id, mime, bin.length, base64, now, now] }, auditStmt]);
          return json({ ok: true, message: 'عکس کالا ثبت شد' });
        }
        // opening-stock and adjustment share warehouse/quantity validation.
        requireObject(body, action === 'opening-stock' ? ['warehouseId','quantity'] : ['warehouseId','direction','quantity','reason']);
        const warehouse = await getWarehouse(ctx.tenant.id, cleanText(body.warehouseId, 1, 80, 'انبار'));
        requireMovable(product, warehouse);
        const qtyMilli = parseQtyMilli(body.quantity);
        const balance = await balanceOf(ctx.tenant.id, id, warehouse.id);
        let type, delta, reason;
        if (action === 'opening-stock') {
          const prior = await db.first("SELECT COUNT(*) c FROM stock_movements WHERE tenant_id=? AND product_id=? AND warehouse_id=? AND movement_type='opening'", [ctx.tenant.id, id, warehouse.id]);
          if (Number(prior.c) > 0) throw new HttpError(409, 'invalid_state', 'موجودی اول دوره این کالا در این انبار قبلاً ثبت شده است و اصلاح بعدی باید با دلیل ثبت شود');
          type = 'opening'; delta = qtyMilli; reason = 'موجودی اول دوره پیش از فعال شدن فاکتور خرید';
        } else {
          if (!['in','out'].includes(body.direction)) throw new HttpError(400, 'validation', 'جهت اصلاح موجودی معتبر نیست');
          reason = cleanText(body.reason, 2, 300, 'دلیل اصلاح موجودی');
          type = body.direction === 'in' ? 'adjustment_in' : 'adjustment_out';
          delta = body.direction === 'in' ? qtyMilli : -qtyMilli;
        }
        if (balance + delta < 0) throw new HttpError(409, 'insufficient_stock', `موجودی این انبار فقط ${qtyText(balance)} است و کاهش بیشتر ممکن نیست و موجودی منفی ساخته نمی‌شود`);
        const groupId = uuid();
        const auditStmt = await auditStatement(meta, { tenantId: ctx.tenant.id, actorType: 'owner', actorUserId: ctx.session.user_id,
          action: action === 'opening-stock' ? 'inventory.opening_stock' : 'inventory.stock_adjustment',
          entityType: 'product', entityId: id,
          before: { warehouseId: warehouse.id, qtyMilli: balance }, after: { warehouseId: warehouse.id, qtyMilli: balance + delta, movementType: type, movementGroupId: groupId }, reason });
        await db.batch([...movementStmts(ctx, [{ productId: id, warehouseId: warehouse.id, type, deltaMilli: delta, balanceAfterMilli: balance + delta }], groupId, reason), auditStmt]);
        return json({ ok: true, balanceMilli: balance + delta, message: action === 'opening-stock' ? 'موجودی اول دوره ثبت شد' : 'اصلاح موجودی با دلیل ثبت شد' });
      }

      if (req.method === 'POST' && path === '/api/inventory/transfers') {
        requireObject(body, ['productId','fromWarehouseId','toWarehouseId','quantity','reason']);
        if (body.fromWarehouseId === body.toWarehouseId) throw new HttpError(400, 'validation', 'انبار مبدأ و مقصد باید متفاوت باشند');
        const product = await getProduct(ctx.tenant.id, cleanText(body.productId, 1, 80, 'کالا'));
        const from = await getWarehouse(ctx.tenant.id, cleanText(body.fromWarehouseId, 1, 80, 'انبار مبدأ'));
        const to = await getWarehouse(ctx.tenant.id, cleanText(body.toWarehouseId, 1, 80, 'انبار مقصد'));
        requireMovable(product, from); requireMovable(product, to);
        const qtyMilli = parseQtyMilli(body.quantity, { label: 'مقدار انتقال' });
        const reason = body.reason ? cleanText(body.reason, 2, 300, 'دلیل انتقال') : 'انتقال بین انبارها';
        const fromBalance = await balanceOf(ctx.tenant.id, product.id, from.id);
        const toBalance = await balanceOf(ctx.tenant.id, product.id, to.id);
        if (fromBalance < qtyMilli) throw new HttpError(409, 'insufficient_stock', `موجودی انبار مبدأ فقط ${qtyText(fromBalance)} است و انتقال بیشتر ممکن نیست و موجودی منفی ساخته نمی‌شود`);
        const groupId = uuid();
        const auditStmt = await auditStatement(meta, { tenantId: ctx.tenant.id, actorType: 'owner', actorUserId: ctx.session.user_id,
          action: 'inventory.stock_transfer', entityType: 'product', entityId: product.id,
          before: { fromWarehouseId: from.id, fromQtyMilli: fromBalance, toWarehouseId: to.id, toQtyMilli: toBalance },
          after: { fromWarehouseId: from.id, fromQtyMilli: fromBalance - qtyMilli, toWarehouseId: to.id, toQtyMilli: toBalance + qtyMilli, movementGroupId: groupId }, reason });
        await db.batch([...movementStmts(ctx, [
          { productId: product.id, warehouseId: from.id, type: 'transfer_out', deltaMilli: -qtyMilli, balanceAfterMilli: fromBalance - qtyMilli },
          { productId: product.id, warehouseId: to.id, type: 'transfer_in', deltaMilli: qtyMilli, balanceAfterMilli: toBalance + qtyMilli }
        ], groupId, reason), auditStmt]);
        return json({ ok: true, message: 'انتقال بین انبارها ثبت شد و موجودی کل ثابت ماند' });
      }

      // Categories, units and warehouses share the same no-delete pattern.
      const simple = [
        ['categories', 'دسته', ['name','description'], r => mapCategory(r)],
        ['units', 'واحد', ['name','symbol'], r => mapUnit(r)],
        ['warehouses', 'انبار', ['name','address'], r => mapWarehouse(r)]
      ];
      for (const [table, label, fields, map] of simple) {
        if (req.method === 'POST' && path === `/api/inventory/${table}`) {
          requireObject(body, fields);
          const name = cleanText(body.name, 1, table === 'units' ? 60 : 100, `نام ${label}`);
          const dup = await db.first(`SELECT id FROM ${table} WHERE tenant_id=? AND normalized_name=?`, [ctx.tenant.id, normalizeName(name)]);
          if (dup) throw new HttpError(409, 'duplicate', `${label}ی با این نام قبلاً ثبت شده است`);
          const id = uuid();
          const extra = table === 'units' ? optionalText(body.symbol, 20, 'نماد واحد')
            : table === 'categories' ? optionalText(body.description, 300, 'توضیح دسته')
            : optionalText(body.address, 300, 'نشانی انبار');
          const extraCol = table === 'units' ? 'symbol' : table === 'categories' ? 'description' : 'address';
          const auditStmt = await auditStatement(meta, { tenantId: ctx.tenant.id, actorType: 'owner', actorUserId: ctx.session.user_id,
            action: `inventory.${table.slice(0, -1)}_create`, entityType: table.slice(0, -1), entityId: id, after: { name, [extraCol]: extra, status: 'active' } });
          await db.batch([{ sql: `INSERT INTO ${table}(tenant_id,id,name,normalized_name,${extraCol},status,created_at,updated_at) VALUES (?,?,?,?,?,'active',?,?)`,
            params: [ctx.tenant.id, id, name, normalizeName(name), extra, now, now] }, auditStmt]);
          return json({ ok: true, id, item: map({ id, name, [extraCol]: extra, status: 'active', version: 1, product_count: 0, active_product_count: 0, total_qty_milli: 0, is_default: 0 }), message: `${label} ثبت شد` }, 201);
        }
        const itemMatch = path.match(new RegExp(`^/api/inventory/${table}/([^/]+)$`));
        const statusMatch = path.match(new RegExp(`^/api/inventory/${table}/([^/]+)/status$`));
        const defaultMatch = table === 'warehouses' ? path.match(/^\/api\/inventory\/warehouses\/([^/]+)\/default$/) : null;
        if (req.method === 'PUT' && itemMatch) {
          requireObject(body, fields);
          const id = decodeURIComponent(itemMatch[1]);
          const before = await db.first(`SELECT * FROM ${table} WHERE tenant_id=? AND id=?`, [ctx.tenant.id, id]);
          if (!before) throw new HttpError(404, 'not_found', `${label} پیدا نشد`);
          const name = cleanText(body.name, 1, table === 'units' ? 60 : 100, `نام ${label}`);
          const dup = await db.first(`SELECT id FROM ${table} WHERE tenant_id=? AND normalized_name=? AND id<>?`, [ctx.tenant.id, normalizeName(name), id]);
          if (dup) throw new HttpError(409, 'duplicate', `${label}ی با این نام قبلاً ثبت شده است`);
          const extra = table === 'units' ? optionalText(body.symbol, 20, 'نماد واحد')
            : table === 'categories' ? optionalText(body.description, 300, 'توضیح دسته')
            : optionalText(body.address, 300, 'نشانی انبار');
          const extraCol = table === 'units' ? 'symbol' : table === 'categories' ? 'description' : 'address';
          const auditStmt = await auditStatement(meta, { tenantId: ctx.tenant.id, actorType: 'owner', actorUserId: ctx.session.user_id,
            action: `inventory.${table.slice(0, -1)}_update`, entityType: table.slice(0, -1), entityId: id,
            before: { name: before.name, [extraCol]: before[extraCol], status: before.status }, after: { name, [extraCol]: extra, status: before.status } });
          await db.batch([{ sql: `UPDATE ${table} SET name=?,normalized_name=?,${extraCol}=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=?`,
            params: [name, normalizeName(name), extra, now, ctx.tenant.id, id] }, auditStmt]);
          return json({ ok: true, item: map({ ...before, name, [extraCol]: extra, version: before.version + 1 }), message: `${label} به‌روز شد` });
        }
        if (req.method === 'POST' && statusMatch) {
          requireObject(body, ['status']);
          const id = decodeURIComponent(statusMatch[1]);
          const before = await db.first(`SELECT * FROM ${table} WHERE tenant_id=? AND id=?`, [ctx.tenant.id, id]);
          if (!before) throw new HttpError(404, 'not_found', `${label} پیدا نشد`);
          const allowed = table === 'warehouses' ? ['active','paused','archived'] : ['active','archived'];
          if (!allowed.includes(body.status)) throw new HttpError(400, 'validation', `وضعیت ${label} معتبر نیست`);
          if (table === 'warehouses' && before.is_default && body.status !== 'active') {
            throw new HttpError(409, 'invalid_state', 'انبار پیش‌فرض متوقف یا بایگانی نمی‌شود و اول انبار دیگری را پیش‌فرض کنید');
          }
          if (table === 'warehouses' && body.status === 'archived') {
            const stock = await db.first('SELECT COALESCE(SUM(qty_milli),0) total FROM stock_balances WHERE tenant_id=? AND warehouse_id=?', [ctx.tenant.id, id]);
            if (Number(stock.total) > 0) throw new HttpError(409, 'invalid_state', 'انباری که موجودی دارد بایگانی نمی‌شود و اول موجودی آن را منتقل کنید');
          }
          const auditStmt = await auditStatement(meta, { tenantId: ctx.tenant.id, actorType: 'owner', actorUserId: ctx.session.user_id,
            action: `inventory.${table.slice(0, -1)}_status`, entityType: table.slice(0, -1), entityId: id,
            before: { status: before.status }, after: { status: body.status } });
          await db.batch([{ sql: `UPDATE ${table} SET status=?,updated_at=?,version=version+1 WHERE tenant_id=? AND id=?`, params: [body.status, now, ctx.tenant.id, id] }, auditStmt]);
          return json({ ok: true, item: map({ ...before, status: body.status, version: before.version + 1 }), message: body.status === 'active' ? `${label} دوباره فعال شد` : `${label} ${body.status === 'paused' ? 'متوقف' : 'بایگانی'} شد و سابقه آن حفظ می‌شود` });
        }
        if (req.method === 'POST' && defaultMatch) {
          requireObject(body, []);
          const id = decodeURIComponent(defaultMatch[1]);
          const warehouse = await getWarehouse(ctx.tenant.id, id);
          if (warehouse.status !== 'active') throw new HttpError(409, 'invalid_state', 'فقط انبار فعال می‌تواند پیش‌فرض باشد');
          const auditStmt = await auditStatement(meta, { tenantId: ctx.tenant.id, actorType: 'owner', actorUserId: ctx.session.user_id,
            action: 'inventory.warehouse_default', entityType: 'warehouse', entityId: id,
            before: { isDefault: Boolean(warehouse.is_default) }, after: { isDefault: true } });
          await db.batch([
            { sql: 'UPDATE warehouses SET is_default=0,updated_at=?,version=version+1 WHERE tenant_id=? AND is_default=1', params: [now, ctx.tenant.id] },
            { sql: 'UPDATE warehouses SET is_default=1,updated_at=?,version=version+1 WHERE tenant_id=? AND id=?', params: [now, ctx.tenant.id, id] },
            auditStmt]);
          return json({ ok: true, message: 'انبار پیش‌فرض تغییر کرد' });
        }
      }
      throw new HttpError(404, 'not_found', 'مسیر کالا و موجودی پیدا نشد');
    });
  }

  return { handle };
}
