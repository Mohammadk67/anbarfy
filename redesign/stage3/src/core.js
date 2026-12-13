import { pageHtml, appCss, appJs, provinces, ASSET_VERSION } from './ui.js';
import { publicCatalog, resolveOnboarding, previewForFeatures, OnboardingValidationError } from './onboarding.js';
import { createInventory } from './inventory.js';
import { createPurchases } from './purchases.js';
import { createSales } from './sales.js';
import { createAi } from './ai.js';

const DAY = 86400000;
const enc = new TextEncoder();
const dec = new TextDecoder();

export class HttpError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

function b64url(bytes) {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(value) {
  const s = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
  const bin = atob(s); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function hex(bytes) { return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function sha256(value) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(String(value)))); }
function randomToken(bytes = 32) { const a = new Uint8Array(bytes); crypto.getRandomValues(a); return b64url(a); }
function uuid() { return crypto.randomUUID(); }
function stable(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
  return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + stable(value[k])).join(',') + '}';
}
function timingSafeEqual(a, b) {
  const x = enc.encode(String(a)), y = enc.encode(String(b));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}
export async function hashPassword(password, iterations = 100000) {
  if (!Number.isInteger(iterations) || iterations < 1000 || iterations > 100000) throw new Error('unsupported_pbkdf2_iterations');
  const salt = new Uint8Array(16); crypto.getRandomValues(salt);
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return `pbkdf2-sha256$${iterations}$${b64url(salt)}$${b64url(bits)}`;
}
export async function verifyPassword(password, stored) {
  try {
    const [algo, iterText, saltText, hashText] = String(stored).split('$');
    if (algo !== 'pbkdf2-sha256') return false;
    const iterations = Number(iterText); if (!Number.isInteger(iterations) || iterations < 1000 || iterations > 100000) return false;
    const salt = b64urlDecode(saltText);
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
    return timingSafeEqual(b64url(bits), hashText);
  } catch { return false; }
}

export function createSensitiveCipher(keyBase64) {
  if (!keyBase64) return { encrypt: async v => v, decrypt: async v => v, enabled: false };
  let keyPromise;
  const getKey = () => keyPromise ||= crypto.subtle.importKey('raw', b64urlDecode(keyBase64), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  return {
    enabled: true,
    async encrypt(value) {
      if (value == null || String(value).startsWith('enc:v1:')) return value;
      const iv = new Uint8Array(12); crypto.getRandomValues(iv);
      const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await getKey(), enc.encode(String(value)));
      return `enc:v1:${b64url(iv)}:${b64url(cipher)}`;
    },
    async decrypt(value) {
      if (value == null || !String(value).startsWith('enc:v1:')) return value;
      const [, , iv, cipher] = String(value).split(':');
      return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64urlDecode(iv) }, await getKey(), b64urlDecode(cipher)));
    }
  };
}

function normalizeDigits(value) {
  return String(value ?? '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
}
export function normalizePhone(value) {
  let v = normalizeDigits(value).replace(/[\s()-]/g, '');
  if (v.startsWith('0098')) v = '+98' + v.slice(4);
  else if (v.startsWith('98') && v.length === 12) v = '+' + v;
  else if (v.startsWith('0')) v = '+98' + v.slice(1);
  return /^\+989\d{9}$/.test(v) ? v : null;
}
function cleanText(value, min, max, label) {
  const v = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (v.length < min || v.length > max) throw new HttpError(400, 'validation', `${label} معتبر نیست`);
  return v;
}
function requireObject(body, allowed) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'validation', 'داده ارسالی معتبر نیست');
  for (const k of Object.keys(body)) if (!allowed.includes(k)) throw new HttpError(400, 'validation', `فیلد ناشناخته ارسال شده است: ${k}`);
}
function accessState(tenant, now) {
  if (!tenant) return 'expired';
  if (tenant.status === 'suspended') return 'suspended';
  if (tenant.status !== 'active' || tenant.access_until <= now) return 'expired';
  if (tenant.subscription_status === 'trial' && tenant.trial_ends_at > now) return 'trial';
  return 'active';
}
function accessLabel(state) { return ({ trial: 'دوره آزمایشی رایگان', active: 'فعال', expired: 'پایان‌یافته', suspended: 'تعلیق‌شده' })[state] || state; }
function publicOnboarding(row) {
  if (!row) return null;
  const features = JSON.parse(row.features_json);
  // Deliberately omit the internal archetype: ordinary users only see the
  // familiar trade and plain-Persian preview derived from stored features.
  return { tradeId: row.trade_id, tradeLabel: row.trade_label, answers: JSON.parse(row.answers_json), preview: previewForFeatures(features), status: row.status, completedAt: row.completed_at, updatedAt: row.updated_at, version: row.version };
}
function publicTenant(t, now) {
  const state = accessState(t, now);
  return { id: t.id, businessName: t.business_name, ownerName: t.owner_full_name, phone: t.contact_phone_e164, province: t.province, city: t.city, status: t.status, subscriptionStatus: t.subscription_status, accessState: state, accessLabel: accessLabel(state), trialStartedAt: t.trial_started_at, trialEndsAt: t.trial_ends_at, accessUntil: t.access_until, paidUntil: t.paid_until, createdAt: t.created_at };
}

export function createApp(options) {
  const rawDb = options.db;
  const nowFn = options.now || (() => Date.now());
  const passwordIterations = options.passwordIterations || 100000;
  let dummyHashPromise;
  const dummyHash = () => dummyHashPromise ||= hashPassword('dummy-password-for-timing', passwordIterations);
  const setupCodeHash = options.adminSetupCodeHash || '';
  const cipher = createSensitiveCipher(options.dataEncryptionKey || '');

  function headers(extra = {}) {
    return {
      'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
      'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY',
      'permissions-policy': 'camera=(self), microphone=(), geolocation=()',
      'strict-transport-security': 'max-age=31536000; includeSubDomains', 'cache-control': 'no-store', ...extra
    };
  }
  function json(data, status = 200, extra = {}) { return new Response(JSON.stringify(data), { status, headers: headers({ 'content-type': 'application/json; charset=utf-8', ...extra }) }); }
  function html(body, status = 200) { return new Response(body, { status, headers: headers({ 'content-type': 'text/html; charset=utf-8' }) }); }
  function cookie(name, value, maxAge) { return `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`; }
  function parseCookies(req) {
    const out = {};
    for (const part of (req.headers.get('cookie') || '').split(';')) { const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim(); }
    return out;
  }
  async function requestMeta(req) {
    const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const ua = req.headers.get('user-agent') || '';
    return { requestId: uuid(), ipHash: await sha256('ip:' + ip), userAgentHash: await sha256('ua:' + ua), ip };
  }
  async function readJson(req, maxLength = 32768) {
    const type = req.headers.get('content-type') || '';
    if (!type.toLowerCase().includes('application/json')) throw new HttpError(415, 'content_type', 'قالب داده معتبر نیست');
    const text = await req.text();
    if (text.length > maxLength) throw new HttpError(413, 'too_large', 'داده ارسالی بیش از حد بزرگ است');
    try { return text ? JSON.parse(text) : {}; } catch { throw new HttpError(400, 'validation', 'داده ارسالی معتبر نیست'); }
  }
  function checkOrigin(req, url) {
    const origin = req.headers.get('origin');
    if (origin && origin !== url.origin) throw new HttpError(403, 'origin', 'درخواست معتبر نیست');
  }
  // Scoped operation locks replace the former single global system_lock.
  // Read paths take no lock. Writes serialize only within their tenant /
  // registration / session scope, and the audit hash chain takes its own
  // lock only for the brief moment an audit row is actually inserted
  // (see the db wrapper below), never for a whole request, password check
  // or AI model call. A stale lease from an interrupted holder expires
  // and is taken over; busy is returned only for genuine same-scope
  // contention that outlasts the bounded wait.
  async function withScopedLock(scope, fn, { waitMs = 12000, leaseMs = 8000 } = {}) {
    const key = String(scope).slice(0, 180);
    const owner = randomToken(18); const deadline = Date.now() + waitMs;
    while (true) {
      const now = nowFn();
      try {
        const r = await rawDb.run(
          `INSERT INTO operation_locks(lock_key,owner,expires_at,updated_at) VALUES (?,?,?,?)
           ON CONFLICT(lock_key) DO UPDATE SET owner=excluded.owner,expires_at=excluded.expires_at,updated_at=excluded.updated_at
           WHERE operation_locks.owner IS NULL OR operation_locks.expires_at<=excluded.updated_at`,
          [key, owner, now + leaseMs, now]
        );
        if (r.changes === 1) break;
      } catch (err) {
        const msg = String(err?.message || err || '');
        if (!/SQLITE_BUSY|database is locked|D1_ERROR|overload/i.test(msg)) throw err;
      }
      if (Date.now() > deadline) throw new HttpError(503, 'busy', 'سامانه موقتاً مشغول است دوباره تلاش کنید');
      await new Promise(resolve => setTimeout(resolve, 30 + Math.floor(Math.random() * 45)));
    }
    try { return await fn(); }
    finally {
      try { await rawDb.run('UPDATE operation_locks SET owner=NULL,expires_at=0,updated_at=? WHERE lock_key=? AND owner=?', [nowFn(), key, owner]); }
      catch { /* lease expiry is the backstop if release itself fails */ }
    }
  }
  function withLock(scopeOrFn, maybeFn) {
    if (typeof scopeOrFn === 'function') return withScopedLock('legacy-write', scopeOrFn);
    return withScopedLock(scopeOrFn, maybeFn);
  }
  const isAuditInsert = sql => /^\s*INSERT INTO audit_events\(/i.test(String(sql));
  async function prepareAuditParams(params, prevHash) {
    const out = [...params];
    const row = { id:out[0],tenant_id:out[1],actor_type:out[2],actor_user_id:out[3],platform_admin_id:out[4],
      action:out[5],result:out[6],entity_type:out[7],entity_id:out[8],before_json:out[9],after_json:out[10],
      reason:out[11],ip_hash:out[12],user_agent_hash:out[13],request_id:out[14],prev_hash:prevHash,created_at:out[17] };
    out[15] = prevHash;
    out[16] = await sha256(prevHash + ':' + stable(row));
    return out;
  }
  // Audit-aware db wrapper: any run/batch containing an audit insert takes
  // the audit-chain lock only while recomputing prev/event hash from the
  // current chain head and executing that one write, so concurrent writers
  // in different tenants cannot fork the chain yet never block each
  // other's reads, logins or model calls.
  const db = {
    all: (sql, params = []) => rawDb.all(sql, params),
    first: (sql, params = []) => rawDb.first(sql, params),
    async run(sql, params = []) {
      if (!isAuditInsert(sql)) return rawDb.run(sql, params);
      return withScopedLock('audit-chain', async () => {
        const last = await rawDb.first('SELECT event_hash FROM audit_events ORDER BY seq DESC LIMIT 1');
        return rawDb.run(sql, await prepareAuditParams(params, last?.event_hash || 'GENESIS'));
      }, { waitMs: 12000, leaseMs: 5000 });
    },
    async batch(statements) {
      if (!statements.some(st => isAuditInsert(st.sql))) return rawDb.batch(statements);
      return withScopedLock('audit-chain', async () => {
        const last = await rawDb.first('SELECT event_hash FROM audit_events ORDER BY seq DESC LIMIT 1');
        let prev = last?.event_hash || 'GENESIS';
        const prepared = [];
        for (const st of statements) {
          if (isAuditInsert(st.sql)) {
            const params = await prepareAuditParams(st.params || [], prev);
            prev = params[16];
            prepared.push({ ...st, params });
          } else prepared.push(st);
        }
        return rawDb.batch(prepared);
      }, { waitMs: 12000, leaseMs: 5000 });
    }
  };
  async function auditStatement(meta, event) {
    const prevHash = 'GENESIS'; // placeholder; db wrapper recomputes under the audit-chain lock at insert time
    const row = {
      id: uuid(), tenant_id: event.tenantId || null, actor_type: event.actorType || 'anonymous',
      actor_user_id: event.actorUserId || null, platform_admin_id: event.platformAdminId || null,
      action: event.action, result: event.result || 'success', entity_type: event.entityType,
      entity_id: event.entityId || null, before_json: event.before ? stable(event.before) : null,
      after_json: event.after ? stable(event.after) : null, reason: event.reason || null,
      ip_hash: meta.ipHash, user_agent_hash: meta.userAgentHash, request_id: meta.requestId,
      prev_hash: prevHash, created_at: nowFn()
    };
    row.event_hash = await sha256(prevHash + ':' + stable(row));
    return { sql: `INSERT INTO audit_events(id,tenant_id,actor_type,actor_user_id,platform_admin_id,action,result,entity_type,entity_id,before_json,after_json,reason,ip_hash,user_agent_hash,request_id,prev_hash,event_hash,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      params: [row.id,row.tenant_id,row.actor_type,row.actor_user_id,row.platform_admin_id,row.action,row.result,row.entity_type,row.entity_id,row.before_json,row.after_json,row.reason,row.ip_hash,row.user_agent_hash,row.request_id,row.prev_hash,row.event_hash,row.created_at] };
  }
  async function audit(meta, event) { const s = await auditStatement(meta, event); await db.run(s.sql, s.params); }
  async function rateLimit(meta, action, identifier, limit, windowMs) {
    // Single atomic upsert: no lock needed and concurrent attempts cannot
    // lose increments. Denied attempts keep counting within the window
    // but never extend it.
    const now = nowFn(); const key = await sha256(`${action}:${meta.ipHash}:${identifier}`);
    await db.run(`INSERT INTO rate_limits(rate_key,window_started_at,attempt_count,updated_at) VALUES (?,?,1,?)
      ON CONFLICT(rate_key) DO UPDATE SET
        window_started_at=CASE WHEN ?-window_started_at>=? THEN excluded.window_started_at ELSE window_started_at END,
        attempt_count=CASE WHEN ?-window_started_at>=? THEN 1 ELSE attempt_count+1 END,
        updated_at=excluded.updated_at`, [key, now, now, now, windowMs, now, windowMs]);
    const row = await db.first('SELECT attempt_count FROM rate_limits WHERE rate_key=?', [key]);
    if (Number(row?.attempt_count || 0) > limit) throw new HttpError(429, 'rate_limited', 'تلاش‌های زیادی انجام شده است مدتی بعد دوباره تلاش کنید');
  }
  async function createSession(meta, kind, tenantId, userId, adminId) {
    const now = nowFn(); const token = randomToken(32); const csrf = randomToken(24);
    const maxAge = kind === 'admin' ? 8 * 3600 : 7 * 24 * 3600;
    const stmt = { sql: `INSERT INTO sessions(id,tenant_id,user_id,platform_admin_id,token_hash,csrf_hash,ip_hash,user_agent_hash,created_at,last_seen_at,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      params: [uuid(), tenantId || null, userId || null, adminId || null, await sha256(token), await sha256(csrf), meta.ipHash, meta.userAgentHash, now, now, now + maxAge * 1000] };
    return { token, csrf, maxAge, stmt };
  }
  async function getSession(req, kind) {
    const cookies = parseCookies(req); const token = cookies[kind === 'admin' ? 'anbar_admin_session' : 'anbar_session'];
    if (!token) return null;
    const row = await db.first(`SELECT s.*, t.business_name,t.owner_full_name,t.contact_phone_e164,t.province,t.city,t.address,t.postal_code,t.status AS tenant_status,t.subscription_status,t.trial_started_at,t.trial_ends_at,t.access_until,t.paid_until,t.created_at AS tenant_created_at,
      u.display_name AS user_display_name,u.user_kind,u.status AS user_status,pa.display_name AS admin_display_name,pa.status AS admin_status,
      ai.identifier_normalized AS admin_username
      FROM sessions s LEFT JOIN tenants t ON t.id=s.tenant_id LEFT JOIN users u ON u.tenant_id=s.tenant_id AND u.id=s.user_id
      LEFT JOIN platform_admins pa ON pa.id=s.platform_admin_id LEFT JOIN auth_identities ai ON ai.platform_admin_id=s.platform_admin_id
      WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>?`, [await sha256(token), nowFn()]);
    if (!row) return null;
    if (kind === 'admin' && !row.platform_admin_id) return null;
    if (kind === 'customer' && !row.tenant_id) return null;
    return row;
  }
  async function requireCsrf(req, session) {
    const token = req.headers.get('x-csrf-token') || '';
    if (!token || !timingSafeEqual(await sha256(token), session.csrf_hash)) throw new HttpError(403, 'csrf', 'درخواست معتبر نیست صفحه را تازه کنید');
  }
  function tenantFromSession(s) {
    return { id: s.tenant_id, business_name: s.business_name, owner_full_name: s.owner_full_name, contact_phone_e164: s.contact_phone_e164, province: s.province, city: s.city, address: s.address, postal_code: s.postal_code, status: s.tenant_status, subscription_status: s.subscription_status, trial_started_at: s.trial_started_at, trial_ends_at: s.trial_ends_at, access_until: s.access_until, paid_until: s.paid_until, created_at: s.tenant_created_at };
  }
  async function requireCustomer(req, meta, checkCsrf = false) {
    const s = await getSession(req, 'customer');
    if (!s) throw new HttpError(401, 'unauthorized', 'برای ادامه وارد شوید');
    if (checkCsrf) await requireCsrf(req, s);
    const tenant = tenantFromSession(s); const state = accessState(tenant, nowFn());
    if (s.user_status !== 'active' || state === 'suspended' || state === 'expired') {
      await db.run('UPDATE sessions SET revoked_at=?,revoke_reason=? WHERE id=? AND revoked_at IS NULL', [nowFn(), state, s.id]);
      await audit(meta, { tenantId: s.tenant_id, actorType: s.user_kind, actorUserId: s.user_id, action: 'customer.access_denied', result: 'denied', entityType: 'tenant', entityId: s.tenant_id, after: { accessState: state } });
      throw new HttpError(403, 'access_closed', state === 'suspended' ? 'دسترسی کسب‌وکار تعلیق شده است' : 'دوره دسترسی پایان یافته است');
    }
    return { session: s, tenant, state };
  }
  async function requireAdmin(req, checkCsrf = false) {
    const s = await getSession(req, 'admin');
    if (!s || s.admin_status !== 'active') throw new HttpError(401, 'unauthorized', 'ورود مدیر کل لازم است');
    if (checkCsrf) await requireCsrf(req, s);
    return s;
  }

  function csvCell(value) {
    let text = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  function csvResponse(filename, columns, rows) {
    const body = '\ufeff' + [columns, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
    return new Response(body, { headers: headers({ 'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${filename}"`, 'cache-control': 'no-store' }) });
  }
  async function adminTenantRows(where, params) {
    return db.all(`SELECT t.*,u.id AS owner_id,u.display_name AS owner_display_name,u.status AS owner_status,u.last_login_at AS owner_last_login_at,
      o.trade_id AS onboarding_trade_id,o.trade_label AS onboarding_trade_label,o.archetype AS onboarding_archetype,o.answers_json AS onboarding_answers_json,o.features_json AS onboarding_features_json,o.status AS onboarding_status,o.completed_at AS onboarding_completed_at,o.updated_at AS onboarding_updated_at,
      r.status AS registration_status,r.created_at AS registration_created_at,r.reviewed_at AS registration_reviewed_at,
      (SELECT COUNT(*) FROM sessions s WHERE s.tenant_id=t.id AND s.revoked_at IS NULL AND s.expires_at>?) active_sessions,
      (SELECT MAX(s.last_seen_at) FROM sessions s WHERE s.tenant_id=t.id) last_session_seen_at,
      (SELECT MAX(a.created_at) FROM audit_events a WHERE a.tenant_id=t.id) last_activity_at,
      (SELECT COUNT(*) FROM users uu WHERE uu.tenant_id=t.id AND uu.deleted_at IS NULL) user_count,
      (SELECT COUNT(*) FROM products p WHERE p.tenant_id=t.id AND p.status='active') active_products,
      (SELECT COUNT(*) FROM products p WHERE p.tenant_id=t.id AND p.status='paused') paused_products,
      (SELECT COUNT(*) FROM products p WHERE p.tenant_id=t.id AND p.status='archived') archived_products,
      (SELECT COUNT(*) FROM categories c WHERE c.tenant_id=t.id AND c.status='active') active_categories,
      (SELECT COUNT(*) FROM warehouses w WHERE w.tenant_id=t.id AND w.status='active') active_warehouses,
      (SELECT COUNT(*) FROM products p WHERE p.tenant_id=t.id AND p.status='active' AND COALESCE((SELECT SUM(b.qty_milli) FROM stock_balances b WHERE b.tenant_id=p.tenant_id AND b.product_id=p.id),0) <= p.low_stock_threshold_milli) low_stock_items,
      (SELECT MAX(m.created_at) FROM stock_movements m WHERE m.tenant_id=t.id) last_movement_at,
      (SELECT m.movement_type FROM stock_movements m WHERE m.tenant_id=t.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) last_movement_type,
      (SELECT p.name FROM stock_movements m JOIN products p ON p.tenant_id=m.tenant_id AND p.id=m.product_id WHERE m.tenant_id=t.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) last_movement_product
      FROM tenants t
      LEFT JOIN users u ON u.tenant_id=t.id AND u.user_kind='owner' AND u.deleted_at IS NULL
      LEFT JOIN tenant_onboarding o ON o.tenant_id=t.id
      LEFT JOIN registration_requests r ON r.id=t.created_from_registration_id
      WHERE ${where} ORDER BY t.created_at DESC LIMIT 500`, [nowFn(), ...params]);
  }
  function mapAdminTenant(r) {
    return { ...publicTenant(r, nowFn()), ownerId: r.owner_id, ownerStatus: r.owner_status, ownerLastLoginAt: r.owner_last_login_at,
      onboardingStatus: r.onboarding_status || 'incomplete', tradeId: r.onboarding_trade_id, tradeLabel: r.onboarding_trade_label,
      onboardingCompletedAt: r.onboarding_completed_at, onboardingUpdatedAt: r.onboarding_updated_at,
      registrationStatus: r.registration_status, registrationCreatedAt: r.registration_created_at, registrationReviewedAt: r.registration_reviewed_at,
      suspensionReason: r.suspension_reason, suspendedAt: r.suspended_at, planCode: r.plan_code,
      activeSessions: Number(r.active_sessions || 0), lastSessionSeenAt: r.last_session_seen_at, lastActivityAt: r.last_activity_at,
      userCount: Number(r.user_count || 0),
      inventory: { activeProducts: Number(r.active_products || 0), pausedProducts: Number(r.paused_products || 0), archivedProducts: Number(r.archived_products || 0), activeCategories: Number(r.active_categories || 0), activeWarehouses: Number(r.active_warehouses || 0), lowStockItems: Number(r.low_stock_items || 0), lastMovementAt: r.last_movement_at, lastMovementType: r.last_movement_type, lastMovementProduct: r.last_movement_product } };
  }

  const inventory = createInventory({ db, HttpError, requireCustomer, withLock, auditStatement,
    readJson, readJsonLarge: req => readJson(req, 524288), requireObject, cleanText, normalizeDigits, uuid, nowFn, json, headers });
  const purchases = createPurchases({ db, HttpError, requireCustomer, withLock, auditStatement,
    readJson, requireObject, cleanText, normalizeDigits, uuid, nowFn, json });
  const sales = createSales({ db, HttpError, requireCustomer, withLock, auditStatement,
    readJson, readJsonLarge: req => readJson(req, 524288), requireObject, cleanText, normalizeDigits, uuid, nowFn, json,
    cipher, fetchFn: options.fetchFn || ((...a) => globalThis.fetch(...a)) });
  const ai = createAi({ db, HttpError, requireCustomer, withLock, auditStatement, audit,
    readJson, requireObject, uuid, nowFn, json, accessState, sha256, stable, ai: options.ai || null });

  async function getOnboarding(tenantId) {
    return db.first('SELECT * FROM tenant_onboarding WHERE tenant_id=?', [tenantId]);
  }
  function requireOwner(session) {
    if (session.user_kind !== 'owner') throw new HttpError(403, 'owner_only', 'فقط مالک کسب‌وکار می‌تواند راه‌اندازی را تغییر دهد');
  }
  function resolveOr400(body) {
    try { return resolveOnboarding(body); }
    catch (e) {
      if (e instanceof OnboardingValidationError) throw new HttpError(400, 'validation', e.message);
      throw e;
    }
  }

  async function handle(req) {
    const url = new URL(req.url); const path = url.pathname; const meta = await requestMeta(req);
    if (req.method === 'GET' && pageHtml(path)) return html(pageHtml(path));
    if (req.method === 'GET' && path === '/assets/app.css') return new Response(appCss, { headers: headers({ 'content-type': 'text/css; charset=utf-8', 'cache-control': 'no-store' }) });
    if (req.method === 'GET' && path === '/assets/app.js') return new Response(appJs, { headers: headers({ 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' }) });
    if (req.method === 'GET' && (path === '/assets/vazirmatn-arabic.woff2' || path === '/assets/vazirmatn-latin.woff2')) {
      const key = path.includes('arabic') ? 'vazirmatn-arabic.woff2' : 'vazirmatn-latin.woff2';
      const bytes = options.fontAssets ? await options.fontAssets.get(key) : null;
      if (!bytes) throw new HttpError(404, 'not_found', 'فونت پیدا نشد');
      return new Response(bytes, { headers: headers({ 'content-type': 'font/woff2', 'cache-control': 'public,max-age=31536000,immutable' }) });
    }
    if (req.method === 'GET' && path === '/healthz') return json({ ok: true, stage: 5, environment: options.environment || 'staging' });
    if (!path.startsWith('/api/')) throw new HttpError(404, 'not_found', 'صفحه پیدا نشد');
    if (req.method !== 'GET') checkOrigin(req, url);

    if (req.method === 'POST' && path === '/api/register') {
      const body = await readJson(req); requireObject(body, ['fullName','phone','businessName','province','city','address','postalCode','password']);
      const fullName = cleanText(body.fullName, 2, 120, 'نام'); const businessName = cleanText(body.businessName, 2, 160, 'نام کسب‌وکار');
      const province = cleanText(body.province, 2, 80, 'استان'); if (!provinces.includes(province)) throw new HttpError(400, 'validation', 'استان معتبر نیست');
      const city = cleanText(body.city, 2, 80, 'شهر'); const address = cleanText(body.address, 5, 500, 'نشانی');
      const postalCode = normalizeDigits(body.postalCode).replace(/\D/g, ''); if (!/^\d{10}$/.test(postalCode)) throw new HttpError(400, 'validation', 'کد پستی باید ده رقم باشد');
      const phone = normalizePhone(body.phone); if (!phone) throw new HttpError(400, 'validation', 'شماره تماس معتبر نیست');
      const password = String(body.password ?? ''); if (password.length < 10 || password.length > 128) throw new HttpError(400, 'validation', 'رمز عبور باید دست‌کم ده نویسه باشد');
      const passwordHash = await hashPassword(password, passwordIterations);
      await rateLimit(meta, 'register', phone, 8, 3600000);
      return withLock(`register:${phone}`, async () => {
        const existing = await db.first(`SELECT id FROM registration_requests WHERE phone_e164=? AND status='pending' UNION ALL SELECT id FROM auth_identities WHERE identity_type='phone' AND identifier_normalized=? LIMIT 1`, [phone, phone]);
        if (existing) {
          await audit(meta, { action: 'registration.create', result: 'denied', entityType: 'registration', after: { phoneLast4: phone.slice(-4), reason: 'duplicate' } });
          throw new HttpError(409, 'duplicate', 'برای این شماره درخواست یا حساب دیگری ثبت شده است');
        }
        const id = uuid(); const now = nowFn();
        const stmt = { sql: `INSERT INTO registration_requests(id,full_name,phone_e164,business_name,province,city,address,postal_code,password_hash,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,'pending',?,?)`,
          params: [id, fullName, phone, businessName, province, city, await cipher.encrypt(address), await cipher.encrypt(postalCode), passwordHash, now, now] };
        const auditStmt = await auditStatement(meta, { action: 'registration.create', entityType: 'registration', entityId: id, after: { status: 'pending', businessName, phoneLast4: phone.slice(-4), province, city } });
        await db.batch([stmt, auditStmt]);
        return json({ ok: true, registrationId: id, status: 'pending', message: 'درخواست ثبت شد و پس از تأیید مدیر فعال می‌شود' }, 201);
      });
    }

    if (req.method === 'POST' && path === '/api/login') {
      const body = await readJson(req); requireObject(body, ['phone','password']);
      const phone = normalizePhone(body.phone); const password = String(body.password ?? '');
      if (!phone || !password) throw new HttpError(401, 'invalid_credentials', 'شماره یا رمز عبور درست نیست');
      {
        await rateLimit(meta, 'customer-login', phone, 10, 900000);
        const row = await db.first(`SELECT ai.*,t.*,t.id AS tenant_pk,u.id AS owner_id,u.display_name,u.status AS user_status FROM auth_identities ai JOIN tenants t ON t.id=ai.tenant_id JOIN users u ON u.tenant_id=ai.tenant_id AND u.id=ai.user_id WHERE ai.identity_type='phone' AND ai.identifier_normalized=?`, [phone]);
        const ok = row ? await verifyPassword(password, row.password_hash) : await verifyPassword(password, await dummyHash());
        if (!row || !ok) {
          await audit(meta, { tenantId: row?.tenant_pk || null, actorType: 'anonymous', action: 'customer.login', result: 'failure', entityType: 'auth_identity', after: { phoneLast4: phone.slice(-4) } });
          throw new HttpError(401, 'invalid_credentials', 'شماره یا رمز عبور درست نیست');
        }
        const tenant = { ...row, id: row.tenant_pk }; const state = accessState(tenant, nowFn());
        if (row.user_status !== 'active' || state === 'suspended' || state === 'expired') {
          await audit(meta, { tenantId: tenant.id, actorType: 'owner', actorUserId: row.owner_id, action: 'customer.login', result: 'denied', entityType: 'tenant', entityId: tenant.id, after: { accessState: state } });
          throw new HttpError(403, 'access_closed', state === 'suspended' ? 'دسترسی کسب‌وکار تعلیق شده است' : 'دوره دسترسی پایان یافته است');
        }
        const session = await createSession(meta, 'customer', tenant.id, row.owner_id, null);
        const auditStmt = await auditStatement(meta, { tenantId: tenant.id, actorType: 'owner', actorUserId: row.owner_id, action: 'customer.login', entityType: 'session', after: { accessState: state } });
        await db.batch([session.stmt, { sql: 'UPDATE users SET last_login_at=?,updated_at=? WHERE tenant_id=? AND id=?', params: [nowFn(), nowFn(), tenant.id, row.owner_id] }, auditStmt]);
        const onboarding = publicOnboarding(await getOnboarding(tenant.id));
        return json({ ok: true, csrfToken: session.csrf, account: publicTenant(tenant, nowFn()), onboarding, onboardingCompleted: Boolean(onboarding), nextPath: '/app' }, 200, { 'set-cookie': cookie('anbar_session', session.token, session.maxAge) });
      }
    }

    if (req.method === 'POST' && path === '/api/logout') {
      const { session } = await requireCustomer(req, meta, true);
      {
        const auditStmt = await auditStatement(meta, { tenantId: session.tenant_id, actorType: session.user_kind, actorUserId: session.user_id, action: 'customer.logout', entityType: 'session', entityId: session.id });
        await db.batch([{ sql: 'UPDATE sessions SET revoked_at=?,revoke_reason=? WHERE id=?', params: [nowFn(), 'logout', session.id] }, auditStmt]);
        return json({ ok: true }, 200, { 'set-cookie': cookie('anbar_session', '', 0) });
      }
    }

    if (req.method === 'GET' && path === '/api/me') {
      const { session, tenant } = await requireCustomer(req, meta);
      return withLock(`session:${session.id}`, async () => {
        const csrf = randomToken(24);
        const auditStmt = await auditStatement(meta, { tenantId: tenant.id, actorType: session.user_kind, actorUserId: session.user_id, action: 'customer.account_view', entityType: 'tenant', entityId: tenant.id });
        await db.batch([{ sql: 'UPDATE sessions SET csrf_hash=?,last_seen_at=? WHERE id=?', params: [await sha256(csrf), nowFn(), session.id] }, auditStmt]);
        const onboarding = publicOnboarding(await getOnboarding(tenant.id));
        return json({ ok: true, csrfToken: csrf, account: { ...publicTenant(tenant, nowFn()), ownerName: session.user_display_name, address: await cipher.decrypt(tenant.address), postalCode: await cipher.decrypt(tenant.postal_code) }, onboarding, onboardingCompleted: Boolean(onboarding) });
      });
    }

    if (req.method === 'GET' && path === '/api/onboarding/catalog') {
      const { session } = await requireCustomer(req, meta); requireOwner(session);
      return json({ ok: true, catalog: publicCatalog() });
    }
    if (req.method === 'GET' && path === '/api/onboarding') {
      const { session, tenant } = await requireCustomer(req, meta); requireOwner(session);
      const onboarding = publicOnboarding(await getOnboarding(tenant.id));
      return json({ ok: true, onboarding, onboardingCompleted: Boolean(onboarding) });
    }
    if (req.method === 'POST' && path === '/api/onboarding/preview') {
      const { session } = await requireCustomer(req, meta, true); requireOwner(session);
      const resolved = resolveOr400(await readJson(req));
      return json({ ok: true, onboarding: { tradeId: resolved.tradeId, tradeLabel: resolved.tradeLabel, answers: resolved.answers, preview: resolved.preview } });
    }
    if (req.method === 'PUT' && path === '/api/onboarding') {
      const { session, tenant } = await requireCustomer(req, meta, true); requireOwner(session);
      const resolved = resolveOr400(await readJson(req));
      return withLock(`tenant:${tenant.id}`, async () => {
        const beforeRow = await getOnboarding(tenant.id);
        const before = beforeRow ? { tradeId: beforeRow.trade_id, tradeLabel: beforeRow.trade_label, answers: JSON.parse(beforeRow.answers_json), archetype: beforeRow.archetype, labels: JSON.parse(beforeRow.labels_json), features: JSON.parse(beforeRow.features_json), version: beforeRow.version } : null;
        const now = nowFn();
        const after = { tradeId: resolved.tradeId, tradeLabel: resolved.tradeLabel, answers: resolved.answers, archetype: resolved.archetype, labels: resolved.labels, features: resolved.features, version: beforeRow ? beforeRow.version + 1 : 1 };
        const auditStmt = await auditStatement(meta, { tenantId: tenant.id, actorType: 'owner', actorUserId: session.user_id, action: beforeRow ? 'onboarding.update' : 'onboarding.complete', entityType: 'tenant_onboarding', entityId: tenant.id, before, after });
        await db.batch([
          { sql: `INSERT INTO tenant_onboarding(tenant_id,trade_id,trade_label,answers_json,archetype,labels_json,features_json,status,completed_at,created_at,updated_at,version) VALUES (?,?,?,?,?,?,?,'complete',?,?,?,1)
                  ON CONFLICT(tenant_id) DO UPDATE SET trade_id=excluded.trade_id,trade_label=excluded.trade_label,answers_json=excluded.answers_json,archetype=excluded.archetype,labels_json=excluded.labels_json,features_json=excluded.features_json,status='complete',updated_at=excluded.updated_at,version=tenant_onboarding.version+1`,
            params: [tenant.id, resolved.tradeId, resolved.tradeLabel, stable(resolved.answers), resolved.archetype, stable(resolved.labels), stable(resolved.features), now, now, now] },
          auditStmt
        ]);
        const onboarding = publicOnboarding(await getOnboarding(tenant.id));
        return json({ ok: true, onboarding, onboardingCompleted: true, message: beforeRow ? 'راه‌اندازی به‌روز شد' : 'راه‌اندازی کامل شد' });
      });
    }

    const aiResponse = await ai.handleCustomer(req, url, meta);
    if (aiResponse) return aiResponse;
    const inventoryResponse = await inventory.handle(req, url, meta);
    if (inventoryResponse) return inventoryResponse;
    const purchasesResponse = await purchases.handle(req, url, meta);
    if (purchasesResponse) return purchasesResponse;
    const salesResponse = await sales.handle(req, url, meta);
    if (salesResponse) return salesResponse;

    const businessMatch = path.match(/^\/api\/businesses\/([^/]+)$/);
    if (req.method === 'GET' && businessMatch) {
      const { session, tenant } = await requireCustomer(req, meta);
      if (decodeURIComponent(businessMatch[1]) !== tenant.id) {
        await audit(meta, { tenantId: tenant.id, actorType: session.user_kind, actorUserId: session.user_id, action: 'customer.business_view', result: 'denied', entityType: 'tenant', entityId: decodeURIComponent(businessMatch[1]) });
        throw new HttpError(404, 'not_found', 'کسب‌وکار پیدا نشد');
      }
      await audit(meta, { tenantId: tenant.id, actorType: session.user_kind, actorUserId: session.user_id, action: 'customer.business_view', entityType: 'tenant', entityId: tenant.id });
      return json({ ok: true, business: publicTenant(tenant, nowFn()) });
    }

    if (req.method === 'GET' && path === '/api/admin/setup-status') {
      const row = await db.first('SELECT COUNT(*) AS c FROM platform_admins');
      return json({ ok: true, setupRequired: Number(row.c) === 0, setupConfigured: Boolean(setupCodeHash) });
    }

    if (req.method === 'POST' && path === '/api/admin/setup') {
      const body = await readJson(req); requireObject(body, ['displayName','username','setupCode','password']);
      const displayName = cleanText(body.displayName, 2, 120, 'نام مدیر');
      const username = String(body.username ?? '').trim().toLowerCase();
      if (!/^[a-z0-9._-]{3,40}$/.test(username)) throw new HttpError(400, 'validation', 'نام کاربری باید سه تا چهل نویسه انگلیسی، عدد، نقطه، خط تیره یا زیرخط باشد');
      const password = String(body.password ?? ''); if (password.length < 12 || password.length > 128) throw new HttpError(400, 'validation', 'رمز مدیر باید دست‌کم دوازده نویسه باشد');
      await rateLimit(meta, 'admin-setup', username, 5, 3600000);
      return withLock('admin-setup', async () => {
        const count = await db.first('SELECT COUNT(*) AS c FROM platform_admins');
        if (Number(count.c) > 0) throw new HttpError(409, 'setup_done', 'مدیر کل قبلاً ساخته شده است');
        if (!setupCodeHash || !timingSafeEqual(await sha256(String(body.setupCode ?? '')), setupCodeHash)) {
          await audit(meta, { action: 'admin.setup', result: 'denied', entityType: 'platform_admin', after: { username } });
          throw new HttpError(403, 'setup_code', 'کد راه‌اندازی درست نیست');
        }
        const adminId = uuid(); const now = nowFn(); const passwordHash = await hashPassword(password, passwordIterations);
        const session = await createSession(meta, 'admin', null, null, adminId);
        const auditStmt = await auditStatement(meta, { actorType: 'platform_admin', platformAdminId: adminId, action: 'admin.setup', entityType: 'platform_admin', entityId: adminId, after: { username, displayName } });
        await db.batch([
          { sql: 'INSERT INTO platform_admins(id,display_name,status,created_at,updated_at) VALUES (?,?,?,?,?)', params: [adminId, displayName, 'active', now, now] },
          { sql: `INSERT INTO auth_identities(id,platform_admin_id,identity_type,identifier_normalized,password_hash,password_changed_at,created_at,updated_at) VALUES (?,?, 'username',?,?,?,?,?)`, params: [uuid(), adminId, username, passwordHash, now, now, now] },
          session.stmt, auditStmt
        ]);
        return json({ ok: true, csrfToken: session.csrf, admin: { id: adminId, displayName, username } }, 201, { 'set-cookie': cookie('anbar_admin_session', session.token, session.maxAge) });
      });
    }

    if (req.method === 'POST' && path === '/api/admin/login') {
      const body = await readJson(req); requireObject(body, ['username','password']);
      const username = String(body.username ?? '').trim().toLowerCase(); const password = String(body.password ?? '');
      {
        await rateLimit(meta, 'admin-login', username, 8, 900000);
        const row = await db.first(`SELECT ai.*,pa.display_name,pa.status AS admin_status FROM auth_identities ai JOIN platform_admins pa ON pa.id=ai.platform_admin_id WHERE ai.identity_type='username' AND ai.identifier_normalized=?`, [username]);
        const ok = row ? await verifyPassword(password, row.password_hash) : await verifyPassword(password, await dummyHash());
        if (!row || !ok || row.admin_status !== 'active') {
          await audit(meta, { actorType: 'anonymous', platformAdminId: row?.platform_admin_id || null, action: 'admin.login', result: 'failure', entityType: 'platform_admin', entityId: row?.platform_admin_id || null, after: { username } });
          throw new HttpError(401, 'invalid_credentials', 'نام کاربری یا رمز عبور درست نیست');
        }
        const session = await createSession(meta, 'admin', null, null, row.platform_admin_id);
        const auditStmt = await auditStatement(meta, { actorType: 'platform_admin', platformAdminId: row.platform_admin_id, action: 'admin.login', entityType: 'session' });
        await db.batch([session.stmt, auditStmt]);
        return json({ ok: true, csrfToken: session.csrf, admin: { id: row.platform_admin_id, displayName: row.display_name, username } }, 200, { 'set-cookie': cookie('anbar_admin_session', session.token, session.maxAge) });
      }
    }

    if (path.startsWith('/api/admin/')) {
      const admin = await requireAdmin(req, req.method !== 'GET');
      if (req.method === 'GET' && path === '/api/admin/me') {
        return withLock(`session:${admin.id}`, async () => {
          const csrf = randomToken(24);
          const auditStmt = await auditStatement(meta, { actorType: 'platform_admin', platformAdminId: admin.platform_admin_id, action: 'admin.session_view', entityType: 'platform_admin', entityId: admin.platform_admin_id });
          await db.batch([{ sql: 'UPDATE sessions SET csrf_hash=?,last_seen_at=? WHERE id=?', params: [await sha256(csrf), nowFn(), admin.id] }, auditStmt]);
          return json({ ok: true, csrfToken: csrf, admin: { id: admin.platform_admin_id, displayName: admin.admin_display_name, username: admin.admin_username } });
        });
      }
      if (req.method === 'POST' && path === '/api/admin/logout') {
        {
          const auditStmt = await auditStatement(meta, { actorType: 'platform_admin', platformAdminId: admin.platform_admin_id, action: 'admin.logout', entityType: 'session', entityId: admin.id });
          await db.batch([{ sql: 'UPDATE sessions SET revoked_at=?,revoke_reason=? WHERE id=?', params: [nowFn(), 'logout', admin.id] }, auditStmt]);
          return json({ ok: true }, 200, { 'set-cookie': cookie('anbar_admin_session', '', 0) });
        }
      }
      const aiAdminResponse = await ai.handleAdmin(req, url, meta, admin);
      if (aiAdminResponse) return aiAdminResponse;
      if (req.method === 'GET' && path === '/api/admin/overview') {
        {
          await audit(meta, { actorType: 'platform_admin', platformAdminId: admin.platform_admin_id, action: 'admin.overview_view', entityType: 'platform' });
          const now = nowFn();
          const reg = await db.first(`SELECT
            SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) pending,
            SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) approved,
            SUM(CASE WHEN status='rejected' THEN 1 ELSE 0 END) rejected FROM registration_requests`);
          const tenants = await db.all('SELECT t.*, o.status onboarding_status FROM tenants t LEFT JOIN tenant_onboarding o ON o.tenant_id=t.id');
          const byAccess = { trial: 0, active: 0, expired: 0, suspended: 0 };
          let expiringSoon = 0, incompleteOnboarding = 0;
          for (const t of tenants) {
            const state = accessState(t, now); byAccess[state] = (byAccess[state] || 0) + 1;
            if (state !== 'suspended' && t.access_until > now && t.access_until <= now + 3 * DAY) expiringSoon++;
            if (!t.onboarding_status) incompleteOnboarding++;
          }
          const sessions = await db.first(`SELECT
            SUM(CASE WHEN tenant_id IS NOT NULL THEN 1 ELSE 0 END) customer_sessions,
            SUM(CASE WHEN platform_admin_id IS NOT NULL THEN 1 ELSE 0 END) admin_sessions
            FROM sessions WHERE revoked_at IS NULL AND expires_at>?`, [now]);
          const security = await db.first(`SELECT COUNT(*) c FROM audit_events WHERE result<>'success'`);
          return json({ ok: true, environment: options.environment || 'staging', stage: 5, assetVersion: ASSET_VERSION,
            registrations: { pending: Number(reg.pending || 0), approved: Number(reg.approved || 0), rejected: Number(reg.rejected || 0) },
            businesses: { total: tenants.length, byAccess, expiringSoon, incompleteOnboarding },
            sessions: { customer: Number(sessions.customer_sessions || 0), admin: Number(sessions.admin_sessions || 0) },
            securityEvents: Number(security.c || 0), ai: await ai.overviewSummary() });
        }
      }
      const tenantDetail = path.match(/^\/api\/admin\/tenants\/([^/]+)$/);
      if (req.method === 'GET' && tenantDetail) {
        const id = decodeURIComponent(tenantDetail[1]);
        {
          const rows = await adminTenantRows('t.id=?', [id]);
          if (!rows.length) throw new HttpError(404, 'not_found', 'کسب‌وکار پیدا نشد');
          const r = rows[0];
          const purchaseRow = await db.first(`SELECT
            (SELECT COUNT(*) FROM suppliers WHERE tenant_id=? AND status='active') active_suppliers,
            (SELECT COUNT(*) FROM suppliers WHERE tenant_id=? AND status='archived') archived_suppliers,
            (SELECT COALESCE(SUM(signed_amount_toman),0) FROM party_ledger_entries WHERE tenant_id=?) supplier_balance,
            (SELECT COUNT(*) FROM purchase_invoices WHERE tenant_id=? AND status='draft') draft_purchases,
            (SELECT COUNT(*) FROM purchase_invoices WHERE tenant_id=? AND status='finalized') finalized_purchases,
            (SELECT COALESCE(SUM(total_toman),0) FROM purchase_invoices WHERE tenant_id=? AND status='finalized') finalized_purchase_total,
            (SELECT COUNT(*) FROM purchase_returns WHERE tenant_id=? AND status='finalized') finalized_returns,
            (SELECT COALESCE(SUM(total_toman),0) FROM purchase_returns WHERE tenant_id=? AND status='finalized') finalized_return_total,
            (SELECT COALESCE(SUM(amount_toman),0) FROM supplier_payments WHERE tenant_id=? AND kind='payment' AND status='posted') supplier_payments_total,
            (SELECT MAX(invoice_date) FROM purchase_invoices WHERE tenant_id=? AND status='finalized') last_purchase_date`,
            [id,id,id,id,id,id,id,id,id,id]);
          const openRows = await db.all(`SELECT i.total_toman,
            COALESCE((SELECT SUM(a.amount_toman) FROM supplier_payment_allocations a WHERE a.tenant_id=i.tenant_id AND a.invoice_id=i.id AND a.status='active'),0) allocated,
            COALESCE((SELECT SUM(r.total_toman) FROM purchase_returns r WHERE r.tenant_id=i.tenant_id AND r.original_invoice_id=i.id AND r.status='finalized'),0) returned
            FROM purchase_invoices i WHERE i.tenant_id=? AND i.status='finalized'`, [id]);
          const openAmounts = openRows.map(x => Math.max(0, Number(x.total_toman) - Number(x.allocated) - Number(x.returned))).filter(x => x > 0);
          await audit(meta, { tenantId: id, actorType: 'platform_admin', platformAdminId: admin.platform_admin_id, action: 'admin.tenant_detail_view', entityType: 'tenant', entityId: id });
          return json({ ok: true, item: { ...mapAdminTenant(r), address: await cipher.decrypt(r.address), postalCode: await cipher.decrypt(r.postal_code),
            purchases: { activeSuppliers: Number(purchaseRow.active_suppliers), archivedSuppliers: Number(purchaseRow.archived_suppliers),
              supplierBalanceToman: Number(purchaseRow.supplier_balance), draftPurchases: Number(purchaseRow.draft_purchases),
              finalizedPurchases: Number(purchaseRow.finalized_purchases), finalizedPurchaseTotalToman: Number(purchaseRow.finalized_purchase_total),
              finalizedReturns: Number(purchaseRow.finalized_returns), finalizedReturnTotalToman: Number(purchaseRow.finalized_return_total),
              supplierPaymentsTotalToman: Number(purchaseRow.supplier_payments_total), openPurchaseInvoices: openAmounts.length,
              openPurchaseToman: openAmounts.reduce((sum, x) => sum + x, 0), lastPurchaseDate: purchaseRow.last_purchase_date },
            sales: await sales.tenantSummary(id),
            ai: await ai.tenantSummary(id),
            onboardingAnswers: r.onboarding_answers_json ? JSON.parse(r.onboarding_answers_json) : null,
            onboardingPreview: r.onboarding_features_json ? previewForFeatures(JSON.parse(r.onboarding_features_json)) : [] } });
        }
      }
      // Stage 5 management for one business: real sales, customer, receipt,
      // cheque, formal-invoice-header and delivery-queue data for the
      // super-admin. Read-only: the super-admin inspects and filters, the
      // business itself stays responsible for its own documents, so no
      // tenant business data is mutated from here. Audit stays separate.
      const tenantStage5 = path.match(/^\/api\/admin\/tenants\/([^/]+)\/stage5$/);
      if (req.method === 'GET' && tenantStage5) {
        const id = decodeURIComponent(tenantStage5[1]);
        const kind = url.searchParams.get('kind') || 'overview';
        if (!['overview','invoices','customers','receipts','cheques','settings','deliveries'].includes(kind)) throw new HttpError(400, 'validation', 'نوع مدیریت معتبر نیست');
        const q = (url.searchParams.get('q') || '').trim();
        const status = url.searchParams.get('status') || '';
        {
          const rows = await adminTenantRows('t.id=?', [id]);
          if (!rows.length) throw new HttpError(404, 'not_found', 'کسب‌وکار پیدا نشد');
          const r = rows[0];
          const hasSalesTables = await db.first(`SELECT name FROM sqlite_master WHERE type='table' AND name='customers'`);
          const summary = await sales.tenantSummary(id);
          const out = { summary, stage5Available: Boolean(hasSalesTables) };
          if (hasSalesTables) {
            const hasQ = (s) => !q || String(s || '').includes(q);
            if (kind === 'overview' || kind === 'invoices') {
              const inv = await db.all(`SELECT i.id,i.document_number,i.document_year,i.invoice_date,i.due_date,i.status,i.total_toman,i.seller_snapshot_json,
                c.name customer_name,
                COALESCE((SELECT SUM(a.amount_toman) FROM receipt_allocations a WHERE a.tenant_id=i.tenant_id AND a.invoice_id=i.id AND a.status='active'),0) allocated,
                COALESCE((SELECT SUM(rt.total_toman) FROM sales_returns rt WHERE rt.tenant_id=i.tenant_id AND rt.original_invoice_id=i.id AND rt.status='finalized'),0) returned
                FROM sales_invoices i JOIN customers c ON c.tenant_id=i.tenant_id AND c.id=i.customer_id
                WHERE i.tenant_id=? ORDER BY i.invoice_date DESC,i.created_at DESC LIMIT 50`, [id]);
              out.invoices = inv.filter(x => (!status || x.status === status) && (hasQ(x.customer_name) || hasQ(x.document_number)))
                .map(x => ({ id: x.id, documentNumber: x.document_number, documentYear: x.document_year, invoiceDate: x.invoice_date, dueDate: x.due_date, status: x.status, totalToman: Number(x.total_toman), openToman: x.status === 'finalized' ? Math.max(0, Number(x.total_toman) - Number(x.allocated) - Number(x.returned)) : 0, customerName: x.customer_name, sellerSnapshot: (() => { try { return x.seller_snapshot_json ? JSON.parse(x.seller_snapshot_json) : null; } catch { return null; } })() }));
            }
            if (kind === 'overview' || kind === 'customers') {
              const cust = await db.all(`SELECT c.id,c.name,c.phone,c.city,c.status,c.credit_limit_toman,
                COALESCE((SELECT SUM(l.signed_amount_toman) FROM customer_ledger_entries l WHERE l.tenant_id=c.tenant_id AND l.customer_id=c.id),0) balance_toman
                FROM customers c WHERE c.tenant_id=? ORDER BY c.status,c.name LIMIT 50`, [id]);
              out.customers = cust.filter(x => (!status || x.status === status) && (hasQ(x.name) || hasQ(x.phone) || hasQ(x.city)))
                .map(x => ({ id: x.id, name: x.name, phone: x.phone, city: x.city, status: x.status, balanceToman: Number(x.balance_toman), creditLimitToman: Number(x.credit_limit_toman) }));
            }
            if (kind === 'overview' || kind === 'receipts') {
              const rec = await db.all(`SELECT p.id,p.receipt_date,p.kind,p.status,p.amount_toman,p.method,p.reference,c.name customer_name
                FROM customer_receipts p JOIN customers c ON c.tenant_id=p.tenant_id AND c.id=p.customer_id
                WHERE p.tenant_id=? ORDER BY p.receipt_date DESC,p.created_at DESC LIMIT 50`, [id]);
              out.receipts = rec.filter(x => (!status || x.status === status) && (hasQ(x.customer_name) || hasQ(x.reference)))
                .map(x => ({ id: x.id, receiptDate: x.receipt_date, kind: x.kind, status: x.status, amountToman: Number(x.amount_toman), method: x.method, reference: x.reference, customerName: x.customer_name }));
            }
            if (kind === 'overview' || kind === 'cheques') {
              const chq = await db.all(`SELECT ch.id,ch.cheque_number,ch.bank_name,ch.due_date,ch.amount_toman,ch.status,c.name customer_name
                FROM cheques ch JOIN customers c ON c.tenant_id=ch.tenant_id AND c.id=ch.customer_id
                WHERE ch.tenant_id=? ORDER BY ch.due_date,ch.created_at LIMIT 50`, [id]);
              out.cheques = chq.filter(x => (!status || x.status === status) && (hasQ(x.customer_name) || hasQ(x.cheque_number)))
                .map(x => ({ id: x.id, chequeNumber: x.cheque_number, bankName: x.bank_name, dueDate: x.due_date, amountToman: Number(x.amount_toman), status: x.status, customerName: x.customer_name }));
            }
            if (kind === 'overview' || kind === 'settings') {
              const srow = await db.first('SELECT * FROM tenant_settings WHERE tenant_id=?', [id]);
              let s = {};
              try { s = srow && srow.settings_json ? JSON.parse(srow.settings_json) : {}; } catch { s = {}; }
              out.settings = { displayName: s.displayName || r.business_name, brandName: s.brandName || r.business_name, ownerName: s.ownerName || r.owner_full_name, phone: s.phone || r.contact_phone_e164, address: s.address || null, postalCode: s.postalCode || null, province: s.province || r.province, city: s.city || r.city, economicCode: s.economicCode || null, nationalId: s.nationalId || null, taxPercent: s.taxPercent ?? null, paymentTerms: s.paymentTerms || null, bankAccount: s.bankAccount || null, sheba: s.sheba || null, telegramChannel: s.telegramChannel || null, rubikaChannel: s.rubikaChannel || null, dailyReportEnabled: Boolean(s.dailyReportEnabled), dailyReportTime: s.dailyReportTime || '08:00', hasLogo: Boolean(srow && srow.logo_base64), logoByteSize: srow ? srow.logo_byte_size : null, configured: Boolean(srow && srow.settings_json && srow.settings_json !== '{}') };
            }
            if (kind === 'overview' || kind === 'deliveries') {
              const dq = await db.all(`SELECT kind,channel,status,COUNT(*) c FROM delivery_queue WHERE tenant_id=? GROUP BY kind,channel,status`, [id]);
              const recent = await db.all(`SELECT id,kind,channel,target,status,created_at FROM delivery_queue WHERE tenant_id=? ORDER BY created_at DESC LIMIT 10`, [id]);
              out.deliveries = { byStatus: dq.map(x => ({ kind: x.kind, channel: x.channel, status: x.status, count: Number(x.c) })), recent: recent.map(x => ({ id: x.id, kind: x.kind, channel: x.channel, target: x.target, status: x.status, createdAt: x.created_at })) };
              const rem = await db.first(`SELECT COUNT(*) c FROM sales_reminders WHERE tenant_id=? AND status='pending'`, [id]);
              out.pendingReminders = Number(rem ? rem.c : 0);
            }
          }
          await audit(meta, { tenantId: id, actorType: 'platform_admin', platformAdminId: admin.platform_admin_id, action: 'admin.tenant_stage5_view', entityType: 'tenant', entityId: id, after: { kind, q, status } });
          return json({ ok: true, tenant: { id, businessName: r.business_name }, ...out });
        }
      }
      if (req.method === 'GET' && path.startsWith('/api/admin/export/')) {
        const kind = path.slice('/api/admin/export/'.length);
        if (!['tenants.csv','registrations.csv','audit.csv'].includes(kind)) throw new HttpError(404, 'not_found', 'خروجی پیدا نشد');
        {
          await audit(meta, { actorType: 'platform_admin', platformAdminId: admin.platform_admin_id, action: 'admin.export', entityType: 'export', entityId: kind });
          if (kind === 'tenants.csv') {
            const rows = await adminTenantRows('1=1', []);
            const out = [];
            for (const r of rows) { const x = mapAdminTenant(r); out.push([x.id,x.businessName,x.ownerName,x.phone,x.province,x.city,await cipher.decrypt(r.address),await cipher.decrypt(r.postal_code),x.status,x.subscriptionStatus,x.accessState,x.tradeLabel||'',x.onboardingStatus,new Date(x.accessUntil).toISOString(),new Date(x.createdAt).toISOString()]); }
            return csvResponse('anbar-businesses.csv', ['id','business_name','owner_name','phone','province','city','address','postal_code','status','subscription_status','access_state','trade','onboarding_status','access_until','created_at'], out);
          }
          if (kind === 'registrations.csv') {
            const rows = await db.all('SELECT * FROM registration_requests ORDER BY created_at DESC LIMIT 1000');
            const out = [];
            for (const r of rows) out.push([r.id,r.business_name,r.full_name,r.phone_e164,r.province,r.city,await cipher.decrypt(r.address),await cipher.decrypt(r.postal_code),r.status,r.rejection_reason||'',new Date(r.created_at).toISOString(),r.reviewed_at?new Date(r.reviewed_at).toISOString():'']);
            return csvResponse('anbar-registrations.csv', ['id','business_name','full_name','phone','province','city','address','postal_code','status','rejection_reason','created_at','reviewed_at'], out);
          }
          const rows = await db.all('SELECT * FROM audit_events ORDER BY seq DESC LIMIT 5000');
          return csvResponse('anbar-audit.csv', ['seq','created_at','tenant_id','actor_type','platform_admin_id','action','result','entity_type','entity_id','reason','before_json','after_json','event_hash'],
            rows.map(r => [r.seq,new Date(r.created_at).toISOString(),r.tenant_id||'',r.actor_type,r.platform_admin_id||'',r.action,r.result,r.entity_type,r.entity_id||'',r.reason||'',r.before_json||'',r.after_json||'',r.event_hash]));
        }
      }
      if (req.method === 'GET' && path === '/api/admin/registrations') {
        const q = `%${(url.searchParams.get('q') || '').trim()}%`; const status = url.searchParams.get('status') || '';
        {
          await audit(meta, { actorType: 'platform_admin', platformAdminId: admin.platform_admin_id, action: 'admin.registrations_view', entityType: 'registration', after: { query: url.searchParams.get('q') || '', status } });
          const rows = await db.all(`SELECT * FROM registration_requests WHERE (?='' OR status=?) AND (full_name LIKE ? OR business_name LIKE ? OR phone_e164 LIKE ? OR city LIKE ? OR province LIKE ?) ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, created_at DESC LIMIT 200`, [status, status, q, q, q, q, q]);
          const items = [];
          for (const r of rows) items.push({ id: r.id, fullName: r.full_name, phone: r.phone_e164, businessName: r.business_name, province: r.province, city: r.city, address: await cipher.decrypt(r.address), postalCode: await cipher.decrypt(r.postal_code), status: r.status, rejectionReason: r.rejection_reason, createdTenantId: r.created_tenant_id, createdAt: r.created_at, reviewedAt: r.reviewed_at });
          return json({ ok: true, items });
        }
      }
      if (req.method === 'GET' && path === '/api/admin/tenants') {
        const q = `%${(url.searchParams.get('q') || '').trim()}%`;
        const access = url.searchParams.get('accessState') || '';
        const tradeId = url.searchParams.get('tradeId') || '';
        const onboardingStatus = url.searchParams.get('onboardingStatus') || '';
        const subscriptionStatus = url.searchParams.get('subscriptionStatus') || '';
        const expiringSoon = url.searchParams.get('expiringSoon') || '';
        const activeSessionsOnly = url.searchParams.get('activeSessionsOnly') || '';
        if (access && !['trial','active','expired','suspended'].includes(access)) throw new HttpError(400, 'validation', 'وضعیت دسترسی معتبر نیست');
        if (onboardingStatus && !['complete','incomplete'].includes(onboardingStatus)) throw new HttpError(400, 'validation', 'وضعیت راه‌اندازی معتبر نیست');
        if (subscriptionStatus && !['trial','active','expired'].includes(subscriptionStatus)) throw new HttpError(400, 'validation', 'وضعیت اشتراک معتبر نیست');
        if ((expiringSoon && expiringSoon !== '1') || (activeSessionsOnly && activeSessionsOnly !== '1')) throw new HttpError(400, 'validation', 'فیلتر کسب‌وکار معتبر نیست');
        {
          await audit(meta, { actorType: 'platform_admin', platformAdminId: admin.platform_admin_id, action: 'admin.tenants_view', entityType: 'tenant', after: { query: url.searchParams.get('q') || '', accessState: access, tradeId, onboardingStatus, subscriptionStatus, expiringSoon: expiringSoon === '1', activeSessionsOnly: activeSessionsOnly === '1' } });
          let items = (await adminTenantRows('(t.business_name LIKE ? OR t.owner_full_name LIKE ? OR t.contact_phone_e164 LIKE ? OR t.city LIKE ? OR t.province LIKE ? OR o.trade_label LIKE ?)', [q,q,q,q,q,q])).map(mapAdminTenant);
          if (access) items = items.filter(x => x.accessState === access);
          if (tradeId) items = items.filter(x => x.tradeId === tradeId);
          if (onboardingStatus) items = items.filter(x => x.onboardingStatus === onboardingStatus);
          if (subscriptionStatus) items = items.filter(x => x.subscriptionStatus === subscriptionStatus);
          if (expiringSoon === '1') { const now = nowFn(); items = items.filter(x => x.accessState !== 'suspended' && x.accessUntil > now && x.accessUntil <= now + 3 * DAY); }
          if (activeSessionsOnly === '1') items = items.filter(x => x.activeSessions > 0);
          return json({ ok: true, items });
        }
      }
      if (req.method === 'GET' && path === '/api/admin/audit') {
        const q = `%${(url.searchParams.get('q') || '').trim()}%`;
        const tenantId = url.searchParams.get('tenantId') || '';
        const action = url.searchParams.get('action') || '';
        const result = url.searchParams.get('result') || '';
        const fromRaw = url.searchParams.get('from') || '';
        const toRaw = url.searchParams.get('to') || '';
        const securityOnly = url.searchParams.get('securityOnly') || '';
        if (result && !['success','failure','denied'].includes(result)) throw new HttpError(400, 'validation', 'نتیجه ممیزی معتبر نیست');
        if (securityOnly && securityOnly !== '1') throw new HttpError(400, 'validation', 'فیلتر امنیتی ممیزی معتبر نیست');
        const from = fromRaw ? Date.parse(fromRaw) : null;
        const to = toRaw ? Date.parse(toRaw) : null;
        if ((fromRaw && Number.isNaN(from)) || (toRaw && Number.isNaN(to))) throw new HttpError(400, 'validation', 'بازه تاریخ ممیزی معتبر نیست');
        {
          await audit(meta, { actorType: 'platform_admin', platformAdminId: admin.platform_admin_id, action: 'admin.audit_view', entityType: 'audit_event', after: { query: url.searchParams.get('q') || '', tenantId, action, result, from: fromRaw, to: toRaw, securityOnly: securityOnly === '1' } });
          const cntRow = await db.first('SELECT COUNT(*) AS c FROM audit_events');
          const totalAudit = Number(cntRow?.c || 0);
          const all = totalAudit <= 5000
            ? await db.all('SELECT * FROM audit_events ORDER BY seq ASC')
            : await db.all('SELECT * FROM (SELECT * FROM audit_events ORDER BY seq DESC LIMIT 1000) ORDER BY seq ASC');
          let chainValid = true; let prev = totalAudit <= 5000 ? 'GENESIS' : (all[0]?.prev_hash || 'GENESIS');
          for (const r of all) {
            const row = { id:r.id,tenant_id:r.tenant_id,actor_type:r.actor_type,actor_user_id:r.actor_user_id,platform_admin_id:r.platform_admin_id,action:r.action,result:r.result,entity_type:r.entity_type,entity_id:r.entity_id,before_json:r.before_json,after_json:r.after_json,reason:r.reason,ip_hash:r.ip_hash,user_agent_hash:r.user_agent_hash,request_id:r.request_id,prev_hash:r.prev_hash,created_at:r.created_at };
            if (r.prev_hash !== prev || r.event_hash !== await sha256(prev + ':' + stable(row))) { chainValid = false; break; }
            prev = r.event_hash;
          }
          const rows = await db.all(`SELECT * FROM audit_events
            WHERE (action LIKE ? OR entity_type LIKE ? OR actor_type LIKE ? OR entity_id LIKE ?)
              AND (?='' OR tenant_id=?) AND (?='' OR action=?) AND (?='' OR result=?)
              AND (? IS NULL OR created_at>=?) AND (? IS NULL OR created_at<=?)
              AND (?=0 OR result<>'success')
            ORDER BY seq DESC LIMIT 200`, [q,q,q,q,tenantId,tenantId,action,action,result,result,from,from,to,to,securityOnly === '1' ? 1 : 0]);
          return json({ ok: true, chainValid, items: rows.map(r => ({ seq:r.seq,id:r.id,tenantId:r.tenant_id,actorType:r.actor_type,actorUserId:r.actor_user_id,platformAdminId:r.platform_admin_id,action:r.action,result:r.result,entityType:r.entity_type,entityId:r.entity_id,before:r.before_json?JSON.parse(r.before_json):null,after:r.after_json?JSON.parse(r.after_json):null,reason:r.reason,eventHash:r.event_hash,prevHash:r.prev_hash,createdAt:r.created_at })) });
        }
      }
      const regAction = path.match(/^\/api\/admin\/registrations\/([^/]+)\/(approve|reject)$/);
      if (req.method === 'POST' && regAction) {
        const body = await readJson(req); requireObject(body, ['reason']);
        const id = decodeURIComponent(regAction[1]); const action = regAction[2];
        return withLock(`registration:${id}`, async () => {
          const reg = await db.first('SELECT * FROM registration_requests WHERE id=?', [id]);
          if (!reg) throw new HttpError(404, 'not_found', 'درخواست پیدا نشد');
          if (reg.status !== 'pending') throw new HttpError(409, 'invalid_state', 'این درخواست قبلاً بررسی شده است');
          const now = nowFn();
          if (action === 'reject') {
            const reason = cleanText(body.reason || 'تأیید نشد', 2, 500, 'دلیل رد');
            const auditStmt = await auditStatement(meta, { actorType:'platform_admin', platformAdminId:admin.platform_admin_id, action:'admin.registration_reject', entityType:'registration', entityId:id, before:{status:'pending'}, after:{status:'rejected'}, reason });
            await db.batch([{ sql:`UPDATE registration_requests SET status='rejected',reviewed_by_admin_id=?,reviewed_at=?,rejection_reason=?,updated_at=?,version=version+1 WHERE id=? AND status='pending'`, params:[admin.platform_admin_id,now,reason,now,id] }, auditStmt]);
            return json({ ok:true, message:'درخواست رد شد' });
          }
          const existing = await db.first(`SELECT id FROM auth_identities WHERE identity_type='phone' AND identifier_normalized=?`, [reg.phone_e164]);
          if (existing) throw new HttpError(409, 'duplicate', 'برای این شماره حساب دیگری وجود دارد');
          const tenantId = uuid(); const ownerId = uuid(); const accessUntil = now + 15 * DAY;
          const auditStmt = await auditStatement(meta, { tenantId, actorType:'platform_admin', platformAdminId:admin.platform_admin_id, action:'admin.registration_approve', entityType:'registration', entityId:id, before:{status:'pending'}, after:{status:'approved',tenantId,accessState:'trial',accessUntil} });
          await db.batch([
            { sql:`INSERT INTO tenants(id,business_name,owner_full_name,contact_phone_e164,province,city,address,postal_code,status,subscription_status,trial_started_at,trial_ends_at,access_until,created_from_registration_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?, 'active','trial',?,?,?,?,?,?)`, params:[tenantId,reg.business_name,reg.full_name,reg.phone_e164,reg.province,reg.city,reg.address,reg.postal_code,now,accessUntil,accessUntil,id,now,now] },
            { sql:`INSERT INTO tenant_settings(tenant_id,created_at,updated_at) VALUES (?,?,?)`, params:[tenantId,now,now] },
            { sql:`INSERT INTO users(tenant_id,id,display_name,user_kind,role_template,status,access_expires_at,created_at,updated_at) VALUES (?,?,?,'owner','owner','active',?,?,?)`, params:[tenantId,ownerId,reg.full_name,accessUntil,now,now] },
            { sql:`INSERT INTO auth_identities(id,tenant_id,user_id,identity_type,identifier_normalized,password_hash,password_changed_at,created_at,updated_at) VALUES (?,?,?,'phone',?,?,?,?,?)`, params:[uuid(),tenantId,ownerId,reg.phone_e164,reg.password_hash,reg.created_at,now,now] },
            { sql:`UPDATE registration_requests SET status='approved',reviewed_by_admin_id=?,reviewed_at=?,created_tenant_id=?,updated_at=?,version=version+1 WHERE id=? AND status='pending'`, params:[admin.platform_admin_id,now,tenantId,now,id] },
            auditStmt
          ]);
          return json({ ok:true, tenantId, accessUntil, message:'کسب‌وکار تأیید شد و دوره پانزده‌روزه آغاز شد' });
        });
      }
      const tenantAction = path.match(/^\/api\/admin\/tenants\/([^/]+)\/(suspend|activate|extend|revoke-sessions)$/);
      if (req.method === 'POST' && tenantAction) {
        const body = await readJson(req); requireObject(body, ['reason','days']);
        const id = decodeURIComponent(tenantAction[1]); const action = tenantAction[2];
        return withLock(`tenant:${id}`, async () => {
          const tenant = await db.first('SELECT * FROM tenants WHERE id=?', [id]);
          if (!tenant) throw new HttpError(404, 'not_found', 'کسب‌وکار پیدا نشد');
          const now = nowFn(); const before = publicTenant(tenant, now); const stmts = []; let message = '';
          if (action === 'revoke-sessions') {
            const reason = cleanText(body.reason || 'قطع نشست‌ها توسط مدیر کل', 2, 500, 'دلیل قطع نشست');
            const active = await db.first('SELECT COUNT(*) c FROM sessions WHERE tenant_id=? AND revoked_at IS NULL AND expires_at>?', [id, now]);
            stmts.push({ sql:`UPDATE sessions SET revoked_at=?,revoke_reason='admin_revoke' WHERE tenant_id=? AND revoked_at IS NULL`, params:[now,id] });
            message = 'نشست‌های فعال مالک قطع شد و ورود دوباره لازم است';
            var after = { ...before, revokedSessions: Number(active.c || 0) }; var reasonText = reason;
          } else if (action === 'suspend') {
            const reason = cleanText(body.reason || 'تعلیق توسط مدیر کل', 2, 500, 'دلیل تعلیق');
            stmts.push({ sql:`UPDATE tenants SET status='suspended',suspended_at=?,suspension_reason=?,updated_at=?,version=version+1 WHERE id=?`, params:[now,reason,now,id] });
            stmts.push({ sql:`UPDATE sessions SET revoked_at=?,revoke_reason='suspended' WHERE tenant_id=? AND revoked_at IS NULL`, params:[now,id] });
            message = 'دسترسی کسب‌وکار تعلیق شد';
            var after = { ...before, status:'suspended', accessState:'suspended' }; var reasonText = reason;
          } else if (action === 'activate') {
            stmts.push({ sql:`UPDATE tenants SET status='active',suspended_at=NULL,suspension_reason=NULL,updated_at=?,version=version+1 WHERE id=?`, params:[now,id] });
            message = tenant.access_until > now ? 'کسب‌وکار فعال شد' : 'تعلیق برداشته شد اما دوره دسترسی پایان یافته است';
            var after = { ...before, status:'active', accessState: accessState({ ...tenant, status:'active' }, now) }; var reasonText = null;
          } else {
            const days = Number(body.days); if (!Number.isInteger(days) || days < 1 || days > 366) throw new HttpError(400, 'validation', 'تعداد روز تمدید معتبر نیست');
            const accessUntil = Math.max(now, tenant.access_until) + days * DAY;
            stmts.push({ sql:`UPDATE tenants SET status='active',subscription_status='active',access_until=?,paid_until=?,suspended_at=NULL,suspension_reason=NULL,updated_at=?,version=version+1 WHERE id=?`, params:[accessUntil,accessUntil,now,id] });
            stmts.push({ sql:`UPDATE users SET access_expires_at=?,updated_at=? WHERE tenant_id=? AND user_kind='owner'`, params:[accessUntil,now,id] });
            message = 'دسترسی تمدید و آزاد شد';
            var after = { ...before, status:'active', subscriptionStatus:'active', accessState:'active', accessUntil, paidUntil:accessUntil }; var reasonText = `extend_days:${days}`;
          }
          const auditStmt = await auditStatement(meta, { tenantId:id, actorType:'platform_admin', platformAdminId:admin.platform_admin_id, action:`admin.tenant_${action}`, entityType:'tenant', entityId:id, before, after, reason:reasonText });
          await db.batch([...stmts, auditStmt]);
          return json({ ok:true, message, tenant:after });
        });
      }
    }
    throw new HttpError(404, 'not_found', 'مسیر پیدا نشد');
  }

  return {
    async fetch(req) {
      try { return await handle(req); }
      catch (err) {
        if (err instanceof HttpError) return json({ ok:false, error:{ code:err.code, message:err.message } }, err.status);
        console.error('stage4_error', err?.message || err);
        return json({ ok:false, error:{ code:'internal', message:'خطای داخلی رخ داد' } }, 500);
      }
    },
    async scheduled(event = {}) {
      return sales.runScheduledDailyReports(event);
    }
  };
}
