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

function makeApp(fetchFn) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(migration);
  const now = Date.UTC(2026, 11, 14, 10, 0, 0);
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
  const app = createApp({
    db,
    now: () => now,
    passwordIterations: 1000,
    adminSetupCodeHash: setupHash,
    dataEncryptionKey: Buffer.alloc(32, 11).toString('base64url'),
    environment: 'test',
    fontAssets,
    fetchFn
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
  const buf = Buffer.from(await res.arrayBuffer());
  let data; try { data = JSON.parse(buf.toString('utf8')); } catch { data = buf.toString('utf8'); }
  return { res, data, cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
}

async function setupTwoOwners(fetchFn) {
  const env = makeApp(fetchFn);
  const { app } = env;
  let r = await call(app, '/api/admin/setup', {
    method: 'POST', body: { displayName: 'مدیر', username: 'admin_p3', setupCode: 'hello', password: 'admin-password-long' }
  });
  const admin = { cookie: r.cookie, csrf: r.data.csrfToken };

  async function mk(phone, businessName) {
    await call(app, '/api/register', {
      method: 'POST', body: {
        fullName: 'مالک', phone, businessName, province: 'کردستان', city: 'سنندج',
        address: 'خیابان امام', postalCode: '6611111119', password: 'owner-password-123'
      }
    });
    let q = await call(app, '/api/admin/registrations?q=' + encodeURIComponent(businessName), { cookie: admin.cookie });
    q = await call(app, `/api/admin/registrations/${q.data.items[0].id}/approve`, { method: 'POST', cookie: admin.cookie, csrf: admin.csrf, body: {} });
    const tenantId = q.data.tenantId;
    q = await call(app, '/api/login', { method: 'POST', body: { phone, password: 'owner-password-123' } });
    const cookie = q.cookie;
    const me = await call(app, '/api/me', { cookie });
    const csrf = me.data.csrfToken;
    await call(app, '/api/onboarding', { method: 'PUT', cookie, csrf, body: { tradeId: 'auto-parts', answers: { fitsVehicle: true, hasSerial: false, wholesaleSales: false } } });
    return { tenantId, cookie, csrf };
  }

  const a = await mk('09120000311', 'فروشگاه پیام‌رسان الف');
  const b = await mk('09120000312', 'فروشگاه پیام‌رسان ب');
  return { ...env, a, b };
}

test('phase3 messengers: encrypted bot storage, SSRF protection, live getMe/test, live delivery & tenant isolation', async () => {
  const calls = [];
  let failNextSend = false;
  const mockFetch = async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url: String(url), method: init.method || 'GET', body });
    if (String(url).includes('api.telegram.org') && String(url).endsWith('/getMe')) {
      return new Response(JSON.stringify({ ok: true, result: { id: 9001, username: 'anbarfy_shop_bot', first_name: 'انبارفی' } }), { status: 200 });
    }
    if (String(url).includes('api.telegram.org') && String(url).endsWith('/sendMessage')) {
      if (failNextSend) {
        failNextSend = false;
        return new Response(JSON.stringify({ ok: false, description: 'Bad Request: chat not found' }), { status: 400 });
      }
      return new Response(JSON.stringify({ ok: true, result: { message_id: 555 } }), { status: 200 });
    }
    if (String(url).includes('botapi.rubika.ir') && String(url).endsWith('/getMe')) {
      return new Response(JSON.stringify({ status: 'OK', data: { bot: { username: 'anbarfy_rb', bot_title: 'ربات روبیکای انبارفی' } } }), { status: 200 });
    }
    if (String(url).includes('botapi.rubika.ir') && String(url).endsWith('/sendMessage')) {
      return new Response(JSON.stringify({ status: 'OK', data: { message_id: 'rb-77' } }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: false, description: 'unexpected url' }), { status: 500 });
  };

  const { app, sqlite, a, b } = await setupTwoOwners(mockFetch);

  // Initially no bot configured -> liveSending is false
  let r = await call(app, '/api/sales/messengers', { cookie: a.cookie });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.liveSending, false);
  assert.equal(r.data.bots.telegram.configured, false);

  // Attempting live send before configuring bot marks item not_configured cleanly
  r = await call(app, '/api/sales/deliveries', {
    method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { kind: 'invoice', channel: 'telegram', target: '@ali_buyer', payloadText: 'فاکتور تست ۱', sendNow: true }
  });
  assert.equal(r.res.status, 201);
  assert.equal(r.data.status, 'not_configured');
  assert.equal(r.data.sent, false);
  const queuedId = r.data.id;

  // SSRF guard rejects private/http Rubika API URLs
  for (const badUrl of ['http://botapi.rubika.ir/v3', 'https://127.0.0.1/v3', 'https://localhost/v3', 'https://192.168.1.5/v3']) {
    r = await call(app, '/api/sales/messengers/rubika', {
      method: 'PUT', cookie: a.cookie, csrf: a.csrf,
      body: { botToken: 'RUBIKA_SECRET_TOKEN_987654', rubikaApiBase: badUrl, testConnection: false }
    });
    assert.equal(r.res.status, 400, badUrl);
  }

  // Save & live-verify Telegram bot
  const tgSecret = '123456789:AAH_SUPER_SECRET_TOKEN_9988';
  r = await call(app, '/api/sales/messengers/telegram', {
    method: 'PUT', cookie: a.cookie, csrf: a.csrf,
    body: { botToken: tgSecret, defaultTarget: '@diar_channel', testConnection: true }
  });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.bot.configured, true);
  assert.equal(r.data.bot.status, 'verified');
  assert.equal(r.data.bot.botUsername, '@anbarfy_shop_bot');
  assert.equal(r.data.bot.tokenHint, '••••9988');
  assert.ok(!JSON.stringify(r.data).includes(tgSecret), 'raw token must never be returned');

  // Verify token is encrypted at rest and absent from audit_logs
  const dbRow = sqlite.prepare('SELECT bot_token_enc FROM tenant_messenger_bots WHERE tenant_id=? AND channel=?').get(a.tenantId, 'telegram');
  assert.ok(dbRow.bot_token_enc.startsWith('enc:v1:'), 'bot token must be AES-GCM encrypted at rest');
  assert.ok(!dbRow.bot_token_enc.includes(tgSecret));
  const auditRows = sqlite.prepare('SELECT * FROM audit_events WHERE tenant_id=?').all(a.tenantId);
  const auditDump = JSON.stringify(auditRows);
  assert.ok(!auditDump.includes('AAH_SUPER_SECRET'), 'raw token must never appear in audit_events');
  assert.ok(auditDump.includes('9988'), 'masked token hint should be recorded in audit_events');

  // Send test message via Telegram bot
  r = await call(app, '/api/sales/messengers/telegram/test', {
    method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { sendTestMessage: true }
  });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.verified, true);
  assert.equal(r.data.messageSent, true);
  const tgSendCall = calls.find(c => c.url.includes('api.telegram.org') && c.url.endsWith('/sendMessage'));
  assert.equal(tgSendCall.body.chat_id, '@diar_channel');

  // Failed delivery marks item failed with Persian error, then retry succeeds -> sent
  failNextSend = true;
  r = await call(app, `/api/sales/deliveries/${queuedId}/send`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: {} });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.status, 'failed');
  assert.match(r.data.error, /پیدا نشد/);

  r = await call(app, `/api/sales/deliveries/${queuedId}/send`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: {} });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.status, 'sent');
  assert.equal(r.data.sent, true);

  // Duplicate send on already-sent item rejected with 409
  r = await call(app, `/api/sales/deliveries/${queuedId}/send`, { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: {} });
  assert.equal(r.res.status, 409);

  // Save Rubika bot & send invoice live in one call
  r = await call(app, '/api/sales/messengers/rubika', {
    method: 'PUT', cookie: a.cookie, csrf: a.csrf,
    body: { botToken: 'RBK_SECRET_TOKEN_4455', defaultTarget: 'c0rubika_ch', testConnection: true }
  });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.bot.status, 'verified');
  assert.equal(r.data.bot.botUsername, '@anbarfy_rb');

  r = await call(app, '/api/sales/deliveries', {
    method: 'POST', cookie: a.cookie, csrf: a.csrf,
    body: { kind: 'invoice', channel: 'rubika', target: 'c0buyer_99', payloadText: 'فاکتور فروش شماره ۵', sendNow: true }
  });
  assert.equal(r.res.status, 201);
  assert.equal(r.data.status, 'sent');
  assert.equal(r.data.sent, true);

  // Tenant B isolation: B cannot see A's bots or send A's delivery item
  r = await call(app, '/api/sales/messengers', { cookie: b.cookie });
  assert.equal(r.data.liveSending, false);
  assert.equal(r.data.bots.telegram.configured, false);
  r = await call(app, `/api/sales/deliveries/${queuedId}/send`, { method: 'POST', cookie: b.cookie, csrf: b.csrf, body: {} });
  assert.equal(r.res.status, 404);

  // Disconnect Telegram bot
  r = await call(app, '/api/sales/messengers/telegram/disconnect', { method: 'POST', cookie: a.cookie, csrf: a.csrf, body: {} });
  assert.equal(r.res.status, 200);
  assert.equal(r.data.bot.configured, false);
});

test('phase3 UI bundle: bot wizard, live invoice composer and queue send controls compile cleanly', () => {
  assert.doesNotThrow(() => new Function(appJs));
  assert.match(appCss, /\.bot-wiz-grid\{/);
  assert.match(appCss, /\.send-composer\{/);
  assert.match(appJs, /id="bot-wizard-panel"/);
  assert.match(appJs, /data-bot-form=/);
  assert.match(appJs, /data-quick-send-sale=/);
  assert.match(appJs, /data-send-delivery=/);
  assert.ok(appJs.includes('/api/sales/messengers'));
});
