import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/core.js';
import { appJs, appCss, ASSET_VERSION } from '../src/ui.js';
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
      } catch (e) { sqlite.exec('ROLLBACK'); throw e; }
    }
  };
  return createApp({
    db, now: () => now, passwordIterations: 1000, adminSetupCodeHash: setupHash,
    dataEncryptionKey: Buffer.alloc(32, 9).toString('base64url'), environment: 'test', fontAssets
  });
}

async function call(app, p, { method = 'GET', body, cookie, csrf } = {}) {
  const headers = { origin: 'https://staging.example' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  if (csrf) headers['x-csrf-token'] = csrf;
  const res = await app.fetch(new Request('https://staging.example' + p, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body)
  }));
  const buf = Buffer.from(await res.arrayBuffer());
  let data; try { data = JSON.parse(buf.toString('utf8')); } catch { data = buf.toString('utf8'); }
  return { res, data, cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
}

test('df17 UI bundle: Telegram & Rubika completely removed, direct PDF share & WhatsApp buttons added cleanly', () => {
  assert.equal(ASSET_VERSION, '20261215-phase2-invoice-df20');
  assert.doesNotThrow(() => new Function(appJs));

  for (const forbidden of ['bot-wizard-panel', 'telegramId', 'rubikaId', 'telegramChannel', 'rubikaChannel', 'open-bot-wizard', 'data-quick-send-sale', '/api/sales/messengers', '/api/sales/deliveries']) {
    assert.ok(!appJs.includes(forbidden), 'Forbidden Telegram/Rubika reference still present in appJs: ' + forbidden);
  }
  assert.ok(!appCss.includes('.bot-wiz-grid{'));

  for (const required of [
    'function normalizeWaPhone(',
    'function buildPdfFromJpegs(',
    'async function generateFormalPdfFile(',
    'async function shareFormalPdf(',
    'async function sendFormalWhatsApp(',
    'data-share-pdf-sale=',
    'data-whatsapp-sale=',
    'data-share-pdf-proforma=',
    'data-whatsapp-proforma=',
    'id="formal-share-pdf-btn"',
    'id="formal-whatsapp-btn"',
    'id="formal-download-pdf-btn"'
  ]) {
    assert.ok(appJs.includes(required), 'Missing PDF/WhatsApp feature in appJs: ' + required);
  }
});

test('df17 helpers: normalizeWaPhone handles Iranian numbers and buildPdfFromJpegs produces valid %PDF-1.4 binary', () => {
  const fnMatch = appJs.match(/function normalizeWaPhone\(raw\)\{[\s\S]*?\n \}/);
  assert.ok(fnMatch, 'normalizeWaPhone function extracted');
  const normalizeWaPhone = new Function('raw', fnMatch[0] + '\nreturn normalizeWaPhone(raw);');
  assert.equal(normalizeWaPhone('09123456789'), '989123456789');
  assert.equal(normalizeWaPhone('۰۹۱۲-۳۴۵-۶۷۸۹'), '989123456789');
  assert.equal(normalizeWaPhone('+98 918 765 4321'), '989187654321');
  assert.equal(normalizeWaPhone('00989351112233'), '989351112233');
  assert.equal(normalizeWaPhone('9120001122'), '989120001122');
  assert.equal(normalizeWaPhone('08733221100'), '');
  assert.equal(normalizeWaPhone(''), '');

  const pdfMatch = appJs.match(/function buildPdfFromJpegs\(pages\)\{[\s\S]*?\n \}/);
  assert.ok(pdfMatch, 'buildPdfFromJpegs function extracted');
  const buildPdfFromJpegs = new Function('pages', pdfMatch[0] + '\nreturn buildPdfFromJpegs(pages);');
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
  const pdfBytes = buildPdfFromJpegs([{ w: 1240, h: 1754, bytes: fakeJpeg }]);
  const pdfText = Buffer.from(pdfBytes).toString('latin1');
  assert.ok(pdfText.startsWith('%PDF-1.4'));
  assert.ok(pdfText.includes('/Filter /DCTDecode'));
  assert.ok(pdfText.includes('/MediaBox [0 0 595.28 841.89]'));
  assert.ok(pdfText.includes('xref'));
  assert.ok(pdfText.endsWith('%%EOF'));
});

test('df17 backend: Telegram/Rubika messenger & delivery endpoints removed (404), in-app daily report works cleanly', async () => {
  const app = makeApp();
  let r = await call(app, '/api/admin/setup', {
    method: 'POST', body: { displayName: 'مدیر', username: 'admin_df17', setupCode: 'hello', password: 'admin-password-long' }
  });
  const admin = { cookie: r.cookie, csrf: r.data.csrfToken };
  await call(app, '/api/register', {
    method: 'POST', body: {
      fullName: 'مالک', phone: '09120000717', businessName: 'پخش دیارگستر', province: 'کردستان', city: 'سنندج',
      address: 'دهکده صنعتی', postalCode: '6611111177', password: 'owner-password-123'
    }
  });
  r = await call(app, '/api/admin/registrations?q=' + encodeURIComponent('دیارگستر'), { cookie: admin.cookie });
  await call(app, '/api/admin/registrations/' + r.data.items[0].id + '/approve', { method: 'POST', cookie: admin.cookie, csrf: admin.csrf, body: {} });
  r = await call(app, '/api/login', { method: 'POST', body: { phone: '09120000717', password: 'owner-password-123' } });
  const cookie = r.cookie;
  const me = await call(app, '/api/me', { cookie });
  const csrf = me.data.csrfToken;
  await call(app, '/api/onboarding', { method: 'PUT', cookie, csrf, body: { tradeId: 'auto-parts', answers: { fitsVehicle: true, hasSerial: false, wholesaleSales: false } } });

  assert.equal((await call(app, '/api/sales/messengers', { cookie })).res.status, 404);
  assert.equal((await call(app, '/api/sales/deliveries', { cookie })).res.status, 404);
  assert.equal((await call(app, '/api/sales/reports/daily/send', { method: 'POST', cookie, csrf, body: {} })).res.status, 404);

  const rep = await call(app, '/api/sales/reports/daily', { cookie });
  assert.equal(rep.res.status, 200);
  assert.equal(rep.data.bots, undefined);
  assert.equal(rep.data.summary.salesCount, 0);
});
