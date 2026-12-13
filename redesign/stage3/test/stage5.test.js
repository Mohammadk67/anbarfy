import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/core.js';
import { vazirmatnArabicWoff2Base64, vazirmatnLatinWoff2Base64 } from '../src/font.js';
import { appJs } from '../src/ui.js';
import { faDigits, groupFa, formatMoneyFa, stripMoneyText, jalaliText, jalaliShort, jalaliYearKey, amountInWordsToman, isValidSheba } from '../src/format.js';

const fontAssets = { get: async key => Buffer.from(key.includes('arabic') ? vazirmatnArabicWoff2Base64 : vazirmatnLatinWoff2Base64, 'base64') };
const migration = ['0001_stage1.sql', '0002_stage2_onboarding.sql', '0003_stage3_inventory.sql', '0004_stage3_corrections.sql', '0005_stage4_purchases.sql', '0006_stage4_ai.sql', '0007_stage4_scoped_locks.sql', '0008_stage5_sales.sql', '0009_stage5_cheque_request_id.sql', '0011_phase1_customer_messengers.sql', '0012_phase2_invoice_payment_method.sql', '0013_phase3_messenger_bots.sql']
  .map(f => fs.readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8')).join('\n');
const setupHash = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';

function makeApp() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(migration);
  let now = Date.UTC(2026, 11, 10, 12, 0, 0);
  const db = {
    async all(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async first(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
    async run(sql, params = []) { const r = sqlite.prepare(sql).run(...params); return { changes: Number(r.changes) }; },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try { const out = []; for (const s of statements) out.push(sqlite.prepare(s.sql).run(...(s.params || []))); sqlite.exec('COMMIT'); return out; }
      catch (e) { sqlite.exec('ROLLBACK'); throw e; }
    }
  };
  const app = createApp({ db, now: () => now, passwordIterations: 1000, adminSetupCodeHash: setupHash,
    dataEncryptionKey: Buffer.alloc(32, 7).toString('base64url'), environment: 'test', fontAssets });
  return { app, sqlite, advance: ms => { now += ms; } };
}
async function call(app, path, { method = 'GET', body, cookie, csrf } = {}) {
  const headers = { origin: 'https://staging.example' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  if (csrf) headers['x-csrf-token'] = csrf;
  const res = await app.fetch(new Request('https://staging.example' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }));
  const buf = Buffer.from(await res.arrayBuffer());
  let data; try { data = JSON.parse(buf.toString('utf8')); } catch { data = buf.toString('utf8'); }
  return { res, data, buf, cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
}
const reg = (phone, businessName) => ({ fullName: 'مالک نمونه', phone, businessName, province: 'کردستان', city: 'دهگلان', address: 'خیابان اصلی، پلاک یک', postalCode: '1234567890', password: 'customer-password' });

async function makeOwner(app, admin, phone, businessName, tradeId, answers) {
  await call(app, '/api/register', { method: 'POST', body: reg(phone, businessName) });
  let r = await call(app, '/api/admin/registrations?q=' + encodeURIComponent(businessName), { cookie: admin.cookie });
  r = await call(app, `/api/admin/registrations/${r.data.items[0].id}/approve`, { method: 'POST', cookie: admin.cookie, csrf: admin.csrf, body: {} });
  assert.equal(r.res.status, 200);
  const tenantId = r.data.tenantId;
  r = await call(app, '/api/login', { method: 'POST', body: { phone, password: 'customer-password' } });
  assert.equal(r.res.status, 200);
  const cookie = r.cookie;
  const me = await call(app, '/api/me', { cookie });
  const csrf = me.data.csrfToken;
  if (tradeId) {
    r = await call(app, '/api/onboarding', { method: 'PUT', cookie, csrf, body: { tradeId, answers } });
    assert.equal(r.res.status, 200, JSON.stringify(r.data));
  }
  return { tenantId, cookie, csrf };
}

test('stage 5 Persian formatting: thousands separators, Persian digits, Jalali dates, amounts in words', () => {
  assert.equal(groupFa(30000), '30٬000');
  assert.equal(groupFa(300000), '300٬000');
  assert.equal(groupFa(3000000), '3٬000٬000');
  assert.equal(faDigits(groupFa(300000)), '۳۰۰٬۰۰۰');
  assert.equal(formatMoneyFa(300000), '۳۰۰٬۰۰۰ تومان');
  assert.equal(stripMoneyText('۳۰۰٬۰۰۰'), '300000');
  assert.equal(stripMoneyText('300,000'), '300000');
  assert.equal(jalaliText('2026-12-10'), '۱۹ آذر ۱۴۰۵');
  assert.equal(jalaliShort('2026-12-11'), '۱۴۰۵/۰۹/۲۰');
  assert.equal(jalaliYearKey('2026-12-10'), 1405);
  assert.equal(jalaliYearKey('2026-03-20'), 1404);
  assert.equal(amountInWordsToman(333500), 'سیصد و سی و سه هزار و پانصد تومان');
  assert.equal(amountInWordsToman(0), 'صفر تومان');
  assert.equal(isValidSheba('IR820150000001234567890123'), true);
  assert.equal(isValidSheba('IR123'), false);
});

test('stage 5 sales customers receipts cheques reminders settings formal invoice isolation admin mobile', async () => {
  const { app, sqlite, advance } = makeApp();
  for (const path of ['/api/sales/bootstrap', '/api/sales/customers', '/api/sales/settings', '/api/sales/reminders']) {
    const r = await call(app, path);
    assert.equal(r.res.status, 401, path);
  }
  let r = await call(app, '/api/admin/setup', { method: 'POST', body: { displayName: 'محمد', username: 'mohammad', setupCode: 'hello', password: 'admin-password-long' } });
  assert.equal(r.res.status, 201);
  const admin = { cookie: r.cookie, csrf: r.data.csrfToken };
  const a = await makeOwner(app, admin, '09120000051', 'فروشگاه مرحله پنج الف', 'auto-parts', { fitsVehicle: true, hasSerial: false, wholesaleSales: false });
  const b = await makeOwner(app, admin, '09120000052', 'فروشگاه مرحله پنج ب', 'paint', { hasVariants: true, soldByMeasure: true, hasExpiry: false });

  r = await call(app, '/api/inventory/bootstrap', { cookie: a.cookie });
  const warehouseId = r.data.warehouses[0].id;
  const unitId = r.data.units.find(u => u.name === 'عدد').id;
  r = await call(app, '/api/inventory/products', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { name: 'لنت فروش', unitId, purchasePriceToman: 100000, salePriceToman: 150000, lowStockThreshold: '20',
      openingStock: { warehouseId, quantity: '10' }, clientRequestId: 'product-5-1' } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const productId = r.data.item.id;
  assert.equal(sqlite.prepare('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=?').get(a.tenantId, productId).qty_milli, 10000);
  r = await call(app, '/api/inventory/products', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { name: 'کالای بدون موجودی', unitId, purchasePriceToman: 1000, salePriceToman: 2000, clientRequestId: 'product-5-2' } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const emptyProductId = r.data.item.id;

  const customerBody = { name: 'مشتری نمونه', phone: '09123333333', city: 'دهگلان', address: 'خیابان فرعی، پلاک دو',
    economicCode: '987', nationalId: '654', creditLimitToman: 10000000, notes: 'مشتری نقدی نیست', openingBalanceToman: 50000, clientRequestId: 'customer-5-1' };
  r = await call(app, '/api/sales/customers', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: customerBody });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const customerId = r.data.item.id;
  assert.equal(r.data.item.balanceToman, 50000, 'opening balance is ledger-derived');
  r = await call(app, '/api/sales/customers', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: customerBody });
  assert.equal(r.data.duplicate, true);
  assert.equal(sqlite.prepare('SELECT COUNT(*) c FROM customers WHERE tenant_id=?').get(a.tenantId).c, 1);

  // Draft invoice: 2 x 150000 = 300000; line discount 10000 -> 290000; doc discount 5000 -> 285000; tax 10% 28500; shipping 20000 -> 333500.
  const invoiceBody = { customerId, warehouseId, invoiceDate: '2026-12-10', dueDate: '2026-12-10',
    items: [{ productId, quantity: '2', unitPriceToman: 150000, lineDiscountToman: 10000 }],
    documentDiscountToman: 5000, taxPercent: '10', shippingToman: 20000, otherChargesToman: 0,
    paymentTerms: 'نقدی', notes: 'فاکتور آزمون', clientRequestId: 'sale-invoice-5-1' };
  r = await call(app, '/api/sales/invoices', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: invoiceBody });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const invoiceId = r.data.item.id;
  const invoiceItemId = r.data.items[0].id;
  assert.equal(r.data.item.status, 'draft');
  assert.equal(r.data.item.documentNumber, null);
  assert.equal(r.data.item.totalToman, 333500);
  assert.equal(r.data.item.jalaliDate, '۱۹ آذر ۱۴۰۵');
  r = await call(app, `/api/sales/customers/${customerId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, 50000, 'draft has no balance effect');
  assert.equal(sqlite.prepare('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=?').get(a.tenantId, productId).qty_milli, 10000, 'draft has no stock effect');
  r = await call(app, '/api/sales/invoices', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: invoiceBody });
  assert.equal(r.data.duplicate, true);
  assert.equal(sqlite.prepare('SELECT COUNT(*) c FROM sales_invoices WHERE tenant_id=?').get(a.tenantId).c, 1);

  // Over-sale above stock and sale at zero stock are both blocked with a Persian error and no negative stock.
  r = await call(app, '/api/sales/invoices', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { customerId, warehouseId, invoiceDate: '2026-12-10', items: [{ productId, quantity: '11', unitPriceToman: 150000 }], finalize: true } });
  assert.equal(r.res.status, 409, JSON.stringify(r.data));
  assert.match(r.data.error.message, /موجودی/);
  r = await call(app, '/api/sales/invoices', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { customerId, warehouseId, invoiceDate: '2026-12-10', items: [{ productId: emptyProductId, quantity: '1', unitPriceToman: 2000 }], finalize: true } });
  assert.equal(r.res.status, 409, JSON.stringify(r.data));
  assert.match(r.data.error.message, /موجودی/);
  assert.equal(sqlite.prepare('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=?').get(a.tenantId, productId).qty_milli, 10000);

  r = await call(app, `/api/sales/invoices/${invoiceId}/finalize`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: {} });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.documentNumber, 1);
  assert.equal(r.data.item.openToman, 333500);
  assert.equal(r.data.item.sellerSnapshot.businessName, 'فروشگاه مرحله پنج الف');
  r = await call(app, `/api/sales/invoices/${invoiceId}/finalize`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: {} });
  assert.equal(r.data.duplicate, true);
  assert.equal(sqlite.prepare("SELECT COUNT(*) c FROM stock_movements WHERE tenant_id=? AND movement_type='sale_out'").get(a.tenantId).c, 1);
  assert.equal(sqlite.prepare('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=?').get(a.tenantId, productId).qty_milli, 8000);
  r = await call(app, `/api/sales/customers/${customerId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, 383500);

  // Second finalized invoice gets the next sequential number.
  r = await call(app, '/api/sales/invoices', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { customerId, warehouseId, invoiceDate: '2026-12-11', dueDate: '2026-12-20',
      items: [{ productId, quantity: '1', unitPriceToman: 150000 }], finalize: true, clientRequestId: 'sale-invoice-5-2' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.documentNumber, 2);
  const invoice2Id = r.data.item.id;
  assert.equal(sqlite.prepare('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=?').get(a.tenantId, productId).qty_milli, 7000);
  r = await call(app, `/api/sales/customers/${customerId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, 533500);

  // Proforma does not change stock or balance, converts to a draft invoice, and the converted invoice finalizes.
  r = await call(app, '/api/sales/proformas', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { customerId, warehouseId, proformaDate: '2026-12-11', validUntilDate: '2026-12-18',
      items: [{ productId, quantity: '1', unitPriceToman: 150000 }], clientRequestId: 'proforma-5-1' } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const proformaId = r.data.item.id;
  assert.equal(r.data.item.documentNumber, 1);
  assert.equal(r.data.item.totalToman, 150000);
  assert.equal(sqlite.prepare('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=?').get(a.tenantId, productId).qty_milli, 7000);
  r = await call(app, `/api/sales/proformas/${proformaId}/convert`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { invoiceDate: '2026-12-11', dueDate: '2026-12-13', clientRequestId: 'convert-5-1' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  const convertedInvoiceId = r.data.invoiceId;
  r = await call(app, `/api/sales/proformas/${proformaId}/convert`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { invoiceDate: '2026-12-11', dueDate: '2026-12-13', clientRequestId: 'convert-5-1' } });
  assert.equal(r.data.duplicate, true);
  assert.equal(r.data.invoiceId, convertedInvoiceId);
  r = await call(app, `/api/sales/invoices/${convertedInvoiceId}`, { cookie: a.cookie });
  assert.equal(r.data.item.status, 'draft');
  assert.equal(r.data.item.totalToman, 150000);
  assert.equal(r.data.item.dueDate, '2026-12-13', 'converted invoice keeps a due date from proforma validity');

  // Credit limit blocks finalization with a Persian error; raising it lets the same invoice finalize.
  r = await call(app, `/api/sales/customers/${customerId}`, { method: 'PUT', cookie: a.cookie, csrf: a.csrf,
    body: { name: 'مشتری نمونه', phone: '09123333333', city: 'دهگلان', address: 'خیابان فرعی، پلاک دو', economicCode: '987', nationalId: '654', creditLimitToman: 600000, notes: 'مشتری نقدی نیست' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  r = await call(app, `/api/sales/invoices/${convertedInvoiceId}/finalize`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: {} });
  assert.equal(r.res.status, 409, JSON.stringify(r.data));
  assert.match(r.data.error.message, /سقف اعتبار/);
  r = await call(app, `/api/sales/customers/${customerId}`, { method: 'PUT', cookie: a.cookie, csrf: a.csrf,
    body: { name: 'مشتری نمونه', phone: '09123333333', city: 'دهگلان', address: 'خیابان فرعی، پلاک دو', economicCode: '987', nationalId: '654', creditLimitToman: 10000000, notes: 'مشتری نقدی نیست' } });
  assert.equal(r.res.status, 200);
  r = await call(app, `/api/sales/invoices/${convertedInvoiceId}/finalize`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: {} });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.documentNumber, 3);
  r = await call(app, `/api/sales/customers/${customerId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, 683500);
  assert.equal(sqlite.prepare('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=?').get(a.tenantId, productId).qty_milli, 6000);

  // Sales return of 1 unit: gross 150000 minus proportional line discount 5000 = 145000; restores stock, reduces receivable.
  const returnBody = { originalInvoiceId: invoiceId, warehouseId, returnDate: '2026-12-11', reason: 'کالای آسیب‌دیده',
    items: [{ originalItemId: invoiceItemId, quantity: '1' }], clientRequestId: 'sale-return-5-1', finalize: true };
  r = await call(app, '/api/sales/returns', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: returnBody });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.documentNumber, 1);
  assert.equal(r.data.item.totalToman, 145000);
  assert.equal(sqlite.prepare('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=?').get(a.tenantId, productId).qty_milli, 7000);
  r = await call(app, `/api/sales/customers/${customerId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, 538500);
  r = await call(app, `/api/sales/invoices/${invoiceId}`, { cookie: a.cookie });
  assert.equal(r.data.item.openToman, 188500);
  r = await call(app, '/api/sales/returns', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: returnBody });
  assert.equal(r.data.duplicate, true);
  assert.equal(sqlite.prepare("SELECT COUNT(*) c FROM stock_movements WHERE tenant_id=? AND movement_type='sale_return_in'").get(a.tenantId).c, 1);
  r = await call(app, '/api/sales/returns', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { originalInvoiceId: invoiceId, warehouseId, reason: 'بیش از اصل', items: [{ originalItemId: invoiceItemId, quantity: '2' }], finalize: true } });
  assert.equal(r.res.status, 409, JSON.stringify(r.data));
  assert.match(r.data.error.message, /باقی‌مانده/);

  // Receipt 200000 auto-allocates to the oldest open invoice first: 188500 to invoice 1, 11500 to invoice 2.
  const receiptBody = { customerId, amountToman: 200000, method: 'transfer', receiptDate: '2026-12-11', reference: 'RCPT-1', clientRequestId: 'receipt-5-1' };
  r = await call(app, '/api/sales/receipts', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: receiptBody });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const receiptId = r.data.item.id;
  assert.deepEqual(r.data.allocations, [{ invoiceId, amountToman: 188500 }, { invoiceId: invoice2Id, amountToman: 11500 }]);
  assert.equal(r.data.customerBalanceToman, 338500);
  r = await call(app, '/api/sales/receipts', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: receiptBody });
  assert.equal(r.data.duplicate, true);
  r = await call(app, `/api/sales/invoices/${invoiceId}`, { cookie: a.cookie });
  assert.equal(r.data.item.openToman, 0);
  assert.equal(r.data.item.paymentState, 'paid');

  // Overpayment stays visible as business credit to the customer.
  r = await call(app, '/api/sales/receipts', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { customerId, amountToman: 400000, method: 'cash', receiptDate: '2026-12-11', clientRequestId: 'receipt-5-2' } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.customerBalanceToman, -61500);
  assert.match(r.data.message, /طلب/);

  // Reversal preserves the original receipt and frees its allocations.
  r = await call(app, `/api/sales/receipts/${receiptId}/reverse`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { reason: 'ثبت اشتباه' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.status, 'reversed');
  assert.equal(r.data.reversal.kind, 'reversal');
  r = await call(app, `/api/sales/customers/${customerId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, 138500);
  r = await call(app, `/api/sales/invoices/${invoiceId}`, { cookie: a.cookie });
  assert.equal(r.data.item.openToman, 188500);

  // Cheque pending does not reduce the balance; clearing creates a receipt and reduces it; bouncing does not.
  r = await call(app, '/api/sales/cheques', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { customerId, chequeNumber: 'CHQ-100', bankName: 'بانک ملی', dueDate: '2026-12-20', amountToman: 100000, clientRequestId: 'cheque-5-1' } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const chequeId = r.data.item.id;
  assert.equal(r.data.item.status, 'pending');
  r = await call(app, `/api/sales/customers/${customerId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, 138500, 'pending cheque does not reduce balance');
  r = await call(app, `/api/sales/cheques/${chequeId}/clear`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { clearDate: '2026-12-11' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.status, 'cleared');
  assert.equal(r.data.customerBalanceToman, 38500);
  r = await call(app, `/api/sales/invoices/${invoiceId}`, { cookie: a.cookie });
  assert.equal(r.data.item.openToman, 88500);
  r = await call(app, '/api/sales/cheques', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { customerId, chequeNumber: 'CHQ-101', bankName: 'بانک ملت', dueDate: '2026-12-25', amountToman: 50000, clientRequestId: 'cheque-5-2' } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const cheque2Id = r.data.item.id;
  r = await call(app, `/api/sales/cheques/${cheque2Id}/bounce`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { reason: 'عدم موجودی' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.status, 'bounced');
  r = await call(app, `/api/sales/customers/${customerId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, 38500, 'bounced cheque does not change balance');

  // Settings with logo: snapshot at finalization is preserved, new invoices use the new profile.
  const png1x1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  r = await call(app, '/api/sales/settings', { method: 'PUT', cookie: a.cookie, csrf: a.csrf,
    body: { displayName: 'فروشگاه نمونه جدید', brandName: 'فروشگاه نمونه جدید', ownerName: 'مالک نمونه', phone: '09123333333',
      address: 'خیابان فرعی، پلاک دو، دهگلان', postalCode: '1234567890', province: 'کردستان', city: 'دهگلان',
      economicCode: '987', nationalId: '654', taxPercent: '10', paymentTerms: 'نقدی', bankAccount: '0101234567',
      sheba: 'IR820150000001234567890123', logoDataBase64: png1x1, logoMimeType: 'image/png' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.settings.brandName, 'فروشگاه نمونه جدید');
  r = await call(app, '/api/sales/settings/logo', { cookie: a.cookie });
  assert.equal(r.res.status, 200);
  assert.equal(r.res.headers.get('content-type'), 'image/png');
  assert.ok(r.buf.length > 0);
  r = await call(app, `/api/sales/invoices/${invoiceId}/formal`, { cookie: a.cookie });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.formal.seller.businessName, 'فروشگاه مرحله پنج الف', 'issued invoice keeps the snapshot from finalization');
  assert.equal(r.data.formal.buyer.name, 'مشتری نمونه');
  assert.equal(r.data.formal.documentNumber, 1);
  assert.equal(r.data.formal.jalaliIssueDate, '۱۹ آذر ۱۴۰۵');
  assert.equal(r.data.formal.totalToman, 333500);
  assert.equal(r.data.formal.totalInWords, 'سیصد و سی و سه هزار و پانصد تومان');
  assert.equal(r.data.formal.lines.length, 1);
  assert.equal(r.data.formal.lines[0].row, 1);
  assert.equal(r.data.formal.lines[0].unitPriceToman, 150000);
  assert.equal(r.data.formal.lines[0].lineTaxToman, 28500);
  assert.equal(r.data.formal.lines[0].lineTotalToman, 318500);
  assert.match(r.data.formal.disclaimer, /مودیان/);
  assert.equal(r.data.formal.seller.logoDataUrl, null, 'issued invoice keeps the no-logo snapshot from finalization');

  // A new invoice after the settings change uses the new profile header.
  r = await call(app, '/api/sales/invoices', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { customerId, warehouseId, invoiceDate: '2026-12-11', items: [{ productId, quantity: '1', unitPriceToman: 150000 }], finalize: true, clientRequestId: 'sale-invoice-5-3' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  const invoice4Id = r.data.item.id;
  assert.equal(r.data.item.documentNumber, 4);
  r = await call(app, `/api/sales/invoices/${invoice4Id}/formal`, { cookie: a.cookie });
  assert.equal(r.data.formal.seller.businessName, 'فروشگاه نمونه جدید');
  assert.match(r.data.formal.seller.logoDataUrl || '', /^data:image\/png;base64,/);

  // Delivery is queued only; no live Telegram/Rubika sending in Stage 5.
  r = await call(app, '/api/sales/deliveries', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { kind: 'invoice', channel: 'telegram', target: '@sanjarkhan', referenceType: 'sales_invoice', referenceId: invoiceId, payloadText: 'فاکتور فروش شماره ۱ به مبلغ ۳۳۳٬۵۰۰ تومان' } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.status, 'queued');
  r = await call(app, '/api/sales/deliveries', { cookie: a.cookie });
  assert.equal(r.data.liveSending, false);
  assert.equal(r.data.items.length, 1);
  assert.equal(r.data.items[0].status, 'queued');

  // Reminders: invoice 1 is overdue after time advances, converted invoice is due soon.
  advance(2 * 86400000);
  r = await call(app, '/api/sales/reminders', { cookie: a.cookie });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  const kinds = r.data.items.map(x => x.kind).sort();
  assert.ok(kinds.includes('overdue'), JSON.stringify(r.data.items));
  assert.ok(kinds.includes('due_soon'), JSON.stringify(r.data.items));
  const overdue = r.data.items.find(x => x.kind === 'overdue');
  assert.equal(overdue.invoiceId, invoiceId);
  assert.equal(overdue.openToman, 88500);
  assert.equal(overdue.daysOverdue, 2);
  r = await call(app, `/api/sales/reminders/${overdue.id}`, { method: 'PUT', cookie: a.cookie, csrf: a.csrf,
    body: { status: 'contacted', note: 'تماس گرفته شد', followUpDate: '2026-12-13' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.status, 'contacted');

  // Tenant isolation across customer, invoice, receipt and settings.
  r = await call(app, `/api/sales/customers/${customerId}`, { cookie: b.cookie });
  assert.equal(r.res.status, 404);
  r = await call(app, `/api/sales/invoices/${invoiceId}`, { cookie: b.cookie });
  assert.equal(r.res.status, 404);
  r = await call(app, '/api/sales/receipts', { method: 'POST', cookie: b.cookie, csrf: b.csrf,
    body: { customerId, amountToman: 1000, method: 'cash' } });
  assert.equal(r.res.status, 404);
  r = await call(app, '/api/sales/settings/logo', { cookie: b.cookie });
  assert.equal(r.res.status, 404);

  // Archive preserves history and blocks new invoices; reactivate restores it. No hard delete anywhere.
  r = await call(app, `/api/sales/customers/${customerId}/status`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { status: 'archived' } });
  assert.equal(r.res.status, 200);
  r = await call(app, '/api/sales/invoices', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { customerId, warehouseId, items: [{ productId, quantity: '1', unitPriceToman: 1000 }] } });
  assert.equal(r.res.status, 409);
  r = await call(app, `/api/sales/customers/${customerId}/status`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { status: 'active' } });
  assert.equal(r.res.status, 200);
  r = await call(app, `/api/sales/customers/${customerId}`, { method: 'DELETE', cookie: a.cookie, csrf: a.csrf });
  assert.equal(r.res.status, 405);
  r = await call(app, `/api/sales/invoices/${invoiceId}`, { method: 'DELETE', cookie: a.cookie, csrf: a.csrf });
  assert.equal(r.res.status, 405);

  // Finalized invoice cancellation is a corrective reversal, not deletion.
  r = await call(app, `/api/sales/invoices/${invoice4Id}/cancel`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { reason: 'ثبت اشتباه' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.status, 'cancelled');
  assert.equal(sqlite.prepare("SELECT COUNT(*) c FROM stock_movements WHERE tenant_id=? AND movement_type='sale_cancel_out'").get(a.tenantId).c, 1);
  r = await call(app, `/api/sales/customers/${customerId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, 38500);

  // Admin overview has no sales/audit detail; business detail has sales aggregates only there.
  // The 2-day time advance above outlives the deliberately short super-admin
  // session, so the admin re-authenticates here instead of weakening it.
  r = await call(app, '/api/admin/login', { method: 'POST', body: { username: 'mohammad', password: 'admin-password-long' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  admin.cookie = r.cookie; admin.csrf = r.data.csrfToken;
  r = await call(app, '/api/admin/overview', { cookie: admin.cookie });
  assert.equal(r.data.stage, 5);
  assert.equal(r.data.sales, undefined);
  assert.doesNotMatch(JSON.stringify(r.data), /auditEvents|customerBalance/);
  r = await call(app, `/api/admin/tenants/${a.tenantId}`, { cookie: admin.cookie });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.sales.activeCustomers, 1);
  assert.equal(r.data.item.sales.finalizedSales, 3);
  assert.equal(r.data.item.sales.customerBalanceToman, 38500);
  assert.equal(r.data.item.sales.pendingCheques, 0);
  assert.equal(r.data.item.audit, undefined);

  const actions = sqlite.prepare("SELECT action FROM audit_events WHERE tenant_id=? AND action LIKE 'sales.%'").all(a.tenantId).map(x => x.action);
  for (const action of ['sales.customer_create', 'sales.invoice_draft_create', 'sales.invoice_finalize', 'sales.proforma_create',
    'sales.proforma_convert', 'sales.return_finalize', 'sales.receipt_create', 'sales.receipt_reverse',
    'sales.cheque_create', 'sales.cheque_clear', 'sales.cheque_bounce', 'sales.settings_update', 'sales.delivery_queue']) {
    assert.ok(actions.includes(action), action);
  }

  // Mobile structure and section colors: sales nav and section, formal invoice A4 styles, grouped money in the client.
  r = await call(app, '/assets/app.css?v=20261212-phase1-df3');
  assert.match(r.data, /@media\(max-width:760px\)/);
  assert.match(r.data, /\.section-sales\{--accent:#c026d3/);
  assert.match(r.data, /\.section-home\{--accent:#1d4ed8/);
  assert.match(r.data, /\.section-inventory\{--accent:#0f766e/);
  assert.match(r.data, /\.section-purchases\{--accent:#b45309/);
  assert.match(r.data, /\.section-ai\{--accent:#6d28d9/);
  assert.match(r.data, /\.section-warehouses\{--accent:#0369a1/);
  assert.match(r.data, /\.invoice/);
  assert.match(r.data, /@media print/);
  r = await call(app, '/assets/app.js?v=20261212-phase1-df3');
  assert.match(r.data, /item\('sales','receiptText','فروش'\)/);
  assert.match(r.data, /فروش و مشتری/);
  assert.match(r.data, /sale-tabs/);
  assert.match(r.data, /فاکتور رسمی/);
  assert.match(r.data, /۳۰۰٬۰۰۰/);
  assert.doesNotMatch(r.data, /toLocaleString\('en-US'\)/);
  r = await call(app, '/app');
  assert.doesNotMatch(r.data, /محیط آزمایشی مرحله ۵/);
  r = await call(app, '/admin');
  assert.doesNotMatch(r.data, /محیط آزمایشی مرحله ۵/);
});

test('served client JavaScript parses as a classic script', () => {
  assert.doesNotThrow(() => new Function(appJs));
});
