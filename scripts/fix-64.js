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
// ۲. اصلاح boot: چک آنلاین واقعی (CRLF)
// ═══════════════════════════════════════════
const oldBootStart = "async function boot() {\r\n  updateNetBadge();";
const newBootStart = "async function boot() {\r\n  // چک آنلاین واقعی\r\n  state.online = await checkRealConnection();\r\n  updateNetBadge();";

if (app.includes(oldBootStart)) {
  app = app.replace(oldBootStart, newBootStart);
  console.log('✅ ۲. boot: چک آنلاین واقعی اضافه شد');
  changes++;
} else {
  console.log('❌ ۲. boot پیدا نشد با CRLF');
  // نمایش دقیق خط
  const idx = app.indexOf('async function boot');
  if (idx !== -1) {
    console.log('نمایش دقیق:');
    console.log(JSON.stringify(app.slice(idx, idx + 80)));
  }
}

// ═══════════════════════════════════════════
// ۳. حذف بخش مخرب (CRLF)
// ═══════════════════════════════════════════
const destructiveLines = [
  "            } else if (navigator.onLine) {",
  "              try { localStorage.removeItem('anbar_profile_' + lastUserId); } catch(e) {}",
  "              try { localStorage.removeItem('anbar_last_user_id'); } catch(e) {}",
  "              showLogin();",
  "            }"
];
const destructiveBlock = destructiveLines.join('\r\n');

const safeLines = [
  "            } else if (state.online) {",
  "              // فقط اگه واقعاً آنلاین هستیم و نشست نامعتبره، پاک کن",
  "              try { localStorage.removeItem('anbar_profile_' + lastUserId); } catch(e) {}",
  "              try { localStorage.removeItem('anbar_last_user_id'); } catch(e) {}",
  "              showLogin();",
  "            }"
];
const safeBlock = safeLines.join('\r\n');

if (app.includes(destructiveBlock)) {
  app = app.replace(destructiveBlock, safeBlock);
  console.log('✅ ۳. بخش مخرب حذف شد');
  changes++;
} else {
  console.log('❌ ۳. بخش مخرب پیدا نشد');
  // نمایش دقیق
  const idx = app.indexOf('} else if (navigator.onLine)');
  if (idx !== -1) {
    console.log('نمایش دقیق:');
    console.log(JSON.stringify(app.slice(idx - 10, idx + 250)));
  }
}

// ═══════════════════════════════════════════
// ۴. اصلاح listener online (CRLF)
// ═══════════════════════════════════════════
const oldOnlineLines = [
  "window.addEventListener('online', () => {",
  "  state.online = true; updateNetBadge(); updateOfflineBanner();",
  "  toast('<i class=\"ph ph-wifi-high\"></i> اینترنت وصل شد', 'success');",
  "  flushPending().then(() => loadAll()).catch(() => loadAll());",
  "});"
];
const oldOnlineListener = oldOnlineLines.join('\r\n');

const newOnlineLines = [
  "window.addEventListener('online', async () => {",
  "  // چک کن که واقعاً آنلاین هستیم",
  "  const reallyOnline = await checkRealConnection();",
  "  if (!reallyOnline) return;",
  "  ",
  "  state.online = true; updateNetBadge(); updateOfflineBanner();",
  "  toast('<i class=\"ph ph-wifi-high\"></i> اینترنت وصل شد', 'success');",
  "  flushPending().then(() => loadAll()).catch(() => loadAll());",
  "});"
];
const newOnlineListener = newOnlineLines.join('\r\n');

if (app.includes(oldOnlineListener)) {
  app = app.replace(oldOnlineListener, newOnlineListener);
  console.log('✅ ۴. listener online اصلاح شد');
  changes++;
} else {
  console.log('❌ ۴. listener online پیدا نشد');
  // نمایش دقیق
  const idx = app.indexOf("addEventListener('online'");
  if (idx !== -1) {
    console.log('نمایش دقیق:');
    console.log(JSON.stringify(app.slice(idx - 20, idx + 300)));
  }
}

fs.writeFileSync(appPath, app, 'utf8');
console.log(`\n✅ تمام! (${changes} تغییر)`);