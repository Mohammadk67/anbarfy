import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/core.js';
import { appJs, pageHtml } from '../src/ui.js';
import { sanitizeAiText, parseAiOutput, AI_MODEL_ID, analyzeTimeSeries, customerInsights } from '../src/ai.js';
import { appCss } from '../src/ui.js';

const migration = ['0001_stage1.sql','0002_stage2_onboarding.sql','0003_stage3_inventory.sql','0004_stage3_corrections.sql','0005_stage4_purchases.sql','0006_stage4_ai.sql','0007_stage4_scoped_locks.sql']
  .map(f => fs.readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8')).join('\n');
const setupHash = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';

function makeApp(ai) {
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
    dataEncryptionKey: Buffer.alloc(32, 7).toString('base64url'), environment: 'test', ai });
  return { app, sqlite };
}
async function call(app, path, { method = 'GET', body, cookie, csrf } = {}) {
  const headers = { origin: 'https://staging.example' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  if (csrf) headers['x-csrf-token'] = csrf;
  const res = await app.fetch(new Request('https://staging.example' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }));
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { res, data, cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
}
const reg = (phone, businessName) => ({ fullName: 'مالک محرمانه', phone, businessName, province: 'کردستان', city: 'دهگلان', address: 'نشانی محرمانه', postalCode: '1234567890', password: 'customer-password' });
async function makeOwner(app, admin, phone, businessName) {
  await call(app, '/api/register', { method: 'POST', body: reg(phone, businessName) });
  let r = await call(app, '/api/admin/registrations?q=' + encodeURIComponent(businessName), { cookie: admin.cookie });
  r = await call(app, `/api/admin/registrations/${r.data.items[0].id}/approve`, { method: 'POST', cookie: admin.cookie, csrf: admin.csrf, body: {} });
  const tenantId = r.data.tenantId;
  r = await call(app, '/api/login', { method: 'POST', body: { phone, password: 'customer-password' } });
  const cookie = r.cookie;
  const me = await call(app, '/api/me', { cookie });
  await call(app, '/api/onboarding', { method: 'PUT', cookie, csrf: me.data.csrfToken, body: { tradeId: 'auto-parts', answers: { fitsVehicle: true, hasSerial: false, wholesaleSales: false } } });
  return { tenantId, cookie, csrf: me.data.csrfToken };
}

test('AI output sanitization strips markup and caps text', () => {
  assert.equal(sanitizeAiText('<b>خلاصه</b><script>alert(1)</script>'), 'خلاصه alert(1)');
  const parsed = parseAiOutput('خلاصه امن\n- پیشنهاد اول\n- <i>پیشنهاد دوم</i>');
  assert.equal(parsed.summary, 'خلاصه امن');
  assert.deepEqual(parsed.recommendations, ['پیشنهاد اول', 'پیشنهاد دوم']);
});


async function setupAdmin(app) {
  const r = await call(app, '/api/admin/setup', { method:'POST', body:{ displayName:'محمد', username:'mohammad', setupCode:'hello', password:'admin-password-long' } });
  return { cookie:r.cookie, csrf:r.data.csrfToken };
}

test('scoped locks: login, me, dashboard, admin and AI reads are not blocked by a held tenant write lock', async () => {
  const { app, sqlite } = makeApp(null);
  const admin = await setupAdmin(app);
  const a = await makeOwner(app, admin, '09120000061', 'کسب‌وکار قفل الف');
  const b = await makeOwner(app, admin, '09120000062', 'کسب‌وکار قفل ب');
  await call(app, '/api/inventory/bootstrap', { cookie:a.cookie });
  await call(app, '/api/inventory/bootstrap', { cookie:b.cookie });
  const now = Date.UTC(2026, 11, 10, 12, 0, 0);
  sqlite.prepare("INSERT OR REPLACE INTO operation_locks(lock_key,owner,expires_at,updated_at) VALUES (?,?,?,?)")
    .run('tenant:' + a.tenantId, 'ghost-holder', now + 60000, now);
  const started = Date.now();
  const results = await Promise.all([
    call(app, '/api/login', { method:'POST', body:{ phone:'09120000061', password:'customer-password' } }),
    call(app, '/api/me', { cookie:a.cookie }),
    call(app, '/api/inventory/dashboard', { cookie:a.cookie }),
    call(app, '/api/admin/overview', { cookie:admin.cookie }),
    call(app, '/api/ai/overview', { cookie:a.cookie }),
    call(app, '/api/inventory/products', { cookie:b.cookie })
  ]);
  assert.ok(Date.now() - started < 4000, 'unrelated paths must not wait on tenant lock');
  for (const r of results) assert.equal(r.res.status, 200, JSON.stringify(r.data));
  // Same-scope write waits while the lease is held, then completes once released.
  const boot = await call(app, '/api/inventory/bootstrap', { cookie:a.cookie });
  const unitId = boot.data.units.find(u => u.name === 'عدد').id;
  const freshMe = await call(app, '/api/me', { cookie:a.cookie });
  a.csrf = freshMe.data.csrfToken;
  let settled = false;
  const pending = call(app, '/api/inventory/products', { method:'POST', cookie:a.cookie, csrf:a.csrf,
    body:{ name:'کالای منتظر قفل', unitId, openingStock:{ quantity:'1' } } }).then(r => { settled = true; return r; });
  await new Promise(r => setTimeout(r, 350));
  assert.equal(settled, false, 'same-tenant write serializes behind held lease');
  sqlite.prepare("DELETE FROM operation_locks WHERE lock_key=?").run('tenant:' + a.tenantId);
  const done = await pending;
  assert.equal(done.res.status, 201, JSON.stringify(done.data));
});

test('stale lease is taken over and concurrent same-tenant writes keep audit chain valid', async () => {
  const { app, sqlite } = makeApp(null);
  const admin = await setupAdmin(app);
  const a = await makeOwner(app, admin, '09120000063', 'کسب‌وکار هم‌زمانی');
  const boot = await call(app, '/api/inventory/bootstrap', { cookie:a.cookie });
  const unitId = boot.data.units.find(u => u.name === 'عدد').id;
  const now = Date.UTC(2026, 11, 10, 12, 0, 0);
  sqlite.prepare("INSERT OR REPLACE INTO operation_locks(lock_key,owner,expires_at,updated_at) VALUES (?,?,?,?)")
    .run('tenant:' + a.tenantId, 'interrupted-holder', now - 1000, now - 20000);
  const results = await Promise.all([1,2,3].map(i =>
    call(app, '/api/inventory/products', { method:'POST', cookie:a.cookie, csrf:a.csrf,
      body:{ name:'کالای هم‌زمان ' + i, unitId, clientRequestId:'conc-req-' + i, openingStock:{ quantity:'2' } } })));
  for (const r of results) assert.equal(r.res.status, 201, JSON.stringify(r.data));
  assert.equal(sqlite.prepare("SELECT COUNT(*) c FROM products WHERE tenant_id=?").get(a.tenantId).c, 3);
  const audit = await call(app, '/api/admin/audit', { cookie:admin.cookie });
  assert.equal(audit.data.chainValid, true);
});

test('time series: rolling average, gated R2, anomaly and sparse honesty', () => {
  const rising = analyzeTimeSeries(Array.from({ length:30 }, (_, i) => Math.floor(i / 3)));
  assert.ok(rising.r2 > 0.8, JSON.stringify(rising));
  assert.ok(rising.slopePerDay > 0);
  assert.equal(rising.direction, 'رو به افزایش');
  const sparse = analyzeTimeSeries([0,0,1,0,0,0,2,...Array(23).fill(0)]);
  assert.equal(sparse.r2, null);
  assert.equal(sparse.fitLabel, 'داده کافی نیست');
  const spiky = analyzeTimeSeries([...Array(29).fill(1), 30]);
  assert.ok(spiky.anomalyCount >= 1);
});

test('AI metrics carry simple charts, 30-day trend and decision insights, not dashboard repetition', async () => {
  const prompts = [];
  const ai = { async run(model, input) { prompts.push(input);
    return { choices:[{ message:{ content:'نتیجه اصلی: قفسه خالی را امروز ببندید\nچرا مهم است: فروش همان بخش متوقف است\nاقدام امروز: رسید خرید ثبت کنید چون قفسه خالی مشتری را برمی‌گرداند\nنکته نامطمئن: داده روند هنوز کم است' } }],
      usage:{ prompt_tokens:90, completion_tokens:50, neurons:3 } }; } };
  const { app } = makeApp(ai);
  const admin = await setupAdmin(app);
  const a = await makeOwner(app, admin, '09120000064', 'کسب‌وکار نمودار');
  const boot = await call(app, '/api/inventory/bootstrap', { cookie:a.cookie });
  const unitId = boot.data.units.find(u => u.name === 'عدد').id;
  await call(app, '/api/inventory/products', { method:'POST', cookie:a.cookie, csrf:a.csrf,
    body:{ name:'کالای نمودار', unitId, lowStockThreshold:'5', openingStock:{ quantity:'0' } } });
  let r = await call(app, '/api/ai/overview', { cookie:a.cookie });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.metrics.charts.inventoryHealth.length, 3);
  assert.equal(r.data.metrics.charts.movementTrend30d.length, 6);
  assert.equal(r.data.metrics.movementTimeSeries.daily.length, 30);
  assert.equal(r.data.metrics.movementTimeSeries.r2, null, 'sparse data must not claim a fit');
  assert.ok(r.data.metrics.insights.headline.length > 10);
  assert.ok(r.data.metrics.insights.actions.length >= 1);
  r = await call(app, '/api/ai/analysis', { method:'POST', cookie:a.cookie, csrf:a.csrf, body:{ refresh:true } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  const promptText = JSON.stringify(prompts[0]);
  assert.match(promptText, /موتور تحلیل/);
  assert.match(promptText, /insights/);
  assert.ok(!promptText.includes('کالای نمودار'));
  assert.ok(!promptText.includes('کسب‌وکار نمودار'));
  const ins = customerInsights(r.data.metrics);
  assert.ok(!ins.headline.includes('یک محصول فعال'));
});

test('AI icon is minimal and bottom nav has distinct active colors', () => {
  assert.match(appJs, /aiSpark/);
  assert.doesNotMatch(appJs, /sparkles/);
  assert.match(appCss, /data-nav="ai"[^}]*--nav:#6d28d9/);
  assert.match(appCss, /data-nav="home"[^}]*--nav:#1d4ed8/);
  assert.match(appCss, /\.app-nav \.tab\.active[^}]*background:var\(--nav-bg\)/);
  assert.match(appJs, /وضعیت قفسه/);
  assert.match(appJs, /روند حرکت در سی روز اخیر/);
  assert.doesNotThrow(() => new Function(appJs));
});
