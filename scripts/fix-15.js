const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const apiPath = path.join(__dirname, '..', 'public', 'api.js');

fs.copyFileSync(apiPath, path.join(backupDir, `api.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let content = fs.readFileSync(apiPath, 'utf8');

// ═══════════ ۱. توابع offline ═══════════
const authMarker = '// ─────────────── Auth ───────────────';

if (!content.includes(authMarker)) {
  console.error('❌ marker Auth پیدا نشد');
  process.exit(1);
}

const offlineCode = `// ─────────────── Offline Auth ───────────────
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

`;

content = content.replace(authMarker, offlineCode + authMarker);
console.log('✅ توابع offline اضافه شد');

// ═══════════ ۲. signInWithPassword با regex ═══════════
const signInRegex = /async signInWithPassword\(creds\) \{[\s\S]*?\n    \},/;

const newSignIn = `async signInWithPassword(creds) {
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
    },`;

if (!signInRegex.test(content)) {
  console.error('❌ signInWithPassword پیدا نشد');
  process.exit(1);
}

content = content.replace(signInRegex, newSignIn);
console.log('✅ signInWithPassword ویرایش شد');

// ═══════════ ۳. signOut ═══════════
const signOutRegex = /async signOut\(\) \{[\s\S]*?\n    \},/;

const newSignOut = `async signOut() {
      setStoredAuth(null);
      clearOfflineCreds();
      setTimeout(function () {
        _listeners.forEach(function (cb) { try { cb('SIGNED_OUT'); } catch (e) {} });
      }, 0);
      return { error: null };
    },`;

if (signOutRegex.test(content)) {
  content = content.replace(signOutRegex, newSignOut);
  console.log('✅ signOut ویرایش شد');
}

// ═══════════ ۴. expose ═══════════
const exposeMarker = '  window.supabase = {';
const exposeCode = `  window.__offlineAuth = {
    hasCreds: hasOfflineCreds,
    verify: verifyOfflineCreds,
    clear: clearOfflineCreds
  };

  window.supabase = {`;

if (content.includes(exposeMarker)) {
  content = content.replace(exposeMarker, exposeCode);
  console.log('✅ توابع offline به window اضافه شد');
}

fs.writeFileSync(apiPath, content, 'utf8');
console.log('\n✅ تمام!');