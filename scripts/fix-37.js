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
// ۱. رفع خطای uInit
// ═══════════════════════════════════════════

// ۱.۱. حذف تعریف uInit
const oldLine1 = "const wName = $('#welcomeName'), wRole = $('#welcomeRole'), uInit = $('#userInitial');";
const newLine1 = "const wName = $('#welcomeName'), wRole = $('#welcomeRole');";

if (app.includes(oldLine1)) {
  app = app.replace(oldLine1, newLine1);
  console.log('✅ ۱. تعریف uInit حذف شد');
  changes++;
} else {
  console.log('⏭️ ۱. تعریف uInit نبود');
}

// ۱.۲. حذف خط استفاده از uInit
const lines = app.split('\n');
const fixedLines = lines.filter(function(line) {
  return !line.includes('if (uInit) uInit.textContent');
});
if (fixedLines.length !== lines.length) {
  app = fixedLines.join('\n');
  console.log('✅ ۲. استفاده از uInit حذف شد');
  changes++;
} else {
  console.log('⏭️ ۲. استفاده از uInit نبود');
}

// ═══════════════════════════════════════════
// ۲. رفع خطای getToken — اضافه کردن تابع محلی
// ═══════════════════════════════════════════

if (!app.includes('function getToken()')) {
  // اضافه کردن تابع getToken قبل از استفاده از اون
  // پیدا کردن آخرین boot(); یا جای مناسب
  
  const tokenFunc = `
// ─── دسترسی به توکن احراز هویت ───
function getToken() {
  try {
    const raw = localStorage.getItem('anbar_auth_v1');
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && data.token ? data.token : null;
  } catch(e) { return null; }
}

`;

  // قبل از خط اول استفاده
  const marker = "      const token = getToken();";
  if (app.includes(marker)) {
    app = app.replace(marker, tokenFunc + marker);
    console.log('✅ ۳. تابع getToken اضافه شد (قبل از استفاده)');
    changes++;
  } else {
    // قبل از boot()
    const bootMarker = '\nboot();';
    if (app.includes(bootMarker)) {
      app = app.replace(bootMarker, tokenFunc + '\nboot();');
      console.log('✅ ۳. تابع getToken اضافه شد (قبل از boot)');
      changes++;
    } else {
      console.error('❌ جای اضافه کردن getToken پیدا نشد');
    }
  }
} else {
  console.log('⏭️ ۳. تابع getToken از قبل هست');
}

fs.writeFileSync(appPath, app, 'utf8');
console.log(`\n✅ تمام! (${changes} تغییر)`);