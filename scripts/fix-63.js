const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');
let changes = 0;

// ═══════════════════════════════════════════
// ۱. اضافه کردن checkRealConnection
// ═══════════════════════════════════════════
if (!app.includes('async function checkRealConnection')) {
  const marker = 'async function boot() {';
  if (!app.includes(marker)) {
    console.error('❌ boot پیدا نشد');
    process.exit(1);
  }
  
  const checkFunc = `async function checkRealConnection() {
  if (!navigator.onLine) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch('/api/health', {
      method: 'GET',
      signal: controller.signal,
      cache: 'no-store'
    });
    clearTimeout(timer);
    return res.ok;
  } catch (e) {
    return false;
  }
}

`;
  app = app.replace(marker, checkFunc + marker);
  console.log('✅ ۱. checkRealConnection اضافه شد');
  changes++;
} else {
  console.log('⏭️ ۱. checkRealConnection قبلاً هست');
}

// ═══════════════════════════════════════════
// ۲. اصلاح boot: چک آنلاین واقعی
// ═══════════════════════════════════════════
const oldBootStart = `async function boot() {
  updateNetBadge();
  initIoTabs();`;

const newBootStart = `async function boot() {
  // ✅ چک آنلاین واقعی (نه navigator.onLine)
  state.online = await checkRealConnection();
  updateNetBadge();
  updateOfflineBanner();
  initIoTabs();`;

if (app.includes(oldBootStart)) {
  app = app.replace(oldBootStart, newBootStart);
  console.log('✅ ۲. boot: چک آنلاین واقعی اضافه شد');
  changes++;
} else {
  console.log('⏭️ ۲. boot قبلاً اصلاح شده');
}

// ═══════════════════════════════════════════
// ۳. حذف بخش مخرب در boot
// ═══════════════════════════════════════════
const destructiveBlock = `            } else if (navigator.onLine) {
              try { localStorage.removeItem('anbar_profile_' + lastUserId); } catch(e) {}
              try { localStorage.removeItem('anbar_last_user_id'); } catch(e) {}
              showLogin();
            }`;

const safeBlock = `            } else if (state.online) {
              // فقط اگه واقعاً آنلاین هستیم و نشست نامعتبره، پروفایل رو پاک کن
              try { localStorage.removeItem('anbar_profile_' + lastUserId); } catch(e) {}
              try { localStorage.removeItem('anbar_last_user_id'); } catch(e) {}
              showLogin();
            }
            // اگه آفلاین هستیم، پروفایل کش‌شده رو نگه دار و کاربر رو وارد نکن`;

if (app.includes(destructiveBlock)) {
  app = app.replace(destructiveBlock, safeBlock);
  console.log('✅ ۳. بخش مخرب حذف شد');
  changes++;
} else {
  console.log('⏭️ ۳. بخش مخرب پیدا نشد یا قبلاً اصلاح شده');
}

// ═══════════════════════════════════════════
// ۴. اصلاح listener online
// ═══════════════════════════════════════════
const oldOnlineListener = `window.addEventListener('online', () => {
  state.online = true; updateNetBadge(); updateOfflineBanner();
  toast('<i class="ph ph-wifi-high"></i> اینترنت وصل شد', 'success');
  flushPending().then(() => loadAll()).catch(() => loadAll());
});`;

const newOnlineListener = `window.addEventListener('online', async () => {
  // ✅ چک کن که واقعاً آنلاین هستیم
  const reallyOnline = await checkRealConnection();
  if (!reallyOnline) return;
  
  state.online = true;
  updateNetBadge();
  updateOfflineBanner();
  toast('<i class="ph ph-wifi-high"></i> اینترنت وصل شد', 'success');
  flushPending().then(() => loadAll()).catch(() => loadAll());
});`;

if (app.includes(oldOnlineListener)) {
  app = app.replace(oldOnlineListener, newOnlineListener);
  console.log('✅ ۴. listener online اصلاح شد');
  changes++;
} else {
  console.log('⏭️ ۴. listener online پیدا نشد');
}

// ═══════════════════════════════════════════
// ۵. CACHE_VERSION
// ═══════════════════════════════════════════
fs.copyFileSync(path.join(__dirname, '..', 'public', 'service-worker.js'), path.join(backupDir, `service-worker.js.${ts}.bak`));
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ ۵. CACHE_VERSION به‌روز شد');

fs.writeFileSync(appPath, app, 'utf8');
console.log(`\n✅ تمام! (${changes} تغییر)`);