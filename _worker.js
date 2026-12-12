import { SecurityCore } from './src/securityCore.js';
// ============================================================
// _worker.js — Backend API برای دیارگستر
// Cloudflare Workers + D1
// ============================================================

const enc = new TextEncoder();
const dec = new TextDecoder();

// 🌐 CORS — فقط Originهای مجاز
const ALLOWED_ORIGINS = [
  'https://app.diargoostar.ir',
  'http://localhost:8788',
  'http://127.0.0.1:8788'
];
function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (origin.endsWith('.workers.dev')) return true;
  return false;
}
let CURRENT_ORIGIN = '*';
function setCurrentOrigin(request) {
  const origin = request.headers.get('Origin') || '';
  if (isAllowedOrigin(origin)) {
    CURRENT_ORIGIN = origin || '*';
  } else {
    CURRENT_ORIGIN = ALLOWED_ORIGINS[0];
  }
}



// ═══════════════════════════════════════════════════════════
// پشتیبان تلگرام
// ═══════════════════════════════════════════════════════════
async function sendTelegramBackup(env, toAll) {
  const BOT_TOKEN = env.TELEGRAM_BOT_TOKEN;
  const CHAT_ID = env.TELEGRAM_CHAT_ID;
  const CHAT_ID_2 = env.TELEGRAM_CHAT_ID_2;

  if (!BOT_TOKEN || !CHAT_ID) {
    return { ok: false, error: 'TELEGRAM_BOT_TOKEN یا TELEGRAM_CHAT_ID تنظیم نشده' };
  }

  const tables = ['products', 'warehouses', 'product_stocks', 'customers',
                  'suppliers', 'supplier_products', 'invoices', 'invoice_items',
                  'payments', 'reminders', 'quotations', 'quotation_items',
                  'notes', 'transactions', 'transfers',
                  'customer_opening_balances'];

  const backupData = {
    exportedAt: new Date().toISOString(),
    appVersion: '1.0.0'
  };

  for (const t of tables) {
    try {
      let sql = 'SELECT * FROM ' + t;
      if (ALLOWED_TABLES[t] && ALLOWED_TABLES[t].includes('deleted_at')) {
        sql += ' WHERE deleted_at IS NULL';
      }
      const { results } = await env.DB.prepare(sql).all();
      backupData[t] = results || [];
    } catch(e) {
      backupData[t] = [];
    }
  }

  const jsonStr = JSON.stringify(backupData, null, 2);
  const dateStr = new Date().toISOString().slice(0, 10);
  const fileName = 'diar-backup-' + dateStr + '.json';

  const chats = toAll && CHAT_ID_2 ? [CHAT_ID, CHAT_ID_2] : [CHAT_ID];
  const results = [];

  for (const chatId of chats) {
    try {
      const formData = new FormData();
      formData.append('chat_id', chatId);
      formData.append('document', new Blob([jsonStr], { type: 'application/json' }), fileName);
      formData.append('caption', '📦 پشتیبان روزانه انبار دیار گستر\n📅 تاریخ: ' + dateStr);

      const res = await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendDocument', {
        method: 'POST',
        body: formData
      });

      if (res.ok) {
        results.push({ chatId, ok: true });
      } else {
        const errText = await res.text();
        results.push({ chatId, ok: false, error: errText });
      }
    } catch(e) {
      results.push({ chatId, ok: false, error: e.message });
    }
  }

  const allOk = results.every(function(r) { return r.ok; });
  return { ok: allOk, results };
}




// ═══════════════════════════════════════════════════════════
// بازیابی از بکاپ (Restore)
// ═══════════════════════════════════════════════════════════
async function handleRestore(request, env) {
  const user = await getAuthUser(request, env);
  if (!user) return err('احراز هویت نشده', 401);

  const sec = new SecurityCore(env.DB, {
    tenantId: user.tenant_id || 'default-tenant',
    userId: user.id,
    role: user.role
  });

  if (path === '/api/audit-logs' && method === 'GET') {
    try {
      const logs = await sec.executeQuery(
        'audit:read',
        'SELECT * FROM audit_logs WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 100'
      );
      return json({ ok: true, results: logs.results || [] });
    } catch (e) {
      return err(e.message, 403);
    }
  }
  if (user.role !== 'owner' && user.role !== 'admin') {
    return err('فقط مالک یا مدیر می‌تواند بازیابی کند', 403);
  }

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return err('فرمت JSON نامعتبر', 400);
  }

  // ترتیب جداول (وابستگی‌ها اول)
  const restoreOrder = [
    'warehouses',
    'products',
    'customers',
    'suppliers',
    'invoices',
    'quotations',
    'notes',
    'reminders',
    'payments',
    'transactions',
    'transfers',
    'product_stocks',
    'invoice_items',
    'quotation_items',
    'supplier_products',
    'customer_opening_balances'
  ];

  const results = {};

  try {
    for (const table of restoreOrder) {
      const rows = body[table];
      if (!rows || !Array.isArray(rows) || rows.length === 0) {
        results[table] = 0;
        continue;
      }

      if (!ALLOWED_TABLES[table]) {
        results[table] = 'skip';
        continue;
      }

      const allowed = ALLOWED_TABLES[table];
      let inserted = 0;

      // حذف قبلی (soft delete اگه جدول deleted_at داره، وگرنه hard)
      if (allowed.includes('deleted_at')) {
        try {
          await env.DB.prepare('UPDATE ' + table + ' SET deleted_at = CURRENT_TIMESTAMP WHERE deleted_at IS NULL').run();
        } catch (e) {}
      }

      // دسته‌بندی رکوردها
      for (const row of rows) {
        const clean = sanitizeRow(table, row);
        if (!clean || !Object.keys(clean).length) continue;

        const cols = Object.keys(clean);
        const placeholders = cols.map(() => '?').join(', ');
        const vals = cols.map(c => clean[c] === undefined ? null : clean[c]);

        try {
          const conflictCols = table === 'product_stocks' ? ['product_id', 'warehouse_id'] : ['id'];
          const updateSet = cols.filter(c => !conflictCols.includes(c))
            .map(c => c + ' = excluded.' + c).join(', ');

          const sql = 'INSERT INTO ' + table + ' (' + cols.join(',') + ') VALUES (' + placeholders + ')' +
            (updateSet ? ' ON CONFLICT(' + conflictCols.join(',') + ') DO UPDATE SET ' + updateSet : '');

          await env.DB.prepare(sql).bind(...vals).run();
          inserted++;
        } catch (e) {
          console.warn('Restore row error [' + table + ']:', e.message);
        }
      }

      results[table] = inserted;
    }

    return json({ ok: true, results: results });
  } catch (e) {
    console.error('Restore error:', e);
    return err('خطا در بازیابی: ' + e.message, 500);
  }
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': CURRENT_ORIGIN,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      ...extraHeaders
    }
  });
}

function err(message, status = 400) {
  return json({ error: message }, status);
}

function b64url(input) {
  let bytes;
  if (typeof input === 'string') bytes = enc.encode(input);
  else bytes = new Uint8Array(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  const binary = atob(str);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

// ═══════════════════════════════════════════════════════════
// JWT
// ═══════════════════════════════════════════════════════════
async function signJWT(payload, secret, expiresInSec = 604800) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = { ...payload, iat: now, exp: now + expiresInSec };
  const data = b64url(JSON.stringify(header)) + '.' + b64url(JSON.stringify(fullPayload));
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return data + '.' + b64url(sig);
}

async function verifyJWT(token, secret) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const data = parts[0] + '.' + parts[1];
    const key = await crypto.subtle.importKey(
      'raw', enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false, ['verify']
    );
    const ok = await crypto.subtle.verify(
      'HMAC', key, b64urlDecode(parts[2]), enc.encode(data)
    );
    if (!ok) return null;
    const payload = JSON.parse(dec.decode(b64urlDecode(parts[1])));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

// ═══════════════════════════════════════════════════════════
// Password
// ═══════════════════════════════════════════════════════════
async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' },
    key, 256
  );
  return b64url(bits);
}

function genSalt() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return b64url(bytes);
}

// ═══════════════════════════════════════════════════════════
// Auth
// ═══════════════════════════════════════════════════════════
async function getAuthUser(request, env) {
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7);
  const payload = await verifyJWT(token, env.JWT_SECRET);
  if (!payload || !payload.sub) return null;

  const user = await env.DB.prepare(
    `SELECT id, email, full_name, role, tenant_id, is_active, access_expires_at FROM profiles WHERE id = ? AND deleted_at IS NULL`
  ).bind(payload.sub).first();

  if (!user) return null;
  if (user.is_active === 0) return null;
  if (user.access_expires_at && new Date(user.access_expires_at) < new Date()) return null;
  return user;
}

async function handleLogin(request, env) {
  const body = await request.json();
  const { email, password } = body;
  if (!email || !password) return err('ایمیل و رمز الزامی است');

  const user = await env.DB.prepare(
    `SELECT * FROM profiles WHERE email = ? AND deleted_at IS NULL`
  ).bind(email.toLowerCase()).first();

  if (!user) return err('ایمیل یا رمز اشتباه است', 401);

   const hash = await hashPassword(password, user.password_salt);
  if (hash !== user.password_hash) {
    return err('ایمیل یا رمز اشتباه است', 401);
  }
  if (user.is_active === 0) return err('حساب شما غیرفعال است', 403);
  if (user.access_expires_at && new Date(user.access_expires_at) < new Date())
    return err('دسترسی شما منقضی شده است', 403);

  await env.DB.prepare(
    `UPDATE profiles SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?`
  ).bind(user.id).run();

  const token = await signJWT(
    { sub: user.id, email: user.email, role: user.role },
    env.JWT_SECRET
  );

  return json({
    token,
    user: {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      is_active: user.is_active,
      access_expires_at: user.access_expires_at
    }
  });
}

async function handleMe(request, env) {
  const user = await getAuthUser(request, env);
  if (!user) return err('احراز هویت نشده', 401);

  const sec = new SecurityCore(env.DB, {
    tenantId: user.tenant_id || 'default-tenant',
    userId: user.id,
    role: user.role
  });

  if (path === '/api/audit-logs' && method === 'GET') {
    try {
      const logs = await sec.executeQuery(
        'audit:read',
        'SELECT * FROM audit_logs WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 100'
      );
      return json({ ok: true, results: logs.results || [] });
    } catch (e) {
      return err(e.message, 403);
    }
  }
  return json({ user });
}

async function handleSignup(request, env) {
  const currentUser = await getAuthUser(request, env);
  if (!currentUser) return err('احراز هویت نشده', 401);
  if (currentUser.role !== 'owner') return err('فقط مالک می‌تواند کاربر بسازد', 403);

  const { email, password } = await request.json();
  if (!email || !password) return err('ایمیل و رمز الزامی');
  if (password.length < 6) return err('رمز باید حداقل ۶ کاراکتر باشد');

  const existing = await env.DB.prepare(
    `SELECT id FROM profiles WHERE email = ? AND deleted_at IS NULL`
  ).bind(email.toLowerCase()).first();
  if (existing) return err('این ایمیل قبلاً ثبت شده است');

  const id = crypto.randomUUID();
  const salt = genSalt();
  const hash = await hashPassword(password, salt);

  await env.DB.prepare(
    `INSERT INTO profiles (id, email, password_hash, password_salt, full_name, role) VALUES (?, ?, ?, ?, ?, 'user')`
  ).bind(id, email.toLowerCase(), hash, salt, email).run();

  return json({ user: { id, email } });
}

// ═══════════════════════════════════════════════════════════
// Tables
// ═══════════════════════════════════════════════════════════
const ALLOWED_TABLES = {
  profiles: ['id','email','password_hash','password_salt','full_name','role','is_active','access_expires_at','last_login_at','created_at','updated_at','deleted_at'],
  products: ['id','name','code','category','unit','buy_price','sale_price','min_stock','carton_qty','carton_price','is_archived','created_by','created_at','deleted_at'],
  warehouses: ['id','name','address','is_active','created_by','created_at','deleted_at'],
  product_stocks: ['product_id','warehouse_id','quantity','updated_at'],
  customers: ['id','name','phone','customer_category','sale_type','visit_day','city','district','address','credit_limit','credit_days','is_active','note','latitude','longitude','created_by','created_at','updated_at','deleted_at'],
  suppliers: ['id','name','phone','city','address','economic_code','national_id','delivery_person','delivery_method','delivery_cost','note','is_active','created_by','created_at','deleted_at'],
  supplier_products: ['id','supplier_id','name','code','category','color','size','unit','buy_price','carton_qty','carton_price','note','created_at','deleted_at'],
  invoices: ['id','no','type','customer_id','customer_name','warehouse_id','date_fa','date_iso','sum','discount','final','paid_amount','payment_type','due_date','status','note','created_by','created_at'],
  invoice_items: ['id','invoice_id','product_id','product_name','unit','qty','piece_price','discount_amount','total_before_discount','final_total'],
  payments: ['id','customer_id','invoice_id','amount','type','method','check_no','check_bank','check_due_date','date_iso','note','created_by','created_at'],
  reminders: ['id','customer_id','title','description','due_date','type','priority','status','done_at','created_by','created_at','updated_at','deleted_at'],
  quotations: ['id','no','customer_id','customer_name','warehouse_id','sum','discount','final','status','expires_at','notes','converted_invoice_id','converted_at','created_by','created_at','updated_at','deleted_at'],
  quotation_items: ['id','quotation_id','product_id','product_name','unit','qty','piece_price','discount_amount','total_before_discount','final_total','created_at'],
  notes: ['id','title','content','category','related_id','is_pinned','created_by','created_at','updated_at','deleted_at'],
  transactions: ['id','product_id','warehouse_id','qty','type','reason','note','date_iso','created_by','created_at'],
  transfers: ['id','product_id','from_warehouse_id','to_warehouse_id','qty','note','date_iso','created_by','created_at'],
  customer_opening_balances: ['id','customer_id','amount','date','description','created_by','created_at'],
  location_logs: ['id','user_id','latitude','longitude','accuracy','note','recorded_at'],
  app_settings: ['key','value','updated_at']
};

function sanitizeRow(table, row) {
  const allowed = ALLOWED_TABLES[table];
  if (!allowed) return null;
  const clean = {};
  for (const k of allowed) {
    if (row[k] !== undefined) clean[k] = row[k];
  }
  return clean;
}

async function handleUpsert(request, env, table) {
  if (!ALLOWED_TABLES[table]) return err('جدول نامعتبر', 400);
  const body = await request.json();
  const rows = Array.isArray(body) ? body : [body];
  if (!rows.length) return err('داده خالی');

  const cleanRows = rows.map(r => sanitizeRow(table, r)).filter(Boolean);
  if (!cleanRows.length) return err('داده نامعتبر');

  const cols = Object.keys(cleanRows[0]);
  const placeholders = cols.map(() => '?').join(', ');
  const conflictCols = table === 'product_stocks' ? ['product_id','warehouse_id'] : ['id'];
  const updateSet = cols.filter(c => !conflictCols.includes(c)).map(c => `${c} = excluded.${c}`).join(', ');

  const stmts = cleanRows.map(row => {
    const vals = cols.map(c => row[c] === undefined ? null : row[c]);
    const sql = `INSERT INTO ${table} (${cols.join(',')}) VALUES (${placeholders})
                 ON CONFLICT(${conflictCols.join(',')}) DO UPDATE SET ${updateSet}`;
    return env.DB.prepare(sql).bind(...vals);
  });

  await env.DB.batch(stmts);
  return json({ ok: true, count: cleanRows.length });
}

async function handleUpdate(request, env, table) {
  if (!ALLOWED_TABLES[table]) return err('جدول نامعتبر', 400);
  const body = await request.json();
  const { where, data } = body;
  if (!where || !data) return err('where و data الزامی');

  const clean = sanitizeRow(table, data);
  if (!clean || !Object.keys(clean).length) return err('داده نامعتبر');

  const cols = Object.keys(clean);
  const setSql = cols.map(c => `${c} = ?`).join(', ');
  const whereKeys = Object.keys(where);
  const whereSql = whereKeys.map(k => `${k} = ?`).join(' AND ');
  const vals = [...cols.map(c => clean[c]), ...whereKeys.map(k => where[k])];

  await env.DB.prepare(
    `UPDATE ${table} SET ${setSql} WHERE ${whereSql}`
  ).bind(...vals).run();
  return json({ ok: true });
}

async function handleDelete(request, env, table) {
  if (!ALLOWED_TABLES[table]) return err('جدول نامعتبر', 400);
  const body = await request.json();
  const { where } = body;
  if (!where) return err('where الزامی');

  const whereKeys = Object.keys(where);
  const whereSql = whereKeys.map(k => `${k} = ?`).join(' AND ');
  const vals = whereKeys.map(k => where[k]);

  if (ALLOWED_TABLES[table].includes('deleted_at')) {
    await env.DB.prepare(
      `UPDATE ${table} SET deleted_at = CURRENT_TIMESTAMP WHERE ${whereSql}`
    ).bind(...vals).run();
  } else {
    await env.DB.prepare(
      `DELETE FROM ${table} WHERE ${whereSql}`
    ).bind(...vals).run();
  }
  return json({ ok: true });
}

async function handleSelect(request, env, table) {
  if (!ALLOWED_TABLES[table]) return err('جدول نامعتبر', 400);
  const url = new URL(request.url);
  const limit = Math.min(Number(url.searchParams.get('limit')) || 1000, 5000);
  const where = url.searchParams.get('where');

  let sql = `SELECT * FROM ${table}`;
  if (where) sql += ` WHERE ${where}`;
  else if (ALLOWED_TABLES[table].includes('deleted_at')) sql += ` WHERE deleted_at IS NULL`;
  sql += ` LIMIT ${limit}`;

  const { results } = await env.DB.prepare(sql).all();
  return json({ data: results || [] });
}

// ═══════════════════════════════════════════════════════════
// RPC
// ═══════════════════════════════════════════════════════════
async function handleIncrementStock(request, env) {
  const { p_product_id, p_warehouse_id, p_delta } = await request.json();
  if (!p_product_id || !p_warehouse_id) return err('پارامتر ناقص');

  await env.DB.prepare(`
    INSERT INTO product_stocks (product_id, warehouse_id, quantity, updated_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(product_id, warehouse_id)
    DO UPDATE SET quantity = quantity + excluded.quantity, updated_at = CURRENT_TIMESTAMP
  `).bind(p_product_id, p_warehouse_id, Number(p_delta) || 0).run();

  return json({ ok: true });
}

// ═══════════════════════════════════════════════════════════
// Sync
// ═══════════════════════════════════════════════════════════
async function handleSync(request, env) {
  const tables = [
    'products','warehouses','product_stocks','customers','suppliers','supplier_products',
    'invoices','invoice_items','payments','reminders','quotations','quotation_items',
    'notes','transactions','transfers','customer_opening_balances'
  ];

  const out = {};
  for (const t of tables) {
    let sql = `SELECT * FROM ${t}`;
    if (ALLOWED_TABLES[t].includes('deleted_at')) sql += ` WHERE deleted_at IS NULL`;
    const { results } = await env.DB.prepare(sql).all();
    out[t] = results || [];
  }
  return json(out);
}

// ═══════════════════════════════════════════════════════════
// Router
// ═══════════════════════════════════════════════════════════
async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': CURRENT_ORIGIN,
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      }
    });
  }

  if (path === '/api/health') {
    return json({ ok: true, message: 'سرور دیارگستر فعاله', time: new Date().toISOString() });
  }

  if (path === '/api/auth/login' && method === 'POST') return handleLogin(request, env);
  if (path === '/api/auth/signup' && method === 'POST') return handleSignup(request, env);
  if (path === '/api/auth/me' && method === 'GET') return handleMe(request, env);

  const user = await getAuthUser(request, env);
  if (!user) return err('احراز هویت نشده', 401);

  const sec = new SecurityCore(env.DB, {
    tenantId: user.tenant_id || 'default-tenant',
    userId: user.id,
    role: user.role
  });

  if (path === '/api/audit-logs' && method === 'GET') {
    try {
      const logs = await sec.executeQuery(
        'audit:read',
        'SELECT * FROM audit_logs WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 100'
      );
      return json({ ok: true, results: logs.results || [] });
    } catch (e) {
      return err(e.message, 403);
    }
  }

  if (path === '/api/sync' && method === 'GET') return handleSync(request, env);
  if (path === '/api/restore' && method === 'POST') return handleRestore(request, env);
  if (path === '/api/backup/telegram' && method === 'POST') {
    const result = await sendTelegramBackup(env, true);
    return json(result, result.ok ? 200 : 500);
  }
  if (path === '/api/rpc/increment_stock' && method === 'POST') return handleIncrementStock(request, env);

  const tableMatch = path.match(/^\/api\/table\/([a-z_]+)(?:\/(upsert|insert|update|delete|select))?$/);
  if (tableMatch) {
    const table = tableMatch[1];
    const action = tableMatch[2];

    try {
      if (method === 'GET' || action === 'select') {
        sec.authorize('inventory:read');
        return handleSelect(request, env, table);
      }
      if (method === 'POST' && (action === 'upsert' || action === 'insert')) {
        sec.authorize('inventory:write');
        const res = await handleUpsert(request, env, table);
        if (res.status < 400) await sec.logAudit('UPSERT', table, null, { path });
        return res;
      }
      if (method === 'POST' && action === 'update') {
        sec.authorize('inventory:write');
        const res = await handleUpdate(request, env, table);
        if (res.status < 400) await sec.logAudit('UPDATE', table, null, { path });
        return res;
      }
      if (method === 'POST' && action === 'delete') {
        sec.authorize('inventory:write');
        const res = await handleDelete(request, env, table);
        if (res.status < 400) await sec.logAudit('DELETE', table, null, { path });
        return res;
      }
    } catch (e) {
      return err(e.message, 403);
    }
  }

  return err('مسیر پیدا نشد: ' + path, 404);
}

// ═══════════════════════════════════════════════════════════
// Entry
// ═══════════════════════════════════════════════════════════
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    setCurrentOrigin(request);
    try {
      if (url.pathname.startsWith('/api/')) {
        return await handleApi(request, env);
      }
      const path = url.pathname;
      if (path.endsWith('.html') || path.endsWith('.js') || path.endsWith('.css') ||
          path === '/' || path.endsWith('/')) {
        const assetResponse = await env.ASSETS.fetch(request);
        const headers = new Headers(assetResponse.headers);
        headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        headers.set('Pragma', 'no-cache');
        headers.set('Expires', '0');
        return new Response(assetResponse.body, {
          status: assetResponse.status,
          statusText: assetResponse.statusText,
          headers
        });
      }
      return await env.ASSETS.fetch(request);
    } catch (e) {
      console.error('Worker error:', e);
      return json({ error: e.message || 'خطای سرور' }, 500);
    }
  },

  // ═══════════════════════════════════════════════════════════
  // Cron Trigger — بکاپ خودکار روزانه
  // 30 22 * * * UTC = 2:00 بامداد ایران
  // ═══════════════════════════════════════════════════════════
  async scheduled(event, env, ctx) {
    console.log('[cron] بکاپ تلگرام:', new Date().toISOString());
    ctx.waitUntil(
      sendTelegramBackup(env, true)
        .then(function(result) {
          console.log('[cron] نتیجه:', JSON.stringify(result));
        })
        .catch(function(err) {
          console.error('[cron] خطا:', err.message || err);
        })
    );
  }
};
