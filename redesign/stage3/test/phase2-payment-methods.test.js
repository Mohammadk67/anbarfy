import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/core.js';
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
  let now = Date.UTC(2026, 11, 13, 10, 0, 0);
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
    dataEncryptionKey: Buffer.alloc(32, 9).toString('base64url'),
    environment: 'test',
    fontAssets
  });
  return { app, sqlite, advance: ms => { now += ms; } };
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

async function bootstrapOwner() {
  const env = makeApp();
  const { app } = env;
  let r = await call(app, '/api/admin/setup', {
    method: 'POST',
    body: { displayName: 'مدیر', username: 'admin_pm', setupCode: 'hello', password: 'admin-password-long' }
  });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const admin = { cookie: r.cookie, csrf: r.data.csrfToken };

  const phone = '09120000199';
  const businessName = 'فروشگاه تست روش پرداخت';
  r = await call(app, '/api/register', {
    method: 'POST',
    body: {
      fullName: 'مالک تست', phone, businessName,
      province: 'کردستان', city: 'سنندج', address: 'خیابان آزادی', postalCode: '6611111111',
      password: 'owner-password-123'
    }
  });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));

  r = await call(app, '/api/admin/registrations?q=' + encodeURIComponent(businessName), { cookie: admin.cookie });
  r = await call(app, `/api/admin/registrations/${r.data.items[0].id}/approve`, {
    method: 'POST', cookie: admin.cookie, csrf: admin.csrf, body: {}
  });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));

  r = await call(app, '/api/login', { method: 'POST', body: { phone, password: 'owner-password-123' } });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  const cookie = r.cookie;
  const me = await call(app, '/api/me', { cookie });
  const csrf = me.data.csrfToken;

  r = await call(app, '/api/onboarding', {
    method: 'PUT', cookie, csrf,
    body: { tradeId: 'auto-parts', answers: { fitsVehicle: true, hasSerial: false, wholesaleSales: false } }
  });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));

  const inv = await call(app, '/api/inventory/bootstrap', { cookie });
  const warehouseId = inv.data.warehouses[0].id;
  const unitId = inv.data.units.find(u => u.name === 'عدد').id;

  r = await call(app, '/api/inventory/products', {
    method: 'POST', cookie, csrf,
    body: {
      name: 'ظرف یکبارمصرف عمده', unitId, purchasePriceToman: 80000, salePriceToman: 100000,
      lowStockThreshold: '5', openingStock: { warehouseId, quantity: '50' }, clientRequestId: 'pm-prod-1'
    }
  });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));

  return { ...env, owner: { cookie, csrf }, warehouseId, productId: r.data.item.id };
}

test('phase2 payment methods: instant on-site settlement clears invoice immediately and bypasses credit limit', async () => {
  const { app, owner, warehouseId, productId } = await bootstrapOwner();

  let r = await call(app, '/api/sales/customers', {
    method: 'POST', cookie: owner.cookie, csrf: owner.csrf,
    body: {
      name: 'مشتری سقف محدود', phone: '09121112233', creditLimitToman: 150000,
      openingBalanceToman: 50000, clientRequestId: 'pm-cust-1'
    }
  });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const customerId = r.data.item.id;

  // 3 x 100,000 = 300,000 (exceeds 150,000 credit limit, but instant_card must succeed)
  r = await call(app, '/api/sales/invoices', {
    method: 'POST', cookie: owner.cookie, csrf: owner.csrf,
    body: {
      customerId, warehouseId, invoiceDate: '2026-12-13',
      paymentMethod: 'instant_card',
      items: [{ productId, quantity: '3', unitPriceToman: 100000, lineDiscountToman: 0 }],
      finalize: true, clientRequestId: 'pm-inv-instant-1'
    }
  });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.status, 'finalized');
  assert.equal(r.data.item.paymentMethod, 'instant_card');
  assert.equal(r.data.item.isInstantPayment, true);
  assert.equal(r.data.item.openToman, 0);
  assert.equal(r.data.item.allocatedToman, 300000);
  assert.equal(r.data.item.paymentState, 'paid');
  assert.ok(r.data.instantReceiptId, 'instant receipt id should be returned');

  // Customer net balance stays at opening balance (50,000)
  const cust = await call(app, `/api/sales/customers/${customerId}`, { cookie: owner.cookie });
  assert.equal(cust.res.status, 200);
  assert.equal(cust.data.item.balanceToman, 50000);

  // Automatic receipt exists with method='card'
  const rcpts = await call(app, `/api/sales/receipts?customerId=${customerId}`, { cookie: owner.cookie });
  assert.equal(rcpts.res.status, 200);
  const instantRcpt = rcpts.data.items.find(x => x.id === r.data.instantReceiptId);
  assert.ok(instantRcpt, 'instant receipt must be recorded');
  assert.equal(instantRcpt.method, 'card');
  assert.equal(instantRcpt.amountToman, 300000);
  assert.equal(instantRcpt.allocatedToman, 300000);

  // Formal invoice exposes paymentMethodLabel
  const formal = await call(app, `/api/sales/invoices/${r.data.item.id}/formal`, { cookie: owner.cookie });
  assert.equal(formal.res.status, 200);
  assert.equal(formal.data.formal.paymentMethod, 'instant_card');
  assert.equal(formal.data.formal.isInstantPayment, true);
  assert.match(formal.data.formal.paymentMethodLabel, /کارت‌خوان/);
});

test('phase2 payment methods: credit and cheque enforce customer credit limit and auto-register cheque', async () => {
  const { app, owner, warehouseId, productId } = await bootstrapOwner();

  let r = await call(app, '/api/sales/customers', {
    method: 'POST', cookie: owner.cookie, csrf: owner.csrf,
    body: {
      name: 'مشتری اعتباری', phone: '09124445566', creditLimitToman: 250000,
      openingBalanceToman: 50000, clientRequestId: 'pm-cust-2'
    }
  });
  assert.equal(r.res.status, 201, JSON.stringify(r.data));
  const customerId = r.data.item.id;

  // Invalid paymentMethod rejected with 400
  r = await call(app, '/api/sales/invoices', {
    method: 'POST', cookie: owner.cookie, csrf: owner.csrf,
    body: {
      customerId, warehouseId, invoiceDate: '2026-12-13',
      paymentMethod: 'invalid_mode',
      items: [{ productId, quantity: '1', unitPriceToman: 100000, lineDiscountToman: 0 }],
      finalize: false
    }
  });
  assert.equal(r.res.status, 400);
  assert.equal(r.data.error.code, 'validation');

  // Credit exceeding limit (50k + 300k = 350k > 250k) blocked with 409 credit_limit
  r = await call(app, '/api/sales/invoices', {
    method: 'POST', cookie: owner.cookie, csrf: owner.csrf,
    body: {
      customerId, warehouseId, invoiceDate: '2026-12-13',
      paymentMethod: 'credit',
      items: [{ productId, quantity: '3', unitPriceToman: 100000, lineDiscountToman: 0 }],
      finalize: true, clientRequestId: 'pm-inv-credit-over'
    }
  });
  assert.equal(r.res.status, 409, JSON.stringify(r.data));
  assert.equal(r.data.error.code, 'credit_limit');

  // Cheque exceeding limit also blocked with 409 credit_limit
  r = await call(app, '/api/sales/invoices', {
    method: 'POST', cookie: owner.cookie, csrf: owner.csrf,
    body: {
      customerId, warehouseId, invoiceDate: '2026-12-13',
      paymentMethod: 'cheque', chequeNumber: '770011', chequeBankName: 'ملت', chequeDueDate: '2027-01-10',
      items: [{ productId, quantity: '3', unitPriceToman: 100000, lineDiscountToman: 0 }],
      finalize: true, clientRequestId: 'pm-inv-cheque-over'
    }
  });
  assert.equal(r.res.status, 409, JSON.stringify(r.data));
  assert.equal(r.data.error.code, 'credit_limit');

  // Credit within limit (50k + 100k = 150k <= 250k) succeeds and increases balance
  r = await call(app, '/api/sales/invoices', {
    method: 'POST', cookie: owner.cookie, csrf: owner.csrf,
    body: {
      customerId, warehouseId, invoiceDate: '2026-12-13',
      paymentMethod: 'credit',
      items: [{ productId, quantity: '1', unitPriceToman: 100000, lineDiscountToman: 0 }],
      finalize: true, clientRequestId: 'pm-inv-credit-ok'
    }
  });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.paymentMethod, 'credit');
  assert.equal(r.data.item.openToman, 100000);
  assert.equal(r.data.item.paymentState, 'open');

  // Draft created as credit, updated via PUT to cheque, then finalized with cheque metadata (150k + 100k = 250k <= 250k)
  const draft = await call(app, '/api/sales/invoices', {
    method: 'POST', cookie: owner.cookie, csrf: owner.csrf,
    body: {
      customerId, warehouseId, invoiceDate: '2026-12-13',
      paymentMethod: 'credit',
      items: [{ productId, quantity: '1', unitPriceToman: 100000, lineDiscountToman: 0 }],
      finalize: false, clientRequestId: 'pm-inv-cheque-draft'
    }
  });
  assert.equal(draft.res.status, 201, JSON.stringify(draft.data));
  const draftId = draft.data.item.id;

  const upd = await call(app, `/api/sales/invoices/${draftId}`, {
    method: 'PUT', cookie: owner.cookie, csrf: owner.csrf,
    body: {
      customerId, warehouseId, invoiceDate: '2026-12-13',
      paymentMethod: 'cheque',
      items: [{ productId, quantity: '1', unitPriceToman: 100000, lineDiscountToman: 0 }]
    }
  });
  assert.equal(upd.res.status, 200, JSON.stringify(upd.data));
  assert.equal(upd.data.item.paymentMethod, 'cheque');

  const fin = await call(app, `/api/sales/invoices/${draftId}/finalize`, {
    method: 'POST', cookie: owner.cookie, csrf: owner.csrf,
    body: { chequeNumber: '998877', chequeBankName: 'ملی', chequeDueDate: '2027-01-20' }
  });
  assert.equal(fin.res.status, 200, JSON.stringify(fin.data));
  assert.equal(fin.data.item.paymentMethod, 'cheque');
  assert.equal(fin.data.item.openToman, 100000);
  assert.ok(fin.data.createdChequeId, 'cheque should be auto-created on finalize');

  const cheques = await call(app, `/api/sales/cheques?customerId=${customerId}`, { cookie: owner.cookie });
  assert.equal(cheques.res.status, 200);
  const ch = cheques.data.items.find(x => x.id === fin.data.createdChequeId);
  assert.ok(ch, 'auto-registered cheque must exist in cheques list');
  assert.equal(ch.chequeNumber, '998877');
  assert.equal(ch.bankName, 'ملی');
  assert.equal(ch.dueDate, '2027-01-20');
  assert.equal(ch.amountToman, 100000);
  assert.equal(ch.status, 'pending');

  // Pending cheque does not reduce customer balance until cleared (50k + 100k + 100k = 250k)
  const cust = await call(app, `/api/sales/customers/${customerId}`, { cookie: owner.cookie });
  assert.equal(cust.data.item.balanceToman, 250000);
});

test('phase2 payment methods: default walk-in customer blocks credit and cheque but allows instant settlement', async () => {
  const { app, owner, warehouseId, productId } = await bootstrapOwner();

  let r = await call(app, '/api/sales/customers/ensure-default', {
    method: 'POST', cookie: owner.cookie, csrf: owner.csrf, body: {}
  });
  assert.ok(r.res.status === 200 || r.res.status === 201, JSON.stringify(r.data));
  let walkinId = r.data.item?.id;
  if (!walkinId) {
    const list = await call(app, '/api/sales/customers', { cookie: owner.cookie });
    walkinId = list.data.items.find(x => x.isSystemDefault)?.id;
  }
  assert.ok(walkinId, 'default walk-in customer must exist');

  for (const blockedMethod of ['credit', 'cheque']) {
    r = await call(app, '/api/sales/invoices', {
      method: 'POST', cookie: owner.cookie, csrf: owner.csrf,
      body: {
        customerId: walkinId, warehouseId, invoiceDate: '2026-12-13',
        paymentMethod: blockedMethod,
        items: [{ productId, quantity: '1', unitPriceToman: 100000, lineDiscountToman: 0 }],
        finalize: true, clientRequestId: 'pm-walkin-' + blockedMethod
      }
    });
    assert.equal(r.res.status, 409, JSON.stringify(r.data));
    assert.equal(r.data.error.code, 'credit_limit');
  }

  r = await call(app, '/api/sales/invoices', {
    method: 'POST', cookie: owner.cookie, csrf: owner.csrf,
    body: {
      customerId: walkinId, warehouseId, invoiceDate: '2026-12-13',
      paymentMethod: 'instant_cash',
      items: [{ productId, quantity: '2', unitPriceToman: 100000, lineDiscountToman: 0 }],
      finalize: true, clientRequestId: 'pm-walkin-cash'
    }
  });
  assert.equal(r.res.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.item.paymentMethod, 'instant_cash');
  assert.equal(r.data.item.openToman, 0);
  assert.equal(r.data.item.paymentState, 'paid');
  assert.ok(r.data.instantReceiptId);
});
