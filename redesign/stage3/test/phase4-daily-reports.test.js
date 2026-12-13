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

function makeApp(fetchFn, startMs) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(migration);
  let now = startMs;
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
    dataEncryptionKey: Buffer.alloc(32, 13).toString('base64url'),
    environment: 'test',
    fontAssets,
    fetchFn
  });
  return { app, sqlite, setNow: ms => { now = ms; } };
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

test('phase4 daily reports & scheduled cron: sales/stock/cheque/invoice summary, manual send, Tehran time window & idempotency', async () => {
  const sentMessages = [];
  const mockFetch = async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : null;
    if (String(url).endsWith('/getMe')) {
      return new Response(JSON.stringify({ ok: true, result: { id: 1, username: 'daily_bot', first_name: 'گزارش' } }), { status: 200 });
    }
    if (String(url).endsWith('/sendMessage')) {
      sentMessages.push({ url: String(url), body });
      return new Response(JSON.stringify({ ok: true, result: { message_id: sentMessages.length } }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: false }), { status: 500 });
  };

  // 2026-12-14 04:00 UTC = 07:30 Asia/Tehran (before 08:00 scheduled time)
  const { app, setNow } = makeApp(mockFetch, Date.UTC(2026, 11, 14, 4, 0, 0));

  let r = await call(app, '/api/admin/setup', {
    method: 'POST', body: { displayName: 'مدیر', username: 'admin_p4', setupCode: 'hello', password: 'admin-password-long' }
  });
  const admin = { cookie: r.cookie, csrf: r.data.csrfToken };

  const phone = '09120000411';
  const businessName = 'پخش دیارگستر تست روزانه';
  await call(app, '/api/register', {
    method: 'POST', body: {
      fullName: 'مالک', phone, businessName, province: 'کردستان', city: 'سنندج',
      address: 'خیابان شهدا', postalCode: '6611111144', password: 'owner-password-123'
    }
  });
  r = await call(app, '/api/admin/registrations?q=' + encodeURIComponent(businessName), { cookie: admin.cookie });
  await call(app, `/api/admin/registrations/${r.data.items[0].id}/approve`, { method: 'POST', cookie: admin.cookie, csrf: admin.csrf, body: {} });
  r = await call(app, '/api/login', { method: 'POST', body: { phone, password: 'owner-password-123' } });
  const cookie = r.cookie;
  const me = await call(app, '/api/me', { cookie });
  const csrf = me.data.csrfToken;
  await call(app, '/api/onboarding', { method: 'PUT', cookie, csrf, body: { tradeId: 'auto-parts', answers: { fitsVehicle: true, hasSerial: false, wholesaleSales: false } } });

  const inv = await call(app, '/api/inventory/bootstrap', { cookie });
  const warehouseId = inv.data.warehouses[0].id;
  const unitId = inv.data.units.find(u => u.name === 'عدد').id;

  // Low-stock product: opening 6, threshold 5 -> after selling 2, qty=4 <= 5 (triggers low-stock alert)
  r = await call(app, '/api/inventory/products', {
    method: 'POST', cookie, csrf,
    body: {
      name: 'کیسه فریزر رولی دیار', unitId, purchasePriceToman: 40000, salePriceToman: 60000,
      lowStockThreshold: '5', openingStock: { warehouseId, quantity: '6' }, clientRequestId: 'p4-prod-1'
    }
  });
  const productId = r.data.item.id;

  r = await call(app, '/api/sales/customers', {
    method: 'POST', cookie, csrf,
    body: { name: 'سوپرمارکت بهار', phone: '09129998877', creditLimitToman: 2000000, clientRequestId: 'p4-cust-1' }
  });
  const customerId = r.data.item.id;

  // Today instant sale (1 x 60,000)
  r = await call(app, '/api/sales/invoices', {
    method: 'POST', cookie, csrf,
    body: {
      customerId, warehouseId, invoiceDate: '2026-12-14', paymentMethod: 'instant_card',
      items: [{ productId, quantity: '1', unitPriceToman: 60000, lineDiscountToman: 0 }],
      finalize: true, clientRequestId: 'p4-inv-1'
    }
  });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));

  // Overdue credit invoice (1 x 60,000, due 2026-12-12)
  r = await call(app, '/api/sales/invoices', {
    method: 'POST', cookie, csrf,
    body: {
      customerId, warehouseId, invoiceDate: '2026-12-10', dueDate: '2026-12-12', paymentMethod: 'credit',
      items: [{ productId, quantity: '1', unitPriceToman: 60000, lineDiscountToman: 0 }],
      finalize: true, clientRequestId: 'p4-inv-2'
    }
  });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));

  // Cheque due tomorrow (2026-12-15)
  r = await call(app, '/api/sales/cheques', {
    method: 'POST', cookie, csrf,
    body: {
      customerId, chequeNumber: '554433', bankName: 'تجارت', amountToman: 250000,
      dueDate: '2026-12-15', clientRequestId: 'p4-chq-1'
    }
  });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));

  // Connect Telegram bot & enable daily report at 08:00 Tehran
  r = await call(app, '/api/sales/messengers/telegram', {
    method: 'PUT', cookie, csrf,
    body: { botToken: '123456:TG_DAILY_REPORT_TOKEN', defaultTarget: '@diar_daily', testConnection: true }
  });
  assert.equal(r.res.status, 200);

  r = await call(app, '/api/sales/settings', {
    method: 'PUT', cookie, csrf,
    body: { dailyReportEnabled: true, dailyReportTime: '08:00' }
  });
  assert.equal(r.res.status, 200);

  // 1) Preview GET /api/sales/reports/daily
  r = await call(app, '/api/sales/reports/daily', { cookie });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.summary.salesCount, 1);
  assert.equal(r.data.summary.salesTotalToman, 60000);
  assert.equal(r.data.summary.instantSalesToman, 60000);
  assert.equal(r.data.summary.lowStockCount, 1);
  assert.equal(r.data.summary.chequesAlertCount, 1);
  assert.equal(r.data.summary.overdueInvoicesCount, 1);
  assert.ok(r.data.text.includes('کیسه فریزر رولی دیار'));
  assert.ok(r.data.text.includes('سوپرمارکت بهار'));

  // 2) Scheduled Cron before 08:00 Tehran (07:30 Tehran) -> sends nothing
  let cronRes = await app.scheduled({ cron: '0 * * * *' });
  assert.equal(cronRes.processed, 0);
  assert.equal(sentMessages.length, 0);

  // 3) Advance to 04:35 UTC = 08:05 Asia/Tehran -> sends once
  setNow(Date.UTC(2026, 11, 14, 4, 35, 0));
  cronRes = await app.scheduled({ cron: '0 * * * *' });
  assert.equal(cronRes.processed, 1);
  assert.equal(cronRes.results[0].status, 'sent');
  assert.equal(sentMessages.length, 1);
  assert.equal(sentMessages[0].body.chat_id, '@diar_daily');
  assert.ok(sentMessages[0].body.text.includes('گزارش روزانه'));

  // 4) Run Cron again same day (09:00 Tehran) -> skipped (idempotent)
  setNow(Date.UTC(2026, 11, 14, 5, 30, 0));
  cronRes = await app.scheduled({ cron: '0 * * * *' });
  assert.equal(cronRes.results[0].status, 'skipped_already_sent');
  assert.equal(sentMessages.length, 1);

  // 5) Manual send route still allows on-demand live dispatch
  r = await call(app, '/api/sales/reports/daily/send', {
    method: 'POST', cookie, csrf,
    body: { channel: 'telegram', sendNow: true }
  });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.sentCount, 1);
  assert.equal(sentMessages.length, 2);
});

test('phase4 UI bundle: daily report summary, cheque alerts and manual send controls compile cleanly', () => {
  assert.doesNotThrow(() => new Function(appJs));
  assert.ok(appCss.includes('.daily-panel{'));
  assert.ok(appJs.includes('function dailyReportCardHtml()'));
  assert.ok(appJs.includes('/api/sales/reports/daily'));
  assert.ok(appJs.includes('data-send-daily-report='));
  assert.ok(appJs.includes('data-toggle-daily-preview'));
});
