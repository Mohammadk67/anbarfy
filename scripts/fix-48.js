const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');

// ═══════════════════════════════════════════
// ۱. اصلاح loginForm handler
// ═══════════════════════════════════════════
const oldHandler = `    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    state.user = data.user;
    state.profile = await loadProfile(data.user.id);
    if (!state.profile) throw new Error('پروفایل کاربری پیدا نشد.');
    try { localStorage.setItem('anbar_last_user_id', data.user.id); } catch(e) {}
    toast('<i class="ph ph-hand-waving"></i> خوش آمدی ' + (state.profile.full_name || ''), 'success');
    showApp();
    flushPending().then(() => loadAll()).catch(() => loadAll());`;

const newHandler = `    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    state.user = data.user;
    
    // ✅ اگه ورود آفلاین بود، مستقیم از کش استفاده کن
    if (data._offline) {
      state.online = false;
      updateNetBadge(); updateOfflineBanner();
      const cachedProfileRaw = localStorage.getItem('anbar_profile_' + data.user.id);
      let cachedProfile = null;
      if (cachedProfileRaw) {
        try { cachedProfile = JSON.parse(cachedProfileRaw); } catch(e) {}
      }
      state.profile = cachedProfile || {
        id: data.user.id,
        full_name: data.user.full_name || 'کاربر',
        role: data.user.role || 'user',
        is_active: 1,
        access_expires_at: null
      };
    } else {
      state.profile = await loadProfile(data.user.id);
      if (!state.profile) throw new Error('پروفایل کاربری پیدا نشد.');
    }
    
    try { localStorage.setItem('anbar_last_user_id', data.user.id); } catch(e) {}
    try { localStorage.setItem('anbar_profile_' + data.user.id, JSON.stringify(state.profile)); } catch(e) {}
    toast('<i class="ph ph-hand-waving"></i> خوش آمدی ' + (state.profile.full_name || ''), 'success');
    showApp();
    // فقط اگه آنلاین هستیم، سینک کن
    if (state.online) {
      flushPending().then(() => loadAll()).catch(() => loadAll());
    }`;

if (!app.includes(oldHandler)) {
  console.error('❌ loginForm handler پیدا نشد');
  process.exit(1);
}

app = app.replace(oldHandler, newHandler);
console.log('✅ loginForm اصلاح شد');

// ═══════════════════════════════════════════
// ۲. اصلاح loadProfile برای fallback بهتر
// ═══════════════════════════════════════════
const oldLoadProfile = `async function loadProfile(userId) {
  if (!state.online) {
    const cached = localStorage.getItem('anbar_profile_' + userId);
    if (cached) { try { return JSON.parse(cached); } catch (e) {} }
    return null;
  }
  const { data, error } = await sb.from('profiles').select('id, full_name, role, is_active, access_expires_at').eq('id', userId).single();
  if (error) {
    const cached = localStorage.getItem('anbar_profile_' + userId);
    if (cached) { try { return JSON.parse(cached); } catch (e) {} }
    return null;
  }`;

const newLoadProfile = `async function loadProfile(userId) {
  // اگه آفلاین هستیم، اول از کش
  if (!state.online) {
    const cached = localStorage.getItem('anbar_profile_' + userId);
    if (cached) { try { return JSON.parse(cached); } catch (e) {} }
    return null;
  }
  const { data, error } = await sb.from('profiles').select('id, full_name, role, is_active, access_expires_at').eq('id', userId).single();
  if (error) {
    // اگه خطای شبکه بود، state.online رو false کن
    const isNetErr = error.message && /failed to fetch|networkerror|load failed|timeout|aborted|connection/i.test(error.message);
    if (isNetErr) {
      state.online = false;
      updateNetBadge(); updateOfflineBanner();
    }
    const cached = localStorage.getItem('anbar_profile_' + userId);
    if (cached) { try { return JSON.parse(cached); } catch (e) {} }
    return null;
  }`;

if (!app.includes(oldLoadProfile)) {
  console.error('❌ loadProfile پیدا نشد');
  process.exit(1);
}

app = app.replace(oldLoadProfile, newLoadProfile);
console.log('✅ loadProfile اصلاح شد');

// ═══════════════════════════════════════════
// ۳. CACHE_VERSION
// ═══════════════════════════════════════════
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
fs.copyFileSync(swPath, path.join(backupDir, `service-worker.js.${ts}.bak`));
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

fs.writeFileSync(appPath, app, 'utf8');
console.log('\n✅ تمام!');