import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/core.js';
import { vazirmatnArabicWoff2Base64, vazirmatnLatinWoff2Base64 } from '../src/font.js';

const fontAssets = { get: async key => Buffer.from(key.includes('arabic') ? vazirmatnArabicWoff2Base64 : vazirmatnLatinWoff2Base64, 'base64') };
const migration = ['0001_stage1.sql', '0002_stage2_onboarding.sql', '0003_stage3_inventory.sql']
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

test('stage 3 inventory ledger, warehouses, low stock, no-delete, photo, admin aggregates', async () => {
  const { app, sqlite } = makeApp();
  let r = await call(app, '/api/admin/tenants');
  assert.equal(r.res.status, 401);
  r = await call(app, '/api/inventory/bootstrap');
  assert.equal(r.res.status, 401);

  r = await call(app, '/api/admin/setup', { method: 'POST', body: { displayName: 'محمد', username: 'mohammad', setupCode: 'hello', password: 'admin-password-long' } });
  assert.equal(r.res.status, 201);
  const admin = { cookie: r.cookie, csrf: r.data.csrfToken };

  const a = await makeOwner(app, admin, '09120000021', 'قطعه‌فروشی مرحله سه', 'auto-parts', { fitsVehicle: true, hasSerial: true, wholesaleSales: false });
  const b = await makeOwner(app, admin, '09120000022', 'رنگ‌فروشی مرحله سه', 'paint', { hasVariants: true, soldByMeasure: true, hasExpiry: false });

  // Defaults are seeded once, trade fields are plain Persian, no internal names.
  r = await call(app, '/api/inventory/bootstrap', { cookie: a.cookie });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.ok(r.data.fields.some(f => f.key === 'technicalCode'));
  assert.ok(r.data.fields.some(f => f.key === 'vehicleFit'));
  assert.doesNotMatch(JSON.stringify(r.data), /archetype|compatibility\"|batch_expiry/);
  assert.equal(r.data.warehouses.length, 1);
  assert.equal(r.data.warehouses[0].name, 'انبار اصلی');
  const mainWh = r.data.warehouses[0].id;
  const unitId = r.data.units.find(u => u.name === 'عدد').id;
  r = await call(app, '/api/inventory/bootstrap', { cookie: a.cookie });
  assert.equal(r.data.warehouses.length, 1, 'defaults are idempotent');

  // Paint business gets measured units and colour fields, not vehicle fields.
  r = await call(app, '/api/inventory/bootstrap', { cookie: b.cookie });
  assert.ok(r.data.units.some(u => u.name === 'لیتر'));
  assert.ok(r.data.fields.some(f => f.key === 'colorCode'));
  assert.ok(!r.data.fields.some(f => f.key === 'vehicleFit'));

  // Category + second warehouse.
  r = await call(app, '/api/inventory/categories', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { name: 'لنت و ترمز' } });
  assert.equal(r.res.status, 201); const categoryId = r.data.id;
  r = await call(app, '/api/inventory/categories', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { name: 'لنت و ترمز' } });
  assert.equal(r.res.status, 409);
  r = await call(app, '/api/inventory/warehouses', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { name: 'انبار دوم', address: 'خیابان فرعی' } });
  assert.equal(r.res.status, 201); const secondWh = r.data.id;

  // Product with opening stock, trade attributes and low-stock threshold.
  r = await call(app, '/api/inventory/products', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: {
    name: 'لنت جلو', categoryId, unitId, code: 'BR-1', barcode: '6260001', salePriceToman: 450000,
    lowStockThreshold: '5', attributes: { technicalCode: 'TN-9', vehicleFit: 'پژو ۲۰۶' },
    openingStock: { warehouseId: mainWh, quantity: '۱۰' } } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const productId = r.data.item.id;
  assert.equal(r.data.item.totalQtyMilli, 10000);
  assert.equal(r.data.item.lowStock, false);

  // Duplicate barcode in same tenant rejected, same barcode in other tenant allowed.
  r = await call(app, '/api/inventory/products', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { name: 'لنت عقب', unitId, barcode: '6260001' } });
  assert.equal(r.res.status, 409);
  r = await call(app, '/api/inventory/bootstrap', { cookie: b.cookie });
  const bUnit = r.data.units.find(u => u.name === 'عدد').id;
  r = await call(app, '/api/inventory/products', { method: 'POST', cookie: b.cookie, csrf: b.csrf, body: { name: 'رنگ سفید', unitId: bUnit, barcode: '6260001', attributes: { colorCode: 'W-1' } } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const bProductId = r.data.item.id;

  // Attribute not enabled for the trade is rejected server-side.
  r = await call(app, '/api/inventory/products', { method: 'POST', cookie: b.cookie, csrf: b.csrf, body: { name: 'رنگ مشکی', unitId: bUnit, attributes: { vehicleFit: 'خودرو' } } });
  assert.equal(r.res.status, 400);

  // Tenant isolation: other tenant cannot read/adjust/photo this product.
  r = await call(app, `/api/inventory/products/${productId}/adjustment`, { method: 'POST', cookie: b.cookie, csrf: b.csrf, body: { warehouseId: mainWh, direction: 'in', quantity: '1', reason: 'تلاش' } });
  assert.equal(r.res.status, 404);
  r = await call(app, '/api/inventory/products?q=' + encodeURIComponent('لنت جلو'), { cookie: b.cookie });
  assert.equal(r.data.items.length, 0);
  r = await call(app, `/api/inventory/products/${productId}/photo`, { cookie: b.cookie });
  assert.equal(r.res.status, 404);

  // Transfer keeps total, adjustment with reason, negative stock rejected.
  r = await call(app, '/api/inventory/transfers', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { productId, fromWarehouseId: mainWh, toWarehouseId: secondWh, quantity: '4' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  r = await call(app, '/api/inventory/transfers', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { productId, fromWarehouseId: mainWh, toWarehouseId: secondWh, quantity: '7' } });
  assert.equal(r.res.status, 409);
  assert.match(r.data.error.message, /منفی/);
  r = await call(app, `/api/inventory/products/${productId}/adjustment`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { warehouseId: secondWh, direction: 'out', quantity: '1', reason: '' } });
  assert.equal(r.res.status, 400);
  r = await call(app, `/api/inventory/products/${productId}/adjustment`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { warehouseId: secondWh, direction: 'out', quantity: '1.5', reason: 'شمارش انبار' } });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.balanceMilli, 2500);

  // Opening stock cannot be recorded twice for the same warehouse.
  r = await call(app, `/api/inventory/products/${productId}/opening-stock`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { warehouseId: mainWh, quantity: '1' } });
  assert.equal(r.res.status, 409);

  // Ledger sum equals balances; total is 6 + 2.5 = 8.5.
  const ledger = sqlite.prepare('SELECT COALESCE(SUM(qty_delta_milli),0) s FROM stock_movements WHERE tenant_id=? AND product_id=?').get(a.tenantId, productId);
  const balances = sqlite.prepare('SELECT COALESCE(SUM(qty_milli),0) s FROM stock_balances WHERE tenant_id=? AND product_id=?').get(a.tenantId, productId);
  assert.equal(Number(ledger.s), 8500);
  assert.equal(Number(balances.s), 8500);

  // Drop to/below threshold: low-stock flows to dashboard summary.
  r = await call(app, `/api/inventory/products/${productId}/adjustment`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { warehouseId: mainWh, direction: 'out', quantity: '3.5', reason: 'شمارش انبار' } });
  assert.equal(r.res.status, 200);
  r = await call(app, '/api/inventory/dashboard', { cookie: a.cookie });
  assert.equal(r.data.summary.lowStockCount, 1);
  assert.equal(r.data.summary.lowStock[0].id, productId);
  assert.equal(r.data.summary.lowStock[0].stock.length, 2);
  r = await call(app, '/api/inventory/products?lowStock=1', { cookie: a.cookie });
  assert.equal(r.data.items.length, 1);
  r = await call(app, '/api/inventory/products?q=6260001', { cookie: a.cookie });
  assert.equal(r.data.items.length, 1);

  // Photo: valid JPEG accepted and served only to owner; fake/oversize rejected.
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 0xff, 0xd9]);
  r = await call(app, `/api/inventory/products/${productId}/photo`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { dataBase64: jpeg.toString('base64'), mimeType: 'image/jpeg' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  r = await call(app, `/api/inventory/products/${productId}/photo`, { cookie: a.cookie });
  assert.equal(r.res.status, 200);
  assert.equal(r.res.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual([...r.buf.slice(0, 3)], [0xff, 0xd8, 0xff]);
  r = await call(app, `/api/inventory/products/${productId}/photo`, { cookie: b.cookie });
  assert.equal(r.res.status, 404);
  r = await call(app, `/api/inventory/products/${productId}/photo`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { dataBase64: Buffer.from('not an image').toString('base64'), mimeType: 'image/jpeg' } });
  assert.equal(r.res.status, 400);

  // No hard delete anywhere; pause/archive/reactivate preserve history.
  r = await call(app, `/api/inventory/products/${productId}`, { method: 'DELETE', cookie: a.cookie, csrf: a.csrf });
  assert.equal(r.res.status, 405);
  r = await call(app, `/api/inventory/products/${productId}/status`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { status: 'paused' } });
  assert.equal(r.res.status, 200);
  r = await call(app, `/api/inventory/products/${productId}/adjustment`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { warehouseId: mainWh, direction: 'in', quantity: '1', reason: 'تلاش' } });
  assert.equal(r.res.status, 409);
  r = await call(app, `/api/inventory/products/${productId}/status`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { status: 'archived' } });
  assert.equal(r.res.status, 200);
  assert.ok(sqlite.prepare('SELECT COUNT(*) c FROM stock_movements WHERE product_id=?').get(productId).c >= 4);
  r = await call(app, `/api/inventory/products/${productId}/status`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { status: 'active' } });
  assert.equal(r.res.status, 200);

  // Warehouse with stock cannot be archived; default cannot be paused.
  r = await call(app, `/api/inventory/warehouses/${secondWh}/status`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { status: 'archived' } });
  assert.equal(r.res.status, 409);
  r = await call(app, `/api/inventory/warehouses/${mainWh}/status`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { status: 'paused' } });
  assert.equal(r.res.status, 409);
  r = await call(app, `/api/inventory/warehouses/${secondWh}/default`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: {} });
  assert.equal(r.res.status, 200);

  // Unit cannot change after movements exist.
  r = await call(app, '/api/inventory/bootstrap', { cookie: a.cookie });
  const cartonId = r.data.units.find(u => u.name === 'کارتن').id;
  r = await call(app, `/api/inventory/products/${productId}`, { method: 'PUT', cookie: a.cookie, csrf: a.csrf, body: { name: 'لنت جلو', unitId: cartonId, categoryId } });
  assert.equal(r.res.status, 409);

  // Audit contains inventory events with before/after and no photo bytes.
  const audit = sqlite.prepare("SELECT action, before_json, after_json FROM audit_events WHERE action LIKE 'inventory.%'").all();
  assert.ok(audit.some(x => x.action === 'inventory.product_create'));
  assert.ok(audit.some(x => x.action === 'inventory.stock_transfer' && x.before_json && x.after_json));
  assert.ok(audit.some(x => x.action === 'inventory.stock_adjustment'));
  assert.doesNotMatch(JSON.stringify(audit), /dataBase64|\/9j\//);

  // Super-admin aggregates are real counts per business.
  r = await call(app, '/api/admin/tenants', { cookie: admin.cookie });
  assert.equal(r.res.status, 200);
  const tenantA = r.data.items.find(x => x.id === a.tenantId);
  assert.equal(tenantA.inventory.activeProducts, 1);
  assert.equal(tenantA.inventory.activeWarehouses, 2);
  assert.equal(tenantA.inventory.activeCategories, 1);
  assert.equal(tenantA.inventory.lowStockItems, 1);
  assert.ok(tenantA.inventory.lastMovementAt);
  const tenantB = r.data.items.find(x => x.id === b.tenantId);
  assert.equal(tenantB.inventory.activeProducts, 1);
  assert.equal(tenantB.inventory.lowStockItems, 1); // zero stock, zero threshold

  // CSRF is required for inventory mutations.
  r = await call(app, '/api/inventory/categories', { method: 'POST', cookie: a.cookie, body: { name: 'بدون توکن' } });
  assert.equal(r.res.status, 403);

  // UI carries stage 3, Vazirmatn, Lucide inventory nav and barcode fallback text.
  r = await call(app, '/app');
  assert.match(r.data, /محیط آزمایشی مرحله ۳/);
  r = await call(app, '/assets/app.js?v=20261210-stage3-1');
  assert.match(r.data, /کالا و موجودی/);
  assert.match(r.data, /BarcodeDetector/);
  assert.match(r.data, /بارکد را دستی وارد کنید/);
  assert.match(r.data, /کالا حذف نمی‌شود/);
  r = await call(app, '/healthz');
  assert.equal(r.data.stage, 3);
});

test('inventory requires completed onboarding and active subscription', async () => {
  const { app, advance } = makeApp();
  let r = await call(app, '/api/admin/setup', { method: 'POST', body: { displayName: 'محمد', username: 'mohammad', setupCode: 'hello', password: 'admin-password-long' } });
  const admin = { cookie: r.cookie, csrf: r.data.csrfToken };
  const noSetup = await makeOwner(app, admin, '09120000023', 'بدون راه‌اندازی', null, null);
  r = await call(app, '/api/inventory/bootstrap', { cookie: noSetup.cookie });
  assert.equal(r.res.status, 409);

  const expiring = await makeOwner(app, admin, '09120000024', 'در حال انقضا', 'general', { hasVariants: false, hasExpiry: false, wholesaleSales: false });
  r = await call(app, '/api/inventory/bootstrap', { cookie: expiring.cookie });
  assert.equal(r.res.status, 200);
  advance(16 * 86400000);
  r = await call(app, '/api/login', { method: 'POST', body: { phone: '09120000024', password: 'customer-password' } });
  assert.equal(r.res.status, 403);
  r = await call(app, '/api/inventory/bootstrap', { cookie: expiring.cookie });
  assert.equal(r.res.status, 401);
  r = await call(app, '/api/inventory/categories', { method: 'POST', cookie: expiring.cookie, csrf: expiring.csrf, body: { name: 'دسته' } });
  assert.equal(r.res.status, 401); // session was revoked when expiry was detected
});
