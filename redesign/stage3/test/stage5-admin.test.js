import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/core.js';
import { vazirmatnArabicWoff2Base64, vazirmatnLatinWoff2Base64 } from '../src/font.js';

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

async function makeAdmin(app) {
  const r = await call(app, '/api/admin/setup', { method: 'POST', body: { displayName: 'محمد', username: 'mohammad', setupCode: 'hello', password: 'admin-password-long' } });
  assert.equal(r.res.status, 201);
  return { cookie: r.cookie, csrf: r.data.csrfToken };
}

test('stage 5 admin management: unauthenticated is 401 and unknown tenant is 404', async () => {
  const { app } = makeApp();
  let r = await call(app, '/api/admin/tenants/no-such-tenant/stage5');
  assert.equal(r.res.status, 401);
  const admin = await makeAdmin(app);
  r = await call(app, '/api/admin/tenants/no-such-tenant/stage5', { cookie: admin.cookie });
  assert.equal(r.res.status, 404);
  r = await call(app, '/api/admin/tenants/no-such-tenant/stage5?kind=bogus', { cookie: admin.cookie });
  assert.equal(r.res.status, 400);
});

test('stage 5 admin management: real sales data, filters, settings and delivery queue for one business', async () => {
  const { app, sqlite } = makeApp();
  const admin = await makeAdmin(app);
  const a = await makeOwner(app, admin, '09120000061', 'فروشگاه مرحله پنج مدیر', 'auto-parts', { fitsVehicle: true, hasSerial: false, wholesaleSales: false });
  const b = await makeOwner(app, admin, '09120000062', 'فروشگاه مرحله پنج خالی', 'paint', { hasVariants: true, soldByMeasure: true, hasExpiry: false });

  let r = await call(app, '/api/inventory/bootstrap', { cookie: a.cookie });
  const warehouseId = r.data.warehouses[0].id;
  const unitId = r.data.units.find(u => u.name === 'عدد').id;
  r = await call(app, '/api/inventory/products', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { name: 'لنت مدیر', unitId, purchasePriceToman: 100000, salePriceToman: 150000, lowStockThreshold: '20',
      openingStock: { warehouseId, quantity: '10' }, clientRequestId: 'product-admin-1' } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const productId = r.data.item.id;

  const customerBody = { name: 'مشتری مدیر', phone: '09123333333', city: 'دهگلان', address: 'خیابان فرعی، پلاک دو',
    economicCode: '987', nationalId: '654', creditLimitToman: 10000000, notes: '', openingBalanceToman: 50000, clientRequestId: 'customer-admin-1' };
  r = await call(app, '/api/sales/customers', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: customerBody });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const customerId = r.data.item.id;

  const invoiceBody = { customerId, warehouseId, invoiceDate: '2026-12-10', dueDate: '2026-12-10',
    items: [{ productId, quantity: '2', unitPriceToman: 150000, lineDiscountToman: 10000 }],
    documentDiscountToman: 5000, taxPercent: '10', shippingToman: 20000, otherChargesToman: 0,
    paymentTerms: 'نقدی', notes: 'فاکتور آزمون مدیر', clientRequestId: 'sale-invoice-admin-1' };
  r = await call(app, '/api/sales/invoices', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: invoiceBody });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const invoiceId = r.data.item.id;

  // Settings first, so the finalized invoice snapshots the new brand.
  const png1x1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  r = await call(app, '/api/sales/settings', { method: 'PUT', cookie: a.cookie, csrf: a.csrf,
    body: { displayName: 'فروشگاه مدیر', brandName: 'فروشگاه مدیر', ownerName: 'مالک نمونه', phone: '09123333333',
      address: 'خیابان فرعی، پلاک دو، دهگلان', postalCode: '1234567890', province: 'کردستان', city: 'دهگلان',
      economicCode: '987', nationalId: '654', taxPercent: '10', paymentTerms: 'نقدی', bankAccount: '0101234567',
      sheba: 'IR820150000001234567890123', logoDataBase64: png1x1, logoMimeType: 'image/png' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));

  r = await call(app, `/api/sales/invoices/${invoiceId}/finalize`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: {} });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.documentNumber, 1);

  // Overview: real aggregates, one customer, one finalized invoice.
  r = await call(app, `/api/admin/tenants/${a.tenantId}/stage5?kind=overview`, { cookie: admin.cookie });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.stage5Available, true);
  assert.equal(r.data.summary.finalizedSales, 1);
  assert.equal(r.data.summary.finalizedSalesTotalToman, 333500);
  assert.equal(r.data.summary.activeCustomers, 1);
  assert.equal(r.data.customers.length, 1);
  assert.equal(r.data.customers[0].balanceToman, 383500);
  assert.equal(r.data.invoices.length, 1);
  assert.equal(r.data.invoices[0].status, 'finalized');
  assert.equal(r.data.invoices[0].documentNumber, 1);
  assert.equal(r.data.invoices[0].openToman, 333500);
  assert.equal(r.data.invoices[0].sellerSnapshot.brandName, 'فروشگاه مدیر');
  assert.equal(r.data.invoices[0].customerName, 'مشتری مدیر');
  assert.deepEqual(r.data.receipts, []);
  assert.deepEqual(r.data.cheques, []);
  assert.equal(r.data.pendingReminders, 0);

  // Filters: status and search actually narrow the lists.
  r = await call(app, `/api/admin/tenants/${a.tenantId}/stage5?kind=invoices&status=draft`, { cookie: admin.cookie });
  assert.deepEqual(r.data.invoices, []);
  r = await call(app, `/api/admin/tenants/${a.tenantId}/stage5?kind=invoices&status=finalized`, { cookie: admin.cookie });
  assert.equal(r.data.invoices.length, 1);
  r = await call(app, `/api/admin/tenants/${a.tenantId}/stage5?kind=customers&q=${encodeURIComponent('مشتری مدیر')}`, { cookie: admin.cookie });
  assert.equal(r.data.customers.length, 1);
  r = await call(app, `/api/admin/tenants/${a.tenantId}/stage5?kind=customers&q=${encodeURIComponent('ناموجود')}`, { cookie: admin.cookie });
  assert.deepEqual(r.data.customers, []);

  // Settings: the formal header profile the owner set, with the logo flag.
  r = await call(app, `/api/admin/tenants/${a.tenantId}/stage5?kind=settings`, { cookie: admin.cookie });
  assert.equal(r.data.settings.brandName, 'فروشگاه مدیر');
  assert.equal(r.data.settings.displayName, 'فروشگاه مدیر');
  assert.equal(r.data.settings.hasLogo, true);
  assert.equal(r.data.settings.configured, true);
  assert.equal(r.data.settings.telegramChannel, null);

  // Deliveries: nothing queued yet, reported honestly as empty.
  r = await call(app, `/api/admin/tenants/${a.tenantId}/stage5?kind=deliveries`, { cookie: admin.cookie });
  assert.deepEqual(r.data.deliveries.byStatus, []);
  assert.deepEqual(r.data.deliveries.recent, []);

  // Tenant isolation: the other business sees only its own empty data.
  r = await call(app, `/api/admin/tenants/${b.tenantId}/stage5?kind=overview`, { cookie: admin.cookie });
  assert.equal(r.data.summary.finalizedSales, 0);
  assert.equal(r.data.summary.activeCustomers, 0);
  assert.deepEqual(r.data.invoices, []);
  assert.deepEqual(r.data.customers, []);
  assert.equal(r.data.settings.configured, false);
  assert.equal(r.data.settings.brandName, 'فروشگاه مرحله پنج خالی');

  // The stage5 view is audited, and audit stays out of this payload.
  const auditCount = sqlite.prepare(`SELECT COUNT(*) c FROM audit_events WHERE action='admin.tenant_stage5_view' AND tenant_id=?`).get(a.tenantId).c;
  assert.ok(auditCount >= 1);
  assert.equal(r.data.audit, undefined);
});
