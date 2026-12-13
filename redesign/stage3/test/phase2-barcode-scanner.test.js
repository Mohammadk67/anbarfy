import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/core.js';
import { appJs, appCss } from '../src/ui.js';
import { vazirmatnArabicWoff2Base64, vazirmatnLatinWoff2Base64 } from '../src/font.js';

const fontAssets = {
  get: async key => Buffer.from(key.includes('arabic') ? vazirmatnArabicWoff2Base64 : vazirmatnLatinWoff2Base64, 'base64')
};

const migDirUrl = new URL('../migrations/', import.meta.url);
const migration = fs.readdirSync(migDirUrl)
  .filter(f => f.endsWith('.sql'))
  .sort()
  .map(f => fs.readFileSync(new URL(f, migDirUrl), 'utf8'))
  .join('\n');

const setupHash = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';

function makeApp() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(migration);
  const now = Date.UTC(2026, 11, 14, 9, 0, 0);
  const db = {
    async all(sql, params = []) { return sqlite.prepare(sql).all(...params); },
    async first(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
    async run(sql, params = []) { const r = sqlite.prepare(sql).run(...params); return { changes: Number(r.changes) }; },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const out = [];
        for (const s of statements) out.push(sqlite.prepare(s.sql).run(...(s.params || [])));
        sqlite.exec('COMMIT');
        return out;
      } catch (e) {
        sqlite.exec('ROLLBACK');
        throw e;
      }
    }
  };
  return createApp({
    db,
    now: () => now,
    passwordIterations: 1000,
    adminSetupCodeHash: setupHash,
    dataEncryptionKey: Buffer.alloc(32, 5).toString('base64url'),
    environment: 'test',
    fontAssets
  });
}

async function call(app, path, { method = 'GET', body, cookie, csrf } = {}) {
  const headers = { origin: 'https://staging.example' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  if (csrf) headers['x-csrf-token'] = csrf;
  const res = await app.fetch(new Request('https://staging.example' + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  }));
  const buf = Buffer.from(await res.arrayBuffer());
  let data;
  try { data = JSON.parse(buf.toString('utf8')); } catch { data = buf.toString('utf8'); }
  return { res, data, cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
}

test('phase2 barcode scanner: sales and purchase invoice forms expose camera & quick-scan controls without polluting FormData', () => {
  assert.doesNotThrow(() => new Function(appJs));
  assert.match(appCss, /\.scan-quick-bar\{/);
  assert.match(appCss, /\.scan-card\{/);

  assert.match(appJs, /async function openBarcodeScanner\(opts\)/);
  assert.match(appJs, /function findProductByScan\(products,rawCode\)/);
  assert.match(appJs, /id="sale-barcode-camera"/);
  assert.match(appJs, /id="pur-barcode-camera"/);
  assert.match(appJs, /addScannedSaleProduct/);
  assert.match(appJs, /addScannedPurchaseProduct/);

  // Ensure quick-scan inputs do NOT carry a name="..." attribute so FormData stays compliant with API requireObject
  const saleInp = appJs.match(/<input[^>]*id="sale-barcode-input"[^>]*>/);
  const purInp = appJs.match(/<input[^>]*id="pur-barcode-input"[^>]*>/);
  assert.ok(saleInp, 'sale-barcode-input must exist');
  assert.ok(purInp, 'pur-barcode-input must exist');
  assert.doesNotMatch(saleInp[0], /\bname=/, 'sale-barcode-input must not have a name attribute');
  assert.doesNotMatch(purInp[0], /\bname=/, 'pur-barcode-input must not have a name attribute');
});

test('phase2 barcode scanner: Permissions-Policy allows camera=(self) and bootstraps return product barcode and code', async () => {
  const app = makeApp();
  const loginRes = await call(app, '/login');
  assert.equal(loginRes.res.status, 200);
  assert.match(loginRes.res.headers.get('permissions-policy') || '', /camera=\(self\)/);

  let r = await call(app, '/api/admin/setup', {
    method: 'POST',
    body: { displayName: 'مدیر', username: 'admin_bc', setupCode: 'hello', password: 'admin-password-long' }
  });
  const admin = { cookie: r.cookie, csrf: r.data.csrfToken };

  const phone = '09120000288';
  const businessName = 'فروشگاه تست بارکد';
  await call(app, '/api/register', {
    method: 'POST',
    body: {
      fullName: 'مالک بارکد', phone, businessName,
      province: 'کردستان', city: 'سنندج', address: 'میدان آزادی', postalCode: '6611111112',
      password: 'owner-password-123'
    }
  });
  r = await call(app, '/api/admin/registrations?q=' + encodeURIComponent(businessName), { cookie: admin.cookie });
  await call(app, `/api/admin/registrations/${r.data.items[0].id}/approve`, {
    method: 'POST', cookie: admin.cookie, csrf: admin.csrf, body: {}
  });
  r = await call(app, '/api/login', { method: 'POST', body: { phone, password: 'owner-password-123' } });
  const cookie = r.cookie;
  const me = await call(app, '/api/me', { cookie });
  const csrf = me.data.csrfToken;
  await call(app, '/api/onboarding', {
    method: 'PUT', cookie, csrf,
    body: { tradeId: 'auto-parts', answers: { fitsVehicle: true, hasSerial: false, wholesaleSales: false } }
  });

  const inv = await call(app, '/api/inventory/bootstrap', { cookie });
  const warehouseId = inv.data.warehouses[0].id;
  const unitId = inv.data.units.find(u => u.name === 'عدد').id;

  r = await call(app, '/api/inventory/products', {
    method: 'POST', cookie, csrf,
    body: {
      name: 'فیلتر روغن بارکددار', code: 'FLT-101', barcode: '6260123456789',
      unitId, purchasePriceToman: 90000, salePriceToman: 140000,
      openingStock: { warehouseId, quantity: '15' }, clientRequestId: 'bc-prod-1'
    }
  });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));

  const salesBoot = await call(app, '/api/sales/bootstrap', { cookie });
  assert.equal(salesBoot.res.status, 200);
  const sp = salesBoot.data.products.find(p => p.barcode === '6260123456789');
  assert.ok(sp, 'sales bootstrap must include product barcode');
  assert.equal(sp.code, 'FLT-101');
  assert.equal(sp.salePriceToman, 140000);

  const purBoot = await call(app, '/api/purchases/bootstrap', { cookie });
  assert.equal(purBoot.res.status, 200);
  const pp = purBoot.data.products.find(p => p.barcode === '6260123456789');
  assert.ok(pp, 'purchases bootstrap must include product barcode');
  assert.equal(pp.code, 'FLT-101');
  assert.equal(pp.purchasePriceToman, 90000);
});
