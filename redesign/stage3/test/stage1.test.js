import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/core.js';
import { vazirmatnArabicWoff2Base64, vazirmatnLatinWoff2Base64 } from '../src/font.js';
const fontAssets = { get: async key => Buffer.from(key.includes('arabic') ? vazirmatnArabicWoff2Base64 : vazirmatnLatinWoff2Base64, 'base64') };

const migration = fs.readFileSync(new URL('../migrations/0001_stage1.sql', import.meta.url), 'utf8') + fs.readFileSync(new URL('../migrations/0002_stage2_onboarding.sql', import.meta.url), 'utf8') +
  ['0003_stage3_inventory.sql','0004_stage3_corrections.sql','0005_stage4_purchases.sql','0006_stage4_ai.sql','0007_stage4_scoped_locks.sql'].map(x=>fs.readFileSync(new URL('../migrations/'+x, import.meta.url),'utf8')).join('\n');
const setupHash = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'; // sha256("hello")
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
      try { const out=[]; for (const s of statements) out.push(sqlite.prepare(s.sql).run(...(s.params||[]))); sqlite.exec('COMMIT'); return out; }
      catch (e) { sqlite.exec('ROLLBACK'); throw e; }
    }
  };
  const key = Buffer.alloc(32, 7).toString('base64url');
  const app = createApp({ db, now: () => now, passwordIterations: 1000, adminSetupCodeHash: setupHash, dataEncryptionKey: key, environment: 'test', fontAssets });
  return { app, sqlite, advance: ms => { now += ms; }, now: () => now };
}
async function call(app, path, { method='GET', body, cookie, csrf } = {}) {
  const headers = { origin: 'https://staging.example' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  if (csrf) headers['x-csrf-token'] = csrf;
  const res = await app.fetch(new Request('https://staging.example' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }));
  const text = await res.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
  return { res, data, cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
}
const reg = (phone, businessName='قطعه‌فروشی نمونه') => ({ fullName:'کاربر نمونه', phone, businessName, province:'کردستان', city:'دهگلان', address:'خیابان اصلی، پلاک یک', postalCode:'1234567890', password:'customer-password' });

test('stage 1 registration approval login trial suspension expiry isolation audit', async () => {
  const { app, sqlite, advance } = makeApp();
  let r = await call(app, '/api/admin/registrations');
  assert.equal(r.res.status, 401);
  r = await call(app, '/api/register', { method:'POST', body: reg('09120000001') });
  assert.equal(r.res.status, 201); assert.equal(r.data.status, 'pending');
  const raw = sqlite.prepare('SELECT address,postal_code,password_hash FROM registration_requests').get();
  assert.match(raw.address, /^enc:v1:/); assert.doesNotMatch(raw.password_hash, /customer-password/);
  r = await call(app, '/api/login', { method:'POST', body:{ phone:'09120000001', password:'customer-password' } });
  assert.equal(r.res.status, 401);

  r = await call(app, '/api/admin/setup', { method:'POST', body:{ displayName:'محمد', username:'mohammad', setupCode:'hello', password:'admin-password-long' } });
  assert.equal(r.res.status, 201);
  const adminCookie = r.cookie; let adminCsrf = r.data.csrfToken;
  r = await call(app, '/api/admin/me', { cookie:adminCookie }); assert.equal(r.res.status, 200); assert.ok(r.data.csrfToken); adminCsrf = r.data.csrfToken;
  r = await call(app, '/api/admin/registrations?q=قطعه', { cookie:adminCookie });
  assert.equal(r.res.status, 200); assert.equal(r.data.items[0].address, 'خیابان اصلی، پلاک یک');
  const regId = r.data.items[0].id;
  r = await call(app, `/api/admin/registrations/${regId}/approve`, { method:'POST', cookie:adminCookie, csrf:adminCsrf, body:{} });
  assert.equal(r.res.status, 200); const tenantId = r.data.tenantId;
  assert.equal(r.data.accessUntil - Date.UTC(2026,11,10,12,0,0), 15*86400000);

  r = await call(app, '/api/login', { method:'POST', body:{ phone:'+989120000001', password:'customer-password' } });
  assert.equal(r.res.status, 200); const customerCookie = r.cookie; const customerCsrf = r.data.csrfToken;
  r = await call(app, '/api/me', { cookie:customerCookie }); assert.equal(r.data.account.accessState, 'trial'); assert.ok(r.data.csrfToken);
  r = await call(app, '/api/businesses/other-tenant', { cookie:customerCookie }); assert.equal(r.res.status, 404);
  r = await call(app, `/api/businesses/${tenantId}`, { cookie:customerCookie }); assert.equal(r.res.status, 200);

  // second tenant cannot be read by first owner
  await call(app, '/api/register', { method:'POST', body: reg('09120000002','مبلمان نمونه') });
  r = await call(app, '/api/admin/registrations?q=مبلمان', { cookie:adminCookie });
  const reg2 = r.data.items[0].id;
  r = await call(app, `/api/admin/registrations/${reg2}/approve`, { method:'POST', cookie:adminCookie, csrf:adminCsrf, body:{} });
  const tenant2 = r.data.tenantId;
  r = await call(app, `/api/businesses/${tenant2}`, { cookie:customerCookie }); assert.equal(r.res.status, 404);

  r = await call(app, `/api/admin/tenants/${tenantId}/suspend`, { method:'POST', cookie:adminCookie, csrf:adminCsrf, body:{ reason:'بررسی' } });
  assert.equal(r.res.status, 200);
  r = await call(app, '/api/me', { cookie:customerCookie }); assert.equal(r.res.status, 401); // session revoked
  r = await call(app, '/api/login', { method:'POST', body:{ phone:'09120000001', password:'customer-password' } }); assert.equal(r.res.status, 403);
  r = await call(app, `/api/admin/tenants/${tenantId}/activate`, { method:'POST', cookie:adminCookie, csrf:adminCsrf, body:{} }); assert.equal(r.res.status, 200);
  r = await call(app, '/api/login', { method:'POST', body:{ phone:'09120000001', password:'customer-password' } }); assert.equal(r.res.status, 200);
  advance(14*86400000);
  r = await call(app, '/api/login', { method:'POST', body:{ phone:'09120000001', password:'customer-password' } }); assert.equal(r.res.status, 200);
  const cookie2 = r.cookie;
  advance(2*86400000);
  r = await call(app, '/api/me', { cookie:cookie2 }); assert.equal(r.res.status, 403);
  r = await call(app, '/api/login', { method:'POST', body:{ phone:'09120000001', password:'customer-password' } }); assert.equal(r.res.status, 403);
  r = await call(app, '/api/admin/login', { method:'POST', body:{ username:'mohammad', password:'admin-password-long' } }); assert.equal(r.res.status, 200); const adminCookie2 = r.cookie; adminCsrf = r.data.csrfToken;
  r = await call(app, `/api/admin/tenants/${tenantId}/extend`, { method:'POST', cookie:adminCookie2, csrf:adminCsrf, body:{ days:30 } }); assert.equal(r.res.status, 200);
  r = await call(app, '/api/login', { method:'POST', body:{ phone:'09120000001', password:'customer-password' } }); assert.equal(r.res.status, 200);
  assert.equal(r.data.account.accessState, 'active');

  r = await call(app, '/api/admin/audit', { cookie:adminCookie2 });
  assert.equal(r.res.status, 200); assert.equal(r.data.chainValid, true); assert.ok(r.data.items.length > 10);
  const auditText = JSON.stringify(sqlite.prepare('SELECT * FROM audit_events').all());
  assert.doesNotMatch(auditText, /customer-password|admin-password-long/);
});

test('reject, csrf, origin and duplicate protections', async () => {
  const { app } = makeApp();
  let r = await call(app, '/api/register', { method:'POST', body: reg('09120000003') }); assert.equal(r.res.status, 201);
  r = await call(app, '/api/register', { method:'POST', body: reg('09120000003') }); assert.equal(r.res.status, 409);
  r = await call(app, '/api/admin/setup', { method:'POST', body:{ displayName:'محمد', username:'admin', setupCode:'wrong', password:'admin-password-long' } }); assert.equal(r.res.status, 403);
  r = await call(app, '/api/admin/setup', { method:'POST', body:{ displayName:'محمد', username:'admin', setupCode:'hello', password:'admin-password-long' } }); assert.equal(r.res.status, 201);
  const cookie = r.cookie;
  r = await call(app, '/api/admin/registrations', { cookie }); const id = r.data.items[0].id;
  r = await call(app, `/api/admin/registrations/${id}/reject`, { method:'POST', cookie, body:{ reason:'ناقص' } }); assert.equal(r.res.status, 403);
  const me = await call(app, '/api/admin/me', { cookie });
  // csrf token is only returned on setup/login; use a fresh login
  const login = await call(app, '/api/admin/login', { method:'POST', body:{ username:'admin', password:'admin-password-long' } });
  r = await call(app, `/api/admin/registrations/${id}/reject`, { method:'POST', cookie:login.cookie, csrf:login.data.csrfToken, body:{ reason:'ناقص' } }); assert.equal(r.res.status, 200);
  r = await call(app, '/api/login', { method:'POST', body:{ phone:'09120000003', password:'customer-password' } }); assert.equal(r.res.status, 401);
});
