const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');

// ═══════════════════════════════════════════
// ۱. اصلاح loginForm — از indexOf استفاده می‌کنیم
// ═══════════════════════════════════════════
const startMarker = "const { data, error } = await sb.auth.signInWithPassword({ email, password });";
const endMarker = "    flushPending().then(() => loadAll()).catch(() => loadAll());";

const startIdx = app.indexOf(startMarker);
const endIdx = app.indexOf(endMarker);

if (startIdx === -1 || endIdx === -1) {
  console.error('❌ marker پیدا نشد');
  process.exit(1);
}

const oldBlock = app.slice(startIdx, endIdx + endMarker.length);

const newBlock = `const { data, error } = await sb.auth.signInWithPassword({ email, password });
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
    if (state.online) {
      flushPending().then(() => loadAll()).catch(() => loadAll());
    }`;

app = app.slice(0, startIdx) + newBlock + app.slice(endIdx + endMarker.length);
console.log('✅ loginForm اصلاح شد');

// ═══════════════════════════════════════════
// ۲. اصلاح loadProfile
// ═══════════════════════════════════════════
const loadProfileMarker = "  if (error) {\n    const cached = localStorage.getItem('anbar_profile_' + userId);";
const loadProfileMarkerCRLF = "  if (error) {\r\n    const cached = localStorage.getItem('anbar_profile_' + userId);";

let lpIdx = app.indexOf(loadProfileMarker);
let markerLen = loadProfileMarker.length;
if (lpIdx === -1) {
  lpIdx = app.indexOf(loadProfileMarkerCRLF);
  markerLen = loadProfileMarkerCRLF.length;
}

if (lpIdx !== -1) {
  const insertCode = `
    // ✅ اگه خطای شبکه بود، state.online رو false کن
    const isNetErr = error.message && /failed to fetch|networkerror|load failed|timeout|aborted|connection/i.test(error.message);
    if (isNetErr) {
      state.online = false;
      updateNetBadge(); updateOfflineBanner();
    }`;
  
  app = app.slice(0, lpIdx) + insertCode + '\n' + app.slice(lpIdx);
  console.log('✅ loadProfile اصلاح شد');
} else {
  console.log('⚠️ loadProfile marker پیدا نشد');
}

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