import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/core.js';
import { vazirmatnArabicWoff2Base64, vazirmatnLatinWoff2Base64 } from '../src/font.js';

const fontAssets = {
  get: async key => Buffer.from(key.includes('arabic') ? vazirmatnArabicWoff2Base64 : vazirmatnLatinWoff2Base64, 'base64')
};
const migration = [
  '0001_stage1.sql', '0002_stage2_onboarding.sql', '0003_stage3_inventory.sql',
  '0004_stage3_corrections.sql', '0005_stage4_purchases.sql', '0006_stage4_ai.sql',
  '0007_stage4_scoped_locks.sql', '0008_stage5_sales.sql', '0009_stage5_cheque_request_id.sql',
  '0010_stage6_audit_immutability.sql', '0011_phase1_customer_messengers.sql', '0012_phase2_invoice_payment_method.sql', '0013_phase3_messenger_bots.sql'
].map(f => fs.readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8')).join('\n');

const setupHash = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'; // sha256('hello')

function makeApp() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(migration);
  let now = Date.UTC(2026, 11, 12, 1, 41, 0);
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
  const app = createApp({
    db,
    now: () => (now += 1000),
    passwordIterations: 1000,
    adminSetupCodeHash: setupHash,
    dataEncryptionKey: Buffer.alloc(32, 7).toString('base64url'),
    environment: 'test',
    fontAssets
  });
  return { app, sqlite };
}

async function call(app, path, { method = 'GET', body, cookie, csrf } = {}) {
  const headers = { origin: 'https://staging.example' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  if (csrf) headers['x-csrf-token'] = csrf;
  const res = await app.fetch(new Request('https://staging.example' + path, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body)
  }));
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { res, data, cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
}

async function makeAdmin(app) {
  const r = await call(app, '/api/admin/setup', {
    method: 'POST',
    body: { displayName: 'مدیر کل', username: 'stage6admin', setupCode: 'hello', password: 'admin-password-long' }
  });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  return { cookie: r.cookie, csrf: r.data.csrfToken };
}

async function makeOwner(app, admin, phone, businessName, tradeId, answers) {
  const reg = await call(app, '/api/register', {
    method: 'POST',
    body: { fullName: 'مالک نمونه', phone, businessName, province: 'کردستان', city: 'دهگلان', address: 'خیابان اصلی، پلاک یک', postalCode: '1234567890', password: 'customer-password' }
  });
  assert.equal(reg.res.status, 201, JSON.stringify(reg.data));
  const list = await call(app, '/api/admin/registrations?q=' + encodeURIComponent(businessName), { cookie: admin.cookie });
  const appr = await call(app, `/api/admin/registrations/${list.data.items[0].id}/approve`, {
    method: 'POST', cookie: admin.cookie, csrf: admin.csrf, body: {}
  });
  assert.equal(appr.res.status, 200, JSON.stringify(appr.data));
  const login = await call(app, '/api/login', { method: 'POST', body: { phone, password: 'customer-password' } });
  assert.equal(login.res.status, 200, JSON.stringify(login.data));
  const me = await call(app, '/api/me', { cookie: login.cookie });
  const ob = await call(app, '/api/onboarding', {
    method: 'PUT', cookie: login.cookie, csrf: me.data.csrfToken, body: { tradeId, answers }
  });
  assert.equal(ob.res.status, 200, JSON.stringify(ob.data));
  return { tenantId: appr.data.tenantId, cookie: login.cookie, csrf: me.data.csrfToken };
}

test('Stage 6 Security: audit_events triggers block UPDATE and DELETE at DB level', async () => {
  const { app, sqlite } = makeApp();
  await makeAdmin(app);

  const row = sqlite.prepare('SELECT seq FROM audit_events ORDER BY seq DESC LIMIT 1').get();
  assert.ok(row?.seq >= 1, 'Expected audit event to exist');

  assert.throws(() => {
    sqlite.prepare("UPDATE audit_events SET action = 'TAMPERED' WHERE seq = ?").run(row.seq);
  }, /SECURITY VIOLATION: audit_events is append-only/);

  assert.throws(() => {
    sqlite.prepare('DELETE FROM audit_events WHERE seq = ?').run(row.seq);
  }, /SECURITY VIOLATION: audit_events is append-only/);
});

test('Stage 6 Security: RBAC blocks unauthenticated admin audit & UI enforces Asia/Tehran timezone', async () => {
  const { app } = makeApp();
  const unauth = await call(app, '/api/admin/audit');
  assert.equal(unauth.res.status, 401);

  const adminHtml = await call(app, '/admin');
  assert.equal(adminHtml.res.status, 200);
  const appHtml = await call(app, '/app');
  assert.equal(appHtml.res.status, 200);

  const jsRes = await call(app, '/assets/app.js');
  assert.match(jsRes.data, /timeZone:'Asia\/Tehran'/);
  assert.match(jsRes.data, /refresh-audit/);
});

test('Stage 6 Security: cross-tenant isolation, RBAC & audit visibility in /api/admin/audit', async () => {
  const { app } = makeApp();
  const admin = await makeAdmin(app);
  const a = await makeOwner(app, admin, '09181111111', 'کسب‌وکار الف', 'auto-parts', { fitsVehicle: true, hasSerial: false, wholesaleSales: false });
  const b = await makeOwner(app, admin, '09182222222', 'کسب‌وکار ب', 'paint', { hasVariants: true, soldByMeasure: true, hasExpiry: false });

  // RBAC: customer cannot read platform admin audit
  const forbidden = await call(app, '/api/admin/audit', { cookie: a.cookie });
  assert.equal(forbidden.res.status, 401);

  // Tenant A creates a product
  const bootA = await call(app, '/api/inventory/bootstrap', { cookie: a.cookie });
  const unitId = bootA.data.units[0].id;
  const warehouseId = bootA.data.warehouses[0].id;
  const prod = await call(app, '/api/inventory/products', {
    method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: {
      name: 'کالای محرمانه الف', unitId, purchasePriceToman: 100000, salePriceToman: 150000,
      lowStockThreshold: '20', openingStock: { warehouseId, quantity: '5' }, clientRequestId: 'stage6-sec-prod-1'
    }
  });
  assert.equal(prod.res.status, 201, JSON.stringify(prod.data));

  // Cross-tenant isolation: Tenant B must NOT see Tenant A's product
  const listB = await call(app, '/api/inventory/products', { cookie: b.cookie });
  assert.equal(listB.res.status, 200);
  assert.equal(listB.data.items.some(p => p.name === 'کالای محرمانه الف'), false);

  // Admin audit shows product creation when securityOnly is off, and chain stays valid
  const auditAll = await call(app, '/api/admin/audit', { cookie: admin.cookie });
  assert.equal(auditAll.res.status, 200);
  assert.equal(auditAll.data.chainValid, true);
  assert.ok(auditAll.data.items.some(i => i.action === 'inventory.product_create'));
});