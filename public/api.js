// ============================================================
// api.js — جایگزین Supabase Client برای Cloudflare Workers + D1
// با retry، timeout، و مدیریت خطای مقاوم
// ============================================================
(function () {
  'use strict';

  const API_BASE = '/api';
  const TOKEN_KEY = 'anbar_auth_v1';
  const TIMEOUT_MS = 15000;
  const MAX_RETRY = 2;

  function getStoredAuth() {
    try {
      const raw = localStorage.getItem(TOKEN_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function setStoredAuth(obj) {
    try {
      if (obj) localStorage.setItem(TOKEN_KEY, JSON.stringify(obj));
      else localStorage.removeItem(TOKEN_KEY);
    } catch {}
  }

  function getToken() {
    const a = getStoredAuth();
    return (a && a.token) || null;
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  // fetch با timeout و retry
  async function robustFetch(path, options) {
    const url = API_BASE + path;
    let lastErr = null;

    for (let attempt = 0; attempt <= MAX_RETRY; attempt++) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

        const headers = {
          'Content-Type': 'application/json',
          ...(options && options.headers ? options.headers : {})
        };
        const token = getToken();
        if (token) headers['Authorization'] = 'Bearer ' + token;

        const res = await fetch(url, {
          ...(options || {}),
          headers,
          signal: controller.signal,
          cache: 'no-store'
        });

        clearTimeout(timer);

        // اگه خطای سرور (500) یا خطای موقت (503)، دوباره تلاش کن
        if (res.status >= 500 && attempt < MAX_RETRY) {
          await sleep(500 * (attempt + 1));
          continue;
        }

        const text = await res.text();
        let data = {};
        try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }

        if (!res.ok) {
          const e = new Error(data.error || ('خطای سرور ' + res.status));
          e.status = res.status;
          e.data = data;
          throw e;
        }
        return data;

      } catch (err) {
        lastErr = err;
        // اگه خطای شبکه یا timeout بود، دوباره تلاش کن
        const isNetwork = err.name === 'AbortError' ||
                          /failed to fetch|networkerror|load failed/i.test(err.message || '');
        if (isNetwork && attempt < MAX_RETRY) {
          await sleep(700 * (attempt + 1));
          continue;
        }
        // اگه خطای 4xx بود، دیگه تلاش نکن
        if (err.status && err.status < 500) throw err;
        if (attempt >= MAX_RETRY) throw err;
      }
    }
    throw lastErr || new Error('اتصال به سرور برقرار نشد');
  }

  // ─────────────── Query Builder ───────────────
  class QueryBuilder {
    constructor(table) {
      this.table = table;
      this.filters = {};
      this.action = 'select';
      this.body = null;
      this._limit = 5000;
      this._single = false;
      this._order = null;
    }
    select() { this.action = 'select'; return this; }
    eq(col, val) { this.filters[col] = val; return this; }
    is(col, val) { this.filters[col] = val; return this; }
    order(col, opts) {
      this._order = { col, asc: !(opts && opts.ascending === false) };
      return this;
    }
    limit(n) { this._limit = n; return this; }
    single() { this._single = true; return this; }
    upsert(rows) { this.action = 'upsert'; this.body = rows; return this; }
    insert(rows) { this.action = 'insert'; this.body = rows; return this; }
    update(data) { this.action = 'update'; this.body = { data }; return this; }
    delete() { this.action = 'delete'; return this; }

    then(resolve, reject) { this._execute().then(resolve, reject); }

    async _execute() {
      try {
        if (this.action === 'select') {
          const params = new URLSearchParams();
          if (Object.keys(this.filters).length) {
            const where = Object.entries(this.filters).map(function (kv) {
              const k = kv[0], v = kv[1];
              if (v === null) return k + ' IS NULL';
              return k + " = '" + String(v).replace(/'/g, "''") + "'";
            }).join(' AND ');
            params.set('where', where);
          }
          params.set('limit', this._limit);
          const result = await robustFetch('/table/' + this.table + '?' + params);
          let rows = result.data || [];

          if (this._order) {
            const col = this._order.col;
            const asc = this._order.asc;
            rows = rows.slice().sort(function (a, b) {
              const av = a[col], bv = b[col];
              if (av == null && bv == null) return 0;
              if (av == null) return 1;
              if (bv == null) return -1;
              if (av < bv) return asc ? -1 : 1;
              if (av > bv) return asc ? 1 : -1;
              return 0;
            });
          }

          if (this._single) {
            if (!rows.length) return { data: null, error: { code: 'PGRST116', message: 'no rows' } };
            return { data: rows[0], error: null };
          }
          return { data: rows, error: null };
        }
        if (this.action === 'upsert' || this.action === 'insert') {
          await robustFetch('/table/' + this.table + '/' + this.action, {
            method: 'POST', body: JSON.stringify(this.body)
          });
          return { data: null, error: null };
        }
        if (this.action === 'update') {
          await robustFetch('/table/' + this.table + '/update', {
            method: 'POST',
            body: JSON.stringify({ where: this.filters, data: this.body.data })
          });
          return { data: null, error: null };
        }
        if (this.action === 'delete') {
          await robustFetch('/table/' + this.table + '/delete', {
            method: 'POST', body: JSON.stringify({ where: this.filters })
          });
          return { data: null, error: null };
        }
        return { data: null, error: new Error('action نامعتبر') };
      } catch (e) {
        return { data: null, error: e };
      }
    }
  }

  // ─────────────── Offline Auth ───────────────
const OFFLINE_KEY = 'anbar_offline_creds_v1';

async function sha256(text) {
  const enc = new TextEncoder();
  const hash = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function saveOfflineCreds(email, password, user, token) {
  try {
    const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
    const hash = await sha256(password + '|' + salt);
    const data = {
      email: email.toLowerCase(),
      salt: salt,
      hash: hash,
      user: user,
      token: token,
      savedAt: Date.now()
    };
    localStorage.setItem(OFFLINE_KEY, JSON.stringify(data));
    console.log('[offline-auth] ذخیره شد برای:', email);
  } catch (e) {
    console.warn('[offline-auth] save error:', e);
  }
}

async function verifyOfflineCreds(email, password) {
  try {
    const raw = localStorage.getItem(OFFLINE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (data.email !== email.toLowerCase()) return null;
    const hash = await sha256(password + '|' + data.salt);
    if (hash !== data.hash) return null;
    return data;
  } catch (e) {
    console.warn('[offline-auth] verify error:', e);
    return null;
  }
}

function clearOfflineCreds() {
  try { localStorage.removeItem(OFFLINE_KEY); } catch(e) {}
}

function hasOfflineCreds() {
  try { return !!localStorage.getItem(OFFLINE_KEY); } catch(e) { return false; }
}

// ─────────────── Auth ───────────────
  const _listeners = [];

  const auth = {
    async signInWithPassword(creds) {
      try {
        const data = await robustFetch('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: creds.email, password: creds.password })
        });
        setStoredAuth({ token: data.token, user: data.user });
        await saveOfflineCreds(creds.email, creds.password, data.user, data.token);
        setTimeout(function () {
          _listeners.forEach(function (cb) { try { cb('SIGNED_IN', { user: data.user }); } catch (e) {} });
        }, 0);
        return {
          data: { user: data.user, session: { user: data.user, access_token: data.token } },
          error: null
        };
      } catch (e) {
        const isNetworkError = e && (
          e.name === 'AbortError' ||
          /failed to fetch|networkerror|load failed|timeout|aborted/i.test(e.message || '') ||
          !e.status
        );
        if (isNetworkError) {
          console.log('[offline-auth] شبکه خطا داد، تلاش آفلاین...');
          const offline = await verifyOfflineCreds(creds.email, creds.password);
          if (offline) {
            console.log('[offline-auth] ✅ ورود آفلاین موفق');
            setStoredAuth({ token: offline.token, user: offline.user });
            setTimeout(function () {
              _listeners.forEach(function (cb) { try { cb('SIGNED_IN', { user: offline.user }); } catch (e) {} });
            }, 0);
            return {
              data: { user: offline.user, session: { user: offline.user, access_token: offline.token } },
              error: null,
              _offline: true
            };
          } else {
            console.log('[offline-auth] ❌ اعتبارنامه آفلاین مطابقت نداشت');
            const err = new Error('اتصال برقرار نشد و اطلاعات ورود آفلاین مطابقت نداشت');
            err.status = 0;
            return { data: { user: null, session: null }, error: err };
          }
        }
        return { data: { user: null, session: null }, error: e };
      }
    },

    async signOut() {
      setStoredAuth(null);
      // clearOfflineCreds(); // 🔓 پاک نمیشه — برای ورود آفلاین لازمه
      setTimeout(function () {
        _listeners.forEach(function (cb) { try { cb('SIGNED_OUT'); } catch (e) {} });
      }, 0);
      return { error: null };
    },

    async getSession() {
      const a = getStoredAuth();
      if (!a || !a.token) return { data: { session: null } };
      try {
        const me = await robustFetch('/auth/me');
        if (!me.user) throw new Error('invalid');
        setStoredAuth({ token: a.token, user: me.user });
        return { data: { session: { user: me.user, access_token: a.token } } };
      } catch (e) {
        // اگه خطای 401 بود → توکن باطله، پاک کن
        if (e && e.status === 401) setStoredAuth(null);
        // اگه شبکه بود → توکن رو نگه دار، آفلاین کار کن
        return { data: { session: a ? { user: a.user, access_token: a.token } : null } };
      }
    },

    onAuthStateChange(cb) {
      _listeners.push(cb);
      return {
        data: {
          subscription: {
            unsubscribe: function () {
              const i = _listeners.indexOf(cb);
              if (i >= 0) _listeners.splice(i, 1);
            }
          }
        }
      };
    },

    async signUp(creds) {
      try {
        const data = await robustFetch('/auth/signup', {
          method: 'POST',
          body: JSON.stringify({ email: creds.email, password: creds.password })
        });
        return { data: { user: data.user }, error: null };
      } catch (e) {
        return { data: { user: null }, error: e };
      }
    }
  };

  async function rpc(name, params) {
    try {
      const data = await robustFetch('/rpc/' + name, {
        method: 'POST', body: JSON.stringify(params || {})
      });
      return { data: data, error: null };
    } catch (e) {
      return { data: null, error: e };
    }
  }

  window.__offlineAuth = {
    hasCreds: hasOfflineCreds,
    verify: verifyOfflineCreds,
    clear: clearOfflineCreds
  };

  window.supabase = {
    createClient: function () {
      return {
        auth: auth,
        from: function (table) { return new QueryBuilder(table); },
        rpc: rpc
      };
    }
  };
})();