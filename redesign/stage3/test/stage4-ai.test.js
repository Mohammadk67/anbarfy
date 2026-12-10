import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/core.js';
import { appJs, pageHtml } from '../src/ui.js';
import { sanitizeAiText, parseAiOutput, AI_MODEL_ID } from '../src/ai.js';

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

test('customer and admin AI, privacy, cache, quota, disable and usage controls', async () => {
  const prompts = [];
  const ai = { async run(model, input) {
    prompts.push({ model, input });
    return { choices: [{ message: { content: 'خلاصه تحلیلی بر پایه عددهای قطعی\n- کم‌موجودی را بررسی کنید\n- فاکتور باز را پیگیری کنید' } }],
      usage: { prompt_tokens: 80, completion_tokens: 40, neurons: 2.5 } };
  } };
  const { app, sqlite } = makeApp(ai);
  let r = await call(app, '/api/ai/overview');
  assert.equal(r.res.status, 401);
  r = await call(app, '/api/admin/ai/overview');
  assert.equal(r.res.status, 401);

  r = await call(app, '/api/admin/setup', { method: 'POST', body: { displayName: 'محمد', username: 'mohammad', setupCode: 'hello', password: 'admin-password-long' } });
  const admin = { cookie: r.cookie, csrf: r.data.csrfToken };
  const a = await makeOwner(app, admin, '09120000051', 'کسب‌وکار محرمانه الف');
  const b = await makeOwner(app, admin, '09120000052', 'کسب‌وکار محرمانه ب');

  r = await call(app, '/api/inventory/bootstrap', { cookie: a.cookie });
  const unitId = r.data.units.find(u => u.name === 'عدد').id;
  r = await call(app, '/api/inventory/products', { method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { name: 'کالای محرمانه', unitId, lowStockThreshold: '5', openingStock: { quantity: '0' } } });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));

  r = await call(app, '/api/ai/overview', { cookie: a.cookie });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.settings.enabled, true);
  assert.equal(r.data.metrics.activeProducts, 1);
  assert.equal(r.data.metrics.outOfStock, 1);
  assert.equal(r.data.serviceAvailable, true);

  r = await call(app, '/api/ai/analysis', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { refresh: false } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.analysis.source, 'ai');
  assert.equal(r.data.usage.requestsToday, 1);
  assert.equal(prompts.length, 1);
  assert.equal(prompts[0].model, AI_MODEL_ID);
  const promptText = JSON.stringify(prompts[0].input);
  for (const secret of ['مالک محرمانه', 'کسب‌وکار محرمانه الف', 'کالای محرمانه', '09120000051', 'نشانی محرمانه']) assert.ok(!promptText.includes(secret), secret);

  r = await call(app, '/api/ai/analysis', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { refresh: false } });
  assert.equal(r.data.cached, true);
  assert.equal(prompts.length, 1, 'unchanged data uses cache');

  r = await call(app, '/api/ai/overview', { cookie: b.cookie });
  assert.equal(r.data.metrics.activeProducts, 0, 'tenant isolation');
  assert.equal(r.data.analysis, null);

  r = await call(app, '/api/admin/ai/overview', { cookie: admin.cookie });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.metrics.totalBusinesses, 2);
  r = await call(app, '/api/admin/ai/analysis', { method: 'POST', cookie: admin.cookie, csrf: admin.csrf, body: { refresh: true } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.analysis.source, 'ai');
  assert.ok(!JSON.stringify(prompts.at(-1).input).includes('کسب‌وکار محرمانه'));

  r = await call(app, '/api/admin/ai/usage?filter=all&sort=usage', { cookie: admin.cookie });
  assert.equal(r.data.items.length, 2);
  assert.equal(r.data.items[0].tenantId, a.tenantId);
  assert.equal(r.data.items[0].requestsToday, 1);
  assert.equal(r.data.items[0].successTotal, 1);
  assert.ok(r.data.items[0].usageNeuronsMonth > 0);

  r = await call(app, `/api/admin/tenants/${a.tenantId}/ai-settings`, { method: 'PUT', cookie: admin.cookie, csrf: admin.csrf,
    body: { enabled: false, dailyQuota: 1, monthlyQuota: 2, planCode: 'custom-quota' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  r = await call(app, '/api/ai/overview', { cookie: a.cookie });
  assert.equal(r.data.settings.enabled, false);
  r = await call(app, '/api/ai/analysis', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { refresh: true } });
  assert.equal(r.res.status, 403);
  assert.equal(r.data.error.code, 'ai_disabled');

  r = await call(app, `/api/admin/tenants/${a.tenantId}/ai-settings`, { method: 'PUT', cookie: admin.cookie, csrf: admin.csrf,
    body: { enabled: true, dailyQuota: 1, monthlyQuota: 2, planCode: 'custom-quota' } });
  assert.equal(r.res.status, 200);
  r = await call(app, '/api/ai/analysis', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { refresh: true } });
  assert.equal(r.res.status, 429);
  assert.equal(r.data.error.code, 'ai_quota_exceeded');

  r = await call(app, '/api/admin/ai/usage?filter=high&sort=usage', { cookie: admin.cookie });
  assert.ok(r.data.items.some(x => x.tenantId === a.tenantId && x.highUse));
  r = await call(app, `/api/admin/tenants/${a.tenantId}`, { cookie: admin.cookie });
  assert.equal(r.data.item.ai.settings.dailyQuota, 1);
  assert.equal(r.data.item.ai.usage.requestsToday, 1);
  assert.ok(sqlite.prepare("SELECT COUNT(*) c FROM audit_events WHERE action='ai.settings_update'").get().c >= 2);
  assert.ok(sqlite.prepare("SELECT COUNT(*) c FROM audit_events WHERE action='ai.analysis_generate'").get().c >= 2);
});

test('AI fallback is clearly internal when binding is unavailable and UI is visible', async () => {
  const { app } = makeApp(null);
  let r = await call(app, '/api/admin/setup', { method: 'POST', body: { displayName: 'محمد', username: 'mohammad', setupCode: 'hello', password: 'admin-password-long' } });
  const admin = { cookie: r.cookie, csrf: r.data.csrfToken };
  const a = await makeOwner(app, admin, '09120000053', 'کسب‌وکار جایگزین');
  r = await call(app, '/api/ai/analysis', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: { refresh: true } });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.analysis.source, 'internal');
  assert.equal(r.data.fallback, true);
  assert.match(r.data.message, /تحلیل داخلی قطعی/);
  assert.match(appJs, /تحلیل هوشمند/);
  assert.match(appJs, /مصرف و کنترل هر حساب/);
  assert.match(pageHtml('/admin'), /data-tab="ai"/);
  assert.doesNotThrow(() => new Function(appJs));
});
