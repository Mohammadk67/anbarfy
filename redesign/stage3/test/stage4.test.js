import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/core.js';
import { vazirmatnArabicWoff2Base64, vazirmatnLatinWoff2Base64 } from '../src/font.js';
import { appJs } from '../src/ui.js';

const fontAssets = { get: async key => Buffer.from(key.includes('arabic') ? vazirmatnArabicWoff2Base64 : vazirmatnLatinWoff2Base64, 'base64') };
const migration = ['0001_stage1.sql', '0002_stage2_onboarding.sql', '0003_stage3_inventory.sql', '0004_stage3_corrections.sql','0005_stage4_purchases.sql','0006_stage4_ai.sql','0007_stage4_scoped_locks.sql']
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

import { lineTotalToman, documentTotals } from '../src/purchases.js';

test('stage 4 money arithmetic rounds half-up once per line and document', () => {
  assert.deepEqual(lineTotalToman(1500, 333, 0), { grossToman: 500, totalToman: 500 });
  const totals = documentTotals({ lines: [{ grossToman: 10005, lineDiscountToman: 5 }],
    documentDiscountToman: 1000, taxBps: 1000, shippingToman: 200, otherChargesToman: 50 });
  assert.equal(totals.taxToman, 900);
  assert.equal(totals.totalToman, 10150);
});

test('stage 4 suppliers purchases payments returns ledger isolation admin and mobile shell', async () => {
  const { app, sqlite } = makeApp();
  let r = await call(app, '/api/purchases/bootstrap');
  assert.equal(r.res.status, 401);
  r = await call(app, '/api/admin/setup', { method: 'POST', body: { displayName: 'محمد', username: 'mohammad', setupCode: 'hello', password: 'admin-password-long' } });
  assert.equal(r.res.status, 201);
  const admin = { cookie: r.cookie, csrf: r.data.csrfToken };
  const a = await makeOwner(app, admin, '09120000041', 'قطعه‌فروشی مرحله چهار', 'auto-parts', { fitsVehicle: true, hasSerial: false, wholesaleSales: false });
  const b = await makeOwner(app, admin, '09120000042', 'فروشگاه دوم مرحله چهار', 'paint', { hasVariants: true, soldByMeasure: true, hasExpiry: false });

  r = await call(app, '/api/inventory/bootstrap', { cookie: a.cookie });
  const warehouseId = r.data.warehouses[0].id;
  const unitId = r.data.units.find(u => u.name === 'عدد').id;
  r = await call(app, '/api/inventory/products', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { name: 'لنت خرید', unitId, purchasePriceToman: 100000, lowStockThreshold: '20' } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const productId = r.data.item.id;

  const supplierBody = { name: 'تأمین‌کننده اصلی', phone: '09121111111', city: 'تهران', address: 'بازار اصلی',
    economicCode: '123', nationalId: '456', delivererName: 'تحویل‌دهنده', deliveryMethod: 'by_supplier',
    freightCostToman: 5000, notes: 'توضیح', openingBalanceToman: 10000, clientRequestId: 'supplier-request-1' };
  r = await call(app, '/api/purchases/suppliers', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: supplierBody });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const supplierId = r.data.item.id;
  assert.equal(r.data.item.balanceToman, 10000);
  r = await call(app, '/api/purchases/suppliers', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: supplierBody });
  assert.equal(r.data.duplicate, true);
  assert.equal(sqlite.prepare('SELECT COUNT(*) c FROM suppliers WHERE tenant_id=?').get(a.tenantId).c, 1);

  r = await call(app, `/api/purchases/suppliers/${supplierId}/catalog`, { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { name: 'لنت کاتالوگ', code: 'CAT-1', categoryText: 'ترمز', purchasePriceToman: 99000, qtyPerCarton: '10', cartonPriceToman: 950000 } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  assert.equal(sqlite.prepare('SELECT COUNT(*) c FROM stock_movements WHERE tenant_id=?').get(a.tenantId).c, 0);

  const invoiceBody = { supplierId, warehouseId, invoiceDate: '2026-12-10', supplierInvoiceNumber: 'S-100',
    items: [{ productId, quantity: '10', unitPriceToman: 100000, lineDiscountToman: 5000 }],
    documentDiscountToman: 10000, taxPercent: '10', shippingToman: 20000, otherChargesToman: 0,
    clientRequestId: 'invoice-request-1' };
  // 1,000,000 - 5,000 - 10,000 = 985,000; tax 98,500; shipping 20,000 => 1,103,500
  r = await call(app, '/api/purchases/invoices', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: invoiceBody });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const invoiceId = r.data.item.id;
  const invoiceItemId = r.data.items[0].id;
  assert.equal(r.data.item.status, 'draft');
  assert.equal(r.data.item.documentNumber, null);
  assert.equal(r.data.item.totalToman, 1103500);
  r = await call(app, `/api/purchases/suppliers/${supplierId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, 10000, 'draft does not change balance');
  assert.equal(sqlite.prepare('SELECT COALESCE(SUM(qty_milli),0) s FROM stock_balances WHERE tenant_id=?').get(a.tenantId).s, 0);

  r = await call(app, '/api/purchases/invoices', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: invoiceBody });
  assert.equal(r.data.duplicate, true);
  assert.equal(sqlite.prepare('SELECT COUNT(*) c FROM purchase_invoices WHERE tenant_id=?').get(a.tenantId).c, 1);

  r = await call(app, `/api/purchases/invoices/${invoiceId}/finalize`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: {} });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.documentNumber, 1);
  assert.equal(r.data.item.openToman, 1103500);
  r = await call(app, `/api/purchases/invoices/${invoiceId}/finalize`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: {} });
  assert.equal(r.data.duplicate, true);
  assert.equal(sqlite.prepare("SELECT COUNT(*) c FROM stock_movements WHERE tenant_id=? AND movement_type='purchase_in'").get(a.tenantId).c, 1);
  assert.equal(sqlite.prepare('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=? AND warehouse_id=?').get(a.tenantId, productId, warehouseId).qty_milli, 10000);
  r = await call(app, `/api/purchases/suppliers/${supplierId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, 1113500);
  r = await call(app, '/api/inventory/dashboard', { cookie: a.cookie });
  assert.equal(r.data.summary.lowStockCount, 1, 'purchase receipt flows into low-stock dashboard');

  const paymentBody = { supplierId, amountToman: 500000, method: 'transfer', paymentDate: '2026-12-10',
    reference: 'PAY-1', clientRequestId: 'payment-request-1' };
  r = await call(app, '/api/purchases/payments', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: paymentBody });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const paymentId = r.data.item.id;
  assert.equal(r.data.supplierBalanceToman, 613500);
  assert.deepEqual(r.data.allocations, [{ invoiceId, amountToman: 500000 }]);
  r = await call(app, '/api/purchases/payments', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: paymentBody });
  assert.equal(r.data.duplicate, true);
  r = await call(app, `/api/purchases/invoices/${invoiceId}`, { cookie: a.cookie });
  assert.equal(r.data.item.openToman, 603500);
  assert.equal(r.data.item.paymentState, 'partial');

  r = await call(app, `/api/purchases/payments/${paymentId}/reverse`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { reason: 'ثبت اشتباه' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.status, 'reversed');
  assert.equal(r.data.reversal.kind, 'reversal');
  r = await call(app, `/api/purchases/suppliers/${supplierId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, 1113500);
  r = await call(app, `/api/purchases/invoices/${invoiceId}`, { cookie: a.cookie });
  assert.equal(r.data.item.openToman, 1103500);

  const returnBody = { originalInvoiceId: invoiceId, warehouseId, returnDate: '2026-12-11', reason: 'کالای آسیب‌دیده',
    items: [{ originalItemId: invoiceItemId, quantity: '2' }], clientRequestId: 'return-request-1', finalize: true };
  // Gross 200,000 minus proportional line discount 1,000 = 199,000
  r = await call(app, '/api/purchases/returns', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: returnBody });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.documentNumber, 1);
  assert.equal(r.data.item.totalToman, 199000);
  assert.equal(sqlite.prepare('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=?').get(a.tenantId, productId).qty_milli, 8000);
  r = await call(app, `/api/purchases/suppliers/${supplierId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, 914500);
  r = await call(app, '/api/purchases/returns', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: returnBody });
  assert.equal(r.data.duplicate, true);
  assert.equal(sqlite.prepare("SELECT COUNT(*) c FROM stock_movements WHERE tenant_id=? AND movement_type='purchase_return_out'").get(a.tenantId).c, 1);

  r = await call(app, '/api/purchases/returns', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { originalInvoiceId: invoiceId, warehouseId, reason: 'بیش از اصل', items: [{ originalItemId: invoiceItemId, quantity: '9' }], finalize: true } });
  assert.equal(r.res.status, 409);
  assert.match(r.data.error.message, /باقی‌مانده/);

  // Remove stock manually, then a valid-quantity return must not go negative.
  r = await call(app, `/api/inventory/products/${productId}/adjustment`, { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { warehouseId, direction: 'out', quantity: '7', reason: 'شمارش' } });
  assert.equal(r.res.status, 200);
  r = await call(app, '/api/purchases/returns', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { originalInvoiceId: invoiceId, warehouseId, reason: 'برگشت دوم', items: [{ originalItemId: invoiceItemId, quantity: '2' }], finalize: true } });
  assert.equal(r.res.status, 409);
  assert.match(r.data.error.message, /منفی/);
  assert.equal(sqlite.prepare('SELECT qty_milli FROM stock_balances WHERE tenant_id=? AND product_id=?').get(a.tenantId, productId).qty_milli, 1000);

  // Overpayment remains visible as supplier credit.
  r = await call(app, '/api/purchases/payments', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { supplierId, amountToman: 1000000, method: 'cash', paymentDate: '2026-12-11', clientRequestId: 'payment-request-2' } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.supplierBalanceToman, -85500);
  assert.match(r.data.message, /طلب شما/);

  // Archive preserves balance/history and blocks new purchase finalization path.
  r = await call(app, `/api/purchases/suppliers/${supplierId}/status`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { status: 'archived' } });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.item.balanceToman, -85500);
  r = await call(app, '/api/purchases/invoices', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { supplierId, warehouseId, items: [{ productId, quantity: '1', unitPriceToman: 1000 }] } });
  assert.equal(r.res.status, 409);
  r = await call(app, `/api/purchases/suppliers/${supplierId}/status`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { status: 'active' } });
  assert.equal(r.res.status, 200);
  r = await call(app, `/api/purchases/suppliers/${supplierId}`, { method: 'DELETE', cookie: a.cookie, csrf: a.csrf });
  assert.equal(r.res.status, 405);

  // Second document gets next sequential number.
  r = await call(app, '/api/purchases/invoices', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { supplierId, warehouseId, invoiceDate: '2026-12-11', items: [{ productId, quantity: '1', unitPriceToman: 1000 }], finalize: true } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.documentNumber, 2);
  const secondInvoiceId = r.data.item.id;

  // Tenant isolation across supplier, invoice and payment creation.
  r = await call(app, `/api/purchases/suppliers/${supplierId}`, { cookie: b.cookie });
  assert.equal(r.res.status, 404);
  r = await call(app, `/api/purchases/invoices/${invoiceId}`, { cookie: b.cookie });
  assert.equal(r.res.status, 404);
  r = await call(app, '/api/purchases/payments', { method: 'POST', cookie: b.cookie, csrf: b.csrf,
    body: { supplierId, amountToman: 1000, method: 'cash' } });
  assert.equal(r.res.status, 404);

  // Admin overview has no purchase/audit detail; business detail has purchase aggregates only there.
  r = await call(app, '/api/admin/overview', { cookie: admin.cookie });
  assert.equal(r.data.stage, 5);
  assert.equal(r.data.purchases, undefined);
  assert.doesNotMatch(JSON.stringify(r.data), /auditEvents|supplierBalance/);
  r = await call(app, `/api/admin/tenants/${a.tenantId}`, { cookie: admin.cookie });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.purchases.activeSuppliers, 1);
  assert.equal(r.data.item.purchases.finalizedPurchases, 2);
  assert.equal(r.data.item.purchases.finalizedReturns, 1);
  assert.equal(r.data.item.purchases.supplierBalanceToman, -84500);
  assert.equal(r.data.item.audit, undefined);

  // Finalized invoice cancellation is a corrective stock/ledger reversal, not deletion.
  r = await call(app, `/api/purchases/invoices/${secondInvoiceId}/cancel`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { reason: 'ثبت اشتباه' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.status, 'cancelled');
  assert.equal(sqlite.prepare("SELECT COUNT(*) c FROM stock_movements WHERE tenant_id=? AND movement_type='purchase_cancel_out'").get(a.tenantId).c, 1);
  r = await call(app, `/api/purchases/suppliers/${supplierId}`, { cookie: a.cookie });
  assert.equal(r.data.item.balanceToman, -85500);

  const actions = sqlite.prepare("SELECT action FROM audit_events WHERE tenant_id=? AND action LIKE 'purchase.%'").all(a.tenantId).map(x => x.action);
  for (const action of ['purchase.supplier_create','purchase.invoice_draft_create','purchase.invoice_finalize',
    'purchase.supplier_payment_create','purchase.supplier_payment_reverse','purchase.return_finalize','purchase.supplier_status']) {
    assert.ok(actions.includes(action), action);
  }

  r = await call(app, '/assets/app.css?v=20261212-phase1-df3');
  assert.match(r.data, /@media\(max-width:760px\)/);
  assert.match(r.data, /\.app-nav,\.admin-tabs\{position:fixed/);
  assert.match(r.data, /safe-area-inset-bottom/);
  assert.match(r.data, /\.sticky-actions/);
  r = await call(app, '/assets/app.js?v=20261212-phase1-df3');
  assert.match(r.data, /item\('purchases','truck','خرید'\)/);
  assert.match(r.data, /purchase-tabs/);
  assert.match(r.data, /این سند داخلی انبار است و صورت‌حساب رسمی مالیاتی نیست/);
  assert.match(r.data, /خرید و تأمین‌کننده همین کسب‌وکار/);
  r = await call(app, '/admin');
  assert.doesNotMatch(r.data, /محیط آزمایشی مرحله ۵/);
});

test('served client JavaScript parses as a classic script', () => {
  assert.doesNotThrow(() => new Function(appJs));
});
