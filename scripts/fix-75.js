const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');

function backup(relPath) {
  const full = path.join(__dirname, '..', relPath);
  const safeName = relPath.replace(/[\\\/]/g, '_');
  fs.copyFileSync(full, path.join(backupDir, `${safeName}.${ts}.bak`));
  console.log(`💾 بکاپ: ${relPath}`);
}

// ═══════════════════════════════════════════
// ۱. اصلاح HTML دکمه آفلاین
// ═══════════════════════════════════════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const buttonRegex = /<button id="offlineIconBtn"[\s\S]*?<\/button>/;
const correctBtn = `<button id="offlineIconBtn" class="header-search-btn" style="display:none;background:linear-gradient(135deg,#fbbf24,#d97706);color:#fff" title="حالت آفلاین">
        <i class="ph ph-wifi-slash"></i>
      </button>`;

if (buttonRegex.test(html)) {
  html = html.replace(buttonRegex, correctBtn);
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('✅ دکمه آفلاین اصلاح شد');
} else {
  console.log('⚠️ دکمه پیدا نشد');
}

// ═══════════════════════════════════════════
// ۲. اصلاح app2.js
// ═══════════════════════════════════════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');
let changes = 0;

// ۲.۱. اضافه کردن updateOfflineBanner به boot
const bootMarkers = [
  {
    old: "async function boot() {\r\n  // چک آنلاین واقعی\r\n  state.online = await checkRealConnection();\r\n  updateNetBadge();",
    new: "async function boot() {\r\n  // چک آنلاین واقعی\r\n  state.online = await checkRealConnection();\r\n  updateNetBadge();\r\n  updateOfflineBanner();",
    label: 'CRLF'
  },
  {
    old: "async function boot() {\n  // چک آنلاین واقعی\n  state.online = await checkRealConnection();\n  updateNetBadge();",
    new: "async function boot() {\n  // چک آنلاین واقعی\n  state.online = await checkRealConnection();\n  updateNetBadge();\n  updateOfflineBanner();",
    label: 'LF'
  }
];

for (const m of bootMarkers) {
  if (app.includes(m.old)) {
    app = app.replace(m.old, m.new);
    console.log(`✅ updateOfflineBanner به boot اضافه شد (${m.label})`);
    changes++;
    break;
  }
}

// ۲.۲. تقویت updateOfflineBanner برای مقابله با HTML خراب
const oldBannerFn = "async function updateOfflineBanner() {\r\n  const icon = document.getElementById('offlineIconBtn');\r\n  if (!icon) return;\r\n\r\n  if (state.online) {";
const newBannerFn = "async function updateOfflineBanner() {\r\n  const icon = document.getElementById('offlineIconBtn');\r\n  if (!icon) return;\r\n\r\n  // 🛡️ تمیزکاری: اگه متن اضافی داخل دکمه مونده، پاکش کن\r\n  if (icon.textContent && icon.textContent.trim() && !icon.querySelector('i')) {\r\n    icon.innerHTML = '<i class=\"ph ph-wifi-slash\"></i>';\r\n  }\r\n\r\n  if (state.online) {";

if (app.includes(oldBannerFn)) {
  app = app.replace(oldBannerFn, newBannerFn);
  console.log('✅ updateOfflineBanner تقویت شد');
  changes++;
} else {
  // LF version
  const oldBannerLF = "async function updateOfflineBanner() {\n  const icon = document.getElementById('offlineIconBtn');\n  if (!icon) return;\n\n  if (state.online) {";
  const newBannerLF = "async function updateOfflineBanner() {\n  const icon = document.getElementById('offlineIconBtn');\n  if (!icon) return;\n\n  // 🛡️ تمیزکاری: اگه متن اضافی داخل دکمه مونده، پاکش کن\n  if (icon.textContent && icon.textContent.trim() && !icon.querySelector('i')) {\n    icon.innerHTML = '<i class=\"ph ph-wifi-slash\"></i>';\n  }\n\n  if (state.online) {";
  if (app.includes(oldBannerLF)) {
    app = app.replace(oldBannerLF, newBannerLF);
    console.log('✅ updateOfflineBanner تقویت شد (LF)');
    changes++;
  }
}

if (changes > 0) {
  fs.writeFileSync(appPath, app, 'utf8');
  console.log(`✅ app2.js ذخیره شد (${changes} تغییر)`);
} else {
  console.log('⚠️ هیچ تغییری در app2.js اعمال نشد');
}

// ═══════════════════════════════════════════
// ۳. CACHE_VERSION
// ═══════════════════════════════════════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');