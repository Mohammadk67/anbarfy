import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/core.js';
import { vazirmatnArabicWoff2Base64, vazirmatnLatinWoff2Base64 } from '../src/font.js';
const fontAssets = { get: async key => Buffer.from(key.includes('arabic') ? vazirmatnArabicWoff2Base64 : vazirmatnLatinWoff2Base64, 'base64') };
import { resolveOnboarding, publicCatalog } from '../src/onboarding.js';

const migration =
  fs.readFileSync(new URL('../migrations/0001_stage1.sql', import.meta.url), 'utf8') +
  fs.readFileSync(new URL('../migrations/0002_stage2_onboarding.sql', import.meta.url), 'utf8') +
  ['0003_stage3_inventory.sql','0004_stage3_corrections.sql','0005_stage4_purchases.sql','0006_stage4_ai.sql','0007_stage4_scoped_locks.sql'].map(x=>fs.readFileSync(new URL('../migrations/'+x, import.meta.url),'utf8')).join('\n');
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
  const app = createApp({ db, now: () => now, passwordIterations: 1000, adminSetupCodeHash: setupHash, dataEncryptionKey: Buffer.alloc(32, 7).toString('base64url'), environment: 'test', fontAssets });
  return { app, sqlite };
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

async function approvedOwner(app, phone, businessName, admin) {
  await call(app, '/api/register', { method: 'POST', body: reg(phone, businessName) });
  let r = await call(app, '/api/admin/registrations?q=' + encodeURIComponent(businessName), { cookie: admin.cookie });
  const id = r.data.items[0].id;
  r = await call(app, `/api/admin/registrations/${id}/approve`, { method: 'POST', cookie: admin.cookie, csrf: admin.csrf, body: {} });
  assert.equal(r.res.status, 200);
  const tenantId = r.data.tenantId;
  r = await call(app, '/api/login', { method: 'POST', body: { phone, password: 'customer-password' } });
  assert.equal(r.res.status, 200);
  return { tenantId, cookie: r.cookie, csrf: r.data.csrfToken, login: r.data };
}

test('profile mapping is server-side and technical names stay internal', () => {
  const auto = resolveOnboarding({ tradeId: 'auto-parts', answers: { fitsVehicle: true, hasSerial: false, wholesaleSales: true } });
  assert.equal(auto.archetype, 'compatibility');
  assert.equal(auto.features.technicalCode, true);
  assert.equal(auto.features.wholesale, true);
  assert.ok(auto.preview.some(x => x.includes('شماره فنی')));

  const paint = resolveOnboarding({ tradeId: 'paint', answers: { hasVariants: true, soldByMeasure: true, hasExpiry: false } });
  assert.equal(paint.archetype, 'measured');
  assert.equal(paint.features.colorVariants, true);

  const other = resolveOnboarding({ tradeId: 'other', tradeLabel: 'لوازم ورزشی', answers: { fitsVehicle: false, hasExpiry: true, hasVariants: true, soldByMeasure: false } });
  assert.equal(other.archetype, 'batch_expiry');
  assert.equal(other.tradeLabel, 'لوازم ورزشی');

  const catalogText = JSON.stringify(publicCatalog());
  for (const technical of ['standard', 'variant', 'batch_expiry', 'serial', 'measured', 'compatibility', 'archetype']) {
    assert.doesNotMatch(catalogText, new RegExp(technical));
  }
  assert.match(catalogText, /شروع ساده و عمومی/);
  assert.match(catalogText, /کسب‌وکار من در فهرست نیست/);

  assert.throws(() => resolveOnboarding({ tradeId: 'auto-parts', answers: { fitsVehicle: true } }));
  assert.throws(() => resolveOnboarding({ tradeId: 'auto-parts', answers: { fitsVehicle: 'yes', hasSerial: false, wholesaleSales: false } }));
  assert.throws(() => resolveOnboarding({ tradeId: 'nope', answers: {} }));
  assert.throws(() => resolveOnboarding({ tradeId: 'general', archetype: 'serial', answers: { hasVariants: false, hasExpiry: false, wholesaleSales: false } }));
});

test('complete onboarding data flow: answers to config to dashboard data to admin to audit, with edit and isolation', async () => {
  const { app, sqlite } = makeApp();
  let r = await call(app, '/api/admin/setup', { method: 'POST', body: { displayName: 'محمد', username: 'mohammad', setupCode: 'hello', password: 'admin-password-long' } });
  assert.equal(r.res.status, 201);
  const admin = { cookie: r.cookie, csrf: r.data.csrfToken };

  const owner = await approvedOwner(app, '09120000011', 'قطعه‌فروشی جریان داده', admin);
  assert.equal(owner.login.onboardingCompleted, false);
  assert.equal(owner.login.onboarding, null);

  r = await call(app, '/api/me', { cookie: owner.cookie });
  assert.equal(r.data.onboardingCompleted, false);
  const ownerCsrf = r.data.csrfToken;

  r = await call(app, '/api/onboarding/catalog', { cookie: owner.cookie });
  assert.equal(r.res.status, 200);
  assert.ok(r.data.catalog.trades.length >= 12);
  assert.doesNotMatch(JSON.stringify(r.data), /archetype|batch_expiry|compatibility/);

  // Validation and CSRF and client-trusted profile rejection.
  r = await call(app, '/api/onboarding', { method: 'PUT', cookie: owner.cookie, body: { tradeId: 'auto-parts', answers: { fitsVehicle: true, hasSerial: false, wholesaleSales: false } } });
  assert.equal(r.res.status, 403);
  r = await call(app, '/api/onboarding/preview', { method: 'POST', cookie: owner.cookie, csrf: ownerCsrf, body: { tradeId: 'auto-parts', archetype: 'standard', answers: { fitsVehicle: true, hasSerial: false, wholesaleSales: false } } });
  assert.equal(r.res.status, 400);
  r = await call(app, '/api/onboarding/preview', { method: 'POST', cookie: owner.cookie, csrf: ownerCsrf, body: { tradeId: 'auto-parts', answers: { fitsVehicle: true, hasSerial: false } } });
  assert.equal(r.res.status, 400);

  // Preview is computed by the server and does not persist anything.
  r = await call(app, '/api/onboarding/preview', { method: 'POST', cookie: owner.cookie, csrf: ownerCsrf, body: { tradeId: 'auto-parts', answers: { fitsVehicle: true, hasSerial: false, wholesaleSales: true } } });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.onboarding.tradeLabel, 'قطعه‌فروشی خودرو');
  assert.ok(r.data.onboarding.preview.some(x => x.includes('خودرو')));
  assert.equal(sqlite.prepare('SELECT COUNT(*) c FROM tenant_onboarding').get().c, 0);

  // Save: single stored row is the source for customer, admin and audit.
  r = await call(app, '/api/onboarding', { method: 'PUT', cookie: owner.cookie, csrf: ownerCsrf, body: { tradeId: 'auto-parts', answers: { fitsVehicle: true, hasSerial: false, wholesaleSales: true } } });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.onboardingCompleted, true);
  assert.equal(r.data.onboarding.version, 1);
  assert.doesNotMatch(JSON.stringify(r.data), /archetype|compatibility/);
  const stored = sqlite.prepare('SELECT * FROM tenant_onboarding WHERE tenant_id=?').get(owner.tenantId);
  assert.equal(stored.archetype, 'compatibility');
  assert.equal(JSON.parse(stored.features_json).wholesale, true);

  r = await call(app, '/api/me', { cookie: owner.cookie });
  assert.equal(r.data.onboardingCompleted, true);
  assert.equal(r.data.onboarding.tradeLabel, 'قطعه‌فروشی خودرو');
  assert.deepEqual(r.data.onboarding.preview, JSON.parse(JSON.stringify(r.data.onboarding.preview)));

  // Super-admin visibility comes from the same stored row.
  r = await call(app, '/api/admin/tenants?q=' + encodeURIComponent('جریان داده'), { cookie: admin.cookie });
  assert.equal(r.data.items[0].onboardingStatus, 'complete');
  assert.equal(r.data.items[0].tradeLabel, 'قطعه‌فروشی خودرو');
  assert.equal(r.data.items[0].archetype, undefined);
  assert.ok(r.data.items[0].onboardingCompletedAt);

  // Edit later without deleting data; version and audit before/after move.
  const me2 = await call(app, '/api/me', { cookie: owner.cookie });
  r = await call(app, '/api/onboarding', { method: 'PUT', cookie: owner.cookie, csrf: me2.data.csrfToken, body: { tradeId: 'auto-parts', answers: { fitsVehicle: true, hasSerial: true, wholesaleSales: false } } });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.onboarding.version, 2);
  assert.ok(r.data.onboarding.preview.some(x => x.includes('سریال')));
  assert.equal(sqlite.prepare('SELECT COUNT(*) c FROM tenant_onboarding WHERE tenant_id=?').get(owner.tenantId).c, 1);
  const audits = sqlite.prepare("SELECT action,before_json,after_json FROM audit_events WHERE action LIKE 'onboarding.%' ORDER BY seq").all();
  assert.deepEqual(audits.map(a => a.action), ['onboarding.complete', 'onboarding.update']);
  assert.equal(JSON.parse(audits[1].before_json).answers.wholesaleSales, true);
  assert.equal(JSON.parse(audits[1].after_json).answers.hasSerial, true);

  // Second tenant is isolated and starts incomplete.
  const owner2 = await approvedOwner(app, '09120000012', 'رنگ‌فروشی دوم', admin);
  r = await call(app, '/api/onboarding', { cookie: owner2.cookie });
  assert.equal(r.data.onboardingCompleted, false);
  assert.equal(r.data.onboarding, null);
  r = await call(app, `/api/businesses/${owner.tenantId}`, { cookie: owner2.cookie });
  assert.equal(r.res.status, 404);
  const me3 = await call(app, '/api/me', { cookie: owner2.cookie });
  r = await call(app, '/api/onboarding', { method: 'PUT', cookie: owner2.cookie, csrf: me3.data.csrfToken, body: { tradeId: 'paint', answers: { hasVariants: true, soldByMeasure: true, hasExpiry: false } } });
  assert.equal(r.res.status, 200);
  assert.equal(sqlite.prepare('SELECT archetype FROM tenant_onboarding WHERE tenant_id=?').get(owner2.tenantId).archetype, 'measured');
  assert.equal(sqlite.prepare('SELECT archetype FROM tenant_onboarding WHERE tenant_id=?').get(owner.tenantId).archetype, 'compatibility');

  // Unauthenticated and admin-session access to customer onboarding is refused.
  r = await call(app, '/api/onboarding');
  assert.equal(r.res.status, 401);
  r = await call(app, '/api/onboarding', { cookie: admin.cookie });
  assert.equal(r.res.status, 401);

  // Audit chain still validates after onboarding events.
  r = await call(app, '/api/admin/audit', { cookie: admin.cookie });
  assert.equal(r.data.chainValid, true);
});

test('subaccount cannot mutate onboarding and font assets are real woff2', async () => {
  const { app, sqlite } = makeApp();
  let r = await call(app, '/api/admin/setup', { method: 'POST', body: { displayName: 'محمد', username: 'mohammad', setupCode: 'hello', password: 'admin-password-long' } });
  const admin = { cookie: r.cookie, csrf: r.data.csrfToken };
  const owner = await approvedOwner(app, '09120000013', 'فروشگاه زیرحساب', admin);

  // Insert a subaccount session directly to prove owner-only enforcement.
  const now = Date.UTC(2026, 11, 10, 12, 0, 0);
  sqlite.prepare("INSERT INTO users(tenant_id,id,display_name,user_kind,role_template,status,created_at,updated_at) VALUES (?,?,?,'subaccount','manager','active',?,?)")
    .run(owner.tenantId, 'sub-1', 'زیرحساب', now, now);
  const { createHash } = await import('node:crypto');
  const sha = v => createHash('sha256').update(v).digest('hex');
  sqlite.prepare('INSERT INTO sessions(id,tenant_id,user_id,token_hash,csrf_hash,created_at,last_seen_at,expires_at) VALUES (?,?,?,?,?,?,?,?)')
    .run('sess-sub', owner.tenantId, 'sub-1', sha('sub-token'), sha('sub-csrf'), now, now, now + 86400000);
  r = await call(app, '/api/onboarding', { method: 'PUT', cookie: 'anbar_session=sub-token', csrf: 'sub-csrf', body: { tradeId: 'general', answers: { hasVariants: false, hasExpiry: false, wholesaleSales: false } } });
  assert.equal(r.res.status, 403);
  assert.equal(sqlite.prepare('SELECT COUNT(*) c FROM tenant_onboarding').get().c, 0);

  for (const path of ['/assets/vazirmatn-arabic.woff2?v=20261215-phase2-invoice-df20', '/assets/vazirmatn-latin.woff2?v=20261215-phase2-invoice-df20']) {
    r = await call(app, path);
    assert.equal(r.res.status, 200);
    assert.equal(r.res.headers.get('content-type'), 'font/woff2');
    assert.match(r.res.headers.get('cache-control'), /immutable/);
    assert.equal(r.buf.subarray(0, 4).toString('ascii'), 'wOF2');
    assert.ok(r.buf.length > 20000);
  }
  r = await call(app, '/assets/app.css?v=20261215-phase2-invoice-df20');
  assert.equal(r.res.headers.get('cache-control'), 'no-store');
  assert.match(r.data, /@font-face\{font-family:'Vazirmatn'/);
  assert.match(r.data, /url\(\/assets\/vazirmatn-arabic\.woff2\?v=20261215-phase2-invoice-df20\) format\('woff2-variations'\),url\(\/assets\/vazirmatn-arabic\.woff2\?v=20261215-phase2-invoice-df20\) format\('woff2'\)/);
  assert.match(r.data, /font-family:'Vazirmatn'/);
  r = await call(app, '/assets/app.js?v=20261215-phase2-invoice-df20');
  assert.equal(r.res.headers.get('cache-control'), 'no-store');
  assert.match(r.data, /admin-overview/);
  assert.match(r.data, /نمای کلی عملیات/);
  assert.match(r.data, /onboardingStatus/);
  assert.match(r.data, /tradeLabel/);
  assert.match(r.data, /جزئیات کامل/);
  r = await call(app, '/admin');
  assert.equal(r.res.headers.get('cache-control'), 'no-store');
  assert.match(r.data, /\/assets\/app\.css\?v=20261215-phase2-invoice-df20/);
  assert.match(r.data, /\/assets\/app\.js\?v=20261215-phase2-invoice-df20/);
  assert.match(r.data, /id="admin-overview"/);
  assert.doesNotMatch(r.data, /محیط آزمایشی مرحله ۵/);
  r = await call(app, '/app');
  assert.match(r.data, /dir="rtl"/);
  assert.match(r.data, /vazirmatn-arabic\.woff2\?v=20261215-phase2-invoice-df20/);
  assert.doesNotMatch(r.data, /محیط آزمایشی مرحله ۵/);
  r = await call(app, '/healthz');
  assert.equal(r.data.stage, 5);
});
