import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/core.js';
import { vazirmatnArabicWoff2Base64, vazirmatnLatinWoff2Base64 } from '../src/font.js';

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
  assert.doesNotMatch(r.data, /محیط آزمایشی مرحله ۵/);
  r = await call(app, '/assets/app.js?v=20261212-phase1-df3');
  assert.match(r.data, /کالا و موجودی/);
  assert.match(r.data, /BarcodeDetector/);
  assert.match(r.data, /بارکد را دستی وارد کنید/);
  assert.match(r.data, /کالا حذف نمی‌شود/);
  r = await call(app, '/healthz');
  assert.equal(r.data.stage, 5);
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

test('stage 3 corrections: prominent quantity, category counts, idempotency, edit adjustment, rich super-admin', async () => {
  const { app, sqlite } = makeApp();
  for (const path of ['/api/admin/overview','/api/admin/tenants/x','/api/admin/export/tenants.csv','/api/admin/export/audit.csv']) {
    const r = await call(app, path); assert.equal(r.res.status, 401, path);
  }
  let r = await call(app, '/api/admin/setup', { method:'POST', body:{ displayName:'محمد', username:'mohammad', setupCode:'hello', password:'admin-password-long' } });
  const admin = { cookie:r.cookie, csrf:r.data.csrfToken };
  const a = await makeOwner(app, admin, '09120000031', '=کسب‌وکار اصلاحات', 'auto-parts', { fitsVehicle:true, hasSerial:true, wholesaleSales:false });
  const b = await makeOwner(app, admin, '09120000032', 'کسب‌وکار دوم اصلاحات', 'general', { hasVariants:false, hasExpiry:false, wholesaleSales:false });
  // customer cookie is not a super-admin cookie
  r = await call(app, '/api/admin/overview', { cookie:a.cookie }); assert.equal(r.res.status, 401);

  r = await call(app, '/api/inventory/bootstrap', { cookie:a.cookie });
  const unitId = r.data.units.find(u=>u.name==='عدد').id;
  const wh = r.data.warehouses[0].id;
  // category quick-add path backend + counts + duplicate Persian error
  r = await call(app, '/api/inventory/categories', { method:'POST', cookie:a.cookie, csrf:a.csrf, body:{ name:'ترمز' } });
  assert.equal(r.res.status, 201); assert.equal(r.data.item.name, 'ترمز'); const catId = r.data.item.id;
  r = await call(app, '/api/inventory/categories', { method:'POST', cookie:a.cookie, csrf:a.csrf, body:{ name:'ترمز' } });
  assert.equal(r.res.status, 409); assert.match(r.data.error.message, /قبلاً ثبت شده/);
  // quantity zero, default warehouse omitted
  r = await call(app, '/api/inventory/products', { method:'POST', cookie:a.cookie, csrf:a.csrf, body:{ name:'کالای صفر', unitId, categoryId:catId, openingStock:{ quantity:'0' }, clientRequestId:'req-zero-1' } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data)); assert.equal(r.data.item.totalQtyMilli, 0);
  // quantity >0 default warehouse + idempotent retry
  const payload = { name:'لنت اصلاحی', unitId, categoryId:catId, lowStockThreshold:'5', openingStock:{ quantity:'3' }, clientRequestId:'req-qty-1' };
  r = await call(app, '/api/inventory/products', { method:'POST', cookie:a.cookie, csrf:a.csrf, body:payload });
  assert.equal(r.res.status, 201); const pid = r.data.item.id; assert.equal(r.data.item.totalQtyMilli, 3000);
  assert.equal(r.data.item.stock[0].warehouseId, wh); assert.equal(r.data.item.lowStock, true);
  r = await call(app, '/api/inventory/products', { method:'POST', cookie:a.cookie, csrf:a.csrf, body:payload });
  assert.equal(r.res.status, 200); assert.equal(r.data.duplicate, true); assert.equal(r.data.item.id, pid);
  assert.equal(sqlite.prepare('SELECT COUNT(*) c FROM products WHERE tenant_id=? AND name=?').get(a.tenantId,'لنت اصلاحی').c, 1);
  assert.equal(sqlite.prepare('SELECT COALESCE(SUM(qty_delta_milli),0) s FROM stock_movements WHERE product_id=?').get(pid).s, 3000);
  // same request id in other tenant is isolated (creates its own, after bootstrap)
  r = await call(app, '/api/inventory/bootstrap', { cookie:b.cookie }); const bUnit = r.data.units.find(u=>u.name==='عدد').id;
  r = await call(app, '/api/inventory/products', { method:'POST', cookie:b.cookie, csrf:b.csrf, body:{ name:'کالای دوم', unitId:bUnit, openingStock:{quantity:'1'}, clientRequestId:'req-qty-1' } });
  assert.equal(r.res.status, 201); assert.notEqual(r.data.item.id, pid);
  // invalid / negative quantity
  for (const q of ['-1','abc','1.2345']) {
    r = await call(app, '/api/inventory/products', { method:'POST', cookie:a.cookie, csrf:a.csrf, body:{ name:'نامعتبر '+q, unitId, openingStock:{quantity:q} } });
    assert.equal(r.res.status, 400, q);
  }
  // category counts
  r = await call(app, '/api/inventory/bootstrap', { cookie:a.cookie });
  const cat = r.data.categories.find(c=>c.id===catId); assert.equal(cat.productCount, 2); assert.equal(cat.activeProductCount, 2);
  // archived category cannot be newly selected, existing product can keep it
  r = await call(app, `/api/inventory/categories/${catId}/status`, { method:'POST', cookie:a.cookie, csrf:a.csrf, body:{ status:'archived' } }); assert.equal(r.res.status,200);
  r = await call(app, '/api/inventory/products', { method:'POST', cookie:a.cookie, csrf:a.csrf, body:{ name:'کالای دسته بایگانی', unitId, categoryId:catId } }); assert.equal(r.res.status,409);
  r = await call(app, `/api/inventory/categories/${catId}/status`, { method:'POST', cookie:a.cookie, csrf:a.csrf, body:{ status:'active' } }); assert.equal(r.res.status,200);
  // edit with audited adjustment + reason; metadata-only edit does not change stock
  r = await call(app, `/api/inventory/products/${pid}`, { method:'PUT', cookie:a.cookie, csrf:a.csrf, body:{ name:'لنت اصلاحی', unitId, categoryId:catId, lowStockThreshold:'5', stockAdjustment:{ warehouseId:wh, direction:'in', quantity:'4', reason:'شمارش اصلاحی' } } });
  assert.equal(r.res.status,200,JSON.stringify(r.data)); assert.equal(r.data.item.totalQtyMilli,7000);
  const adjAudit = sqlite.prepare("SELECT reason,before_json,after_json FROM audit_events WHERE action='inventory.product_update' ORDER BY seq DESC LIMIT 1").get();
  assert.equal(adjAudit.reason,'شمارش اصلاحی'); assert.match(adjAudit.after_json,/stockAdjustment/);
  r = await call(app, `/api/inventory/products/${pid}`, { method:'PUT', cookie:a.cookie, csrf:a.csrf, body:{ name:'لنت اصلاحی ویرایش', unitId, categoryId:catId, lowStockThreshold:'5' } });
  assert.equal(r.data.item.totalQtyMilli,7000);
  // edit adjustment negative stock rejected, missing reason rejected
  r = await call(app, `/api/inventory/products/${pid}`, { method:'PUT', cookie:a.cookie, csrf:a.csrf, body:{ name:'لنت اصلاحی ویرایش', unitId, categoryId:catId, stockAdjustment:{ warehouseId:wh, direction:'out', quantity:'99', reason:'تلاش' } } });
  assert.equal(r.res.status,409); assert.match(r.data.error.message,/منفی/);
  r = await call(app, `/api/inventory/products/${pid}`, { method:'PUT', cookie:a.cookie, csrf:a.csrf, body:{ name:'لنت اصلاحی ویرایش', unitId, categoryId:catId, stockAdjustment:{ warehouseId:wh, direction:'out', quantity:'1', reason:'' } } });
  assert.equal(r.res.status,400);
  // dashboard low-stock flow after dropping
  r = await call(app, `/api/inventory/products/${pid}`, { method:'PUT', cookie:a.cookie, csrf:a.csrf, body:{ name:'لنت اصلاحی ویرایش', unitId, categoryId:catId, lowStockThreshold:'5', stockAdjustment:{ warehouseId:wh, direction:'out', quantity:'3', reason:'شمارش' } } });
  assert.equal(r.data.item.totalQtyMilli,4000);
  r = await call(app, '/api/inventory/dashboard', { cookie:a.cookie }); assert.ok(r.data.summary.lowStock.some(p=>p.id===pid));

  // super-admin overview: operational, no inventory vanity aggregates at top level
  r = await call(app, '/api/admin/overview', { cookie:admin.cookie }); assert.equal(r.res.status,200);
  assert.equal(r.data.businesses.total, 2); assert.equal(r.data.registrations.approved, 2);
  assert.equal(r.data.businesses.byAccess.trial, 2); assert.ok(r.data.sessions.customer >= 2);
  assert.equal(r.data.activeProducts, undefined); assert.doesNotMatch(JSON.stringify(r.data.businesses),/lowStock|activeProducts|activeWarehouses/);
  assert.equal(typeof r.data.securityEvents, 'number'); assert.equal(r.data.recentSecurityEvents, undefined); assert.equal(r.data.recentActivity, undefined);
  // filters + detail (inventory only inside detail)
  r = await call(app, '/api/admin/tenants?accessState=trial&tradeId=auto-parts&onboardingStatus=complete', { cookie:admin.cookie });
  assert.equal(r.data.items.length,1); assert.equal(r.data.items[0].id,a.tenantId);
  r = await call(app, '/api/admin/tenants?accessState=bogus', { cookie:admin.cookie }); assert.equal(r.res.status,400);
  r = await call(app, `/api/admin/tenants/${a.tenantId}`, { cookie:admin.cookie }); assert.equal(r.res.status,200);
  assert.equal(r.data.item.address,'خیابان اصلی، پلاک یک'); assert.equal(r.data.item.postalCode,'1234567890');
  assert.equal(r.data.item.tradeLabel,'قطعه‌فروشی خودرو'); assert.ok(r.data.item.inventory.activeProducts>=2);
  assert.equal(r.data.item.recentAudit, undefined);
  // registrations filter
  r = await call(app, '/api/admin/registrations?status=approved', { cookie:admin.cookie }); assert.equal(r.data.items.length,2);
  r = await call(app, '/api/admin/registrations?status=pending', { cookie:admin.cookie }); assert.equal(r.data.items.length,0);
  // audit filters
  r = await call(app, `/api/admin/audit?tenantId=${a.tenantId}&action=inventory.product_create&result=success`, { cookie:admin.cookie });
  assert.ok(r.data.items.length>=1); assert.ok(r.data.items.every(x=>x.tenantId===a.tenantId && x.action==='inventory.product_create'));
  assert.equal(r.data.chainValid,true);
  r = await call(app, '/api/admin/audit?result=bogus', { cookie:admin.cookie }); assert.equal(r.res.status,400);
  // CSV exports work and escape formula-leading cells
  r = await call(app, '/api/admin/export/tenants.csv', { cookie:admin.cookie }); assert.equal(r.res.status,200);
  assert.match(r.res.headers.get('content-type'),/text\/csv/); assert.match(r.data,/business_name/); assert.match(r.data,/"'=کسب‌وکار اصلاحات"/);
  r = await call(app, '/api/admin/export/registrations.csv', { cookie:admin.cookie }); assert.equal(r.res.status,200); assert.match(r.data,/postal_code/);
  r = await call(app, '/api/admin/export/audit.csv', { cookie:admin.cookie }); assert.equal(r.res.status,200); assert.match(r.data,/event_hash/);
  assert.ok(sqlite.prepare("SELECT COUNT(*) c FROM audit_events WHERE action='admin.export'").get().c>=3);
  // revoke sessions: audited, customer session then denied
  r = await call(app, `/api/admin/tenants/${a.tenantId}/revoke-sessions`, { method:'POST', cookie:admin.cookie, csrf:admin.csrf, body:{ reason:'آزمون امنیتی' } });
  assert.equal(r.res.status,200,JSON.stringify(r.data)); assert.ok(r.data.tenant.revokedSessions>=1);
  r = await call(app, '/api/me', { cookie:a.cookie }); assert.equal(r.res.status,401);
  assert.ok(sqlite.prepare("SELECT COUNT(*) c FROM audit_events WHERE action='admin.tenant_revoke-sessions'").get().c===1);
  // Overview box destinations have real server filters; audit is separate from overview.
  r = await call(app, '/api/admin/tenants?activeSessionsOnly=1', { cookie:admin.cookie });
  assert.ok(r.data.items.length>=1); assert.ok(r.data.items.every(x=>x.activeSessions>0));
  r = await call(app, '/api/admin/tenants?expiringSoon=1', { cookie:admin.cookie });
  assert.equal(r.data.items.length,0); // both trials end in 15 days, outside the 3-day window
  r = await call(app, '/api/admin/tenants?expiringSoon=bogus', { cookie:admin.cookie }); assert.equal(r.res.status,400);
  r = await call(app, '/api/admin/audit?securityOnly=1', { cookie:admin.cookie });
  assert.ok(r.data.items.every(x=>x.result!=='success'));
  r = await call(app, '/api/admin/audit?securityOnly=bogus', { cookie:admin.cookie }); assert.equal(r.res.status,400);
  r = await call(app, '/admin');
  assert.ok(r.data.indexOf('class="tabs admin-tabs"') < r.data.indexOf('id="admin-overview"'), 'admin nav must stay above overview content');
  assert.ok(r.data.indexOf('class="tabs admin-tabs"') < r.data.indexOf('id="admin-list-section"'), 'admin nav must stay above list sections');
  // UI strings for corrections
  r = await call(app, '/assets/app.js?v=20261212-phase1-df3');
  for (const s of ['چقدر از این کالا دارید','افزودن دسته و انتخاب آن','مدیریت دسته‌های کالا','تعداد موجودی فعلی این کالا','نمای کلی عملیات','جزئیات کامل','قطع نشست‌های مالک']) assert.ok(r.data.includes(s), s);
  assert.doesNotMatch(r.data, /وضعیت راه‌اندازی و موجودی مرحله/);
  for (const s of ['data-admin-target','registrationStatus','tenantSpecial','expiringSoon','activeSessions','auditSecurityOnly','switchAdminTab','openAdminSection','admin-list-section']) assert.ok(r.data.includes(s), s);
  assert.doesNotMatch(r.data, /رویدادهای امنیتی و دسترسی ناموفق اخیر|آخرین فعالیت‌های سامانه|آخرین ممیزی همین کسب‌وکار/);
  assert.match(r.data, /const setupTab=onboarding\?'':/);
  assert.match(r.data, /id="edit-setup"/);
});
