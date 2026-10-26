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
// ۱. حذف خط blocking
// ═══════════════════════════════════════════
const blockingLine = "    if (!state.online) throw new Error('برای ورود اولیه به اینترنت نیاز داری.');\n";
if (app.includes(blockingLine)) {
  app = app.replace(blockingLine, '    // چک آنلاین حذف شد — api.js خودش آفلاین رو مدیریت می‌کنه\n');
  console.log('✅ خط blocking حذف شد');
  changes++;
} else {
  // شاید \r\n باشه
  const blockingLineCRLF = "    if (!state.online) throw new Error('برای ورود اولیه به اینترنت نیاز داری.');\r\n";
  if (app.includes(blockingLineCRLF)) {
    app = app.replace(blockingLineCRLF, '    // چک آنلاین حذف شد — api.js خودش آفلاین رو مدیریت می‌کنه\r\n');
    console.log('✅ خط blocking حذف شد (CRLF)');
    changes++;
  } else {
    console.log('⏭️ خط blocking پیدا نشد');
  }
}

// ═══════════════════════════════════════════
// ۲. اصلاح translateAuthError برای پیام آفلاین
// ═══════════════════════════════════════════
const oldTranslate = `function translateAuthError(msg) {
  if (msg.includes('Invalid login credentials')) return 'ایمیل یا رمز عبور اشتباه است';`;

const newTranslate = `function translateAuthError(msg) {
  if (msg.includes('اطلاعات ورود آفلاین مطابقت نداشت')) return 'ایمیل یا رمز اشتباه است (آفلاین)';
  if (msg.includes('Invalid login credentials')) return 'ایمیل یا رمز عبور اشتباه است';`;

if (app.includes(oldTranslate)) {
  app = app.replace(oldTranslate, newTranslate);
  console.log('✅ translateAuthError اصلاح شد');
  changes++;
}

// ═══════════════════════════════════════════
// ۳. اصلاح loadProfile برای fallback به cache آفلاین
// ═══════════════════════════════════════════
const oldLoadProfile = `async function loadProfile(userId) {
  if (!state.online) {
    const cached = localStorage.getItem('anbar_profile_' + userId);
    if (cached) { try { return JSON.parse(cached); } catch (e) {} }
    return null;
  }`;

if (app.includes(oldLoadProfile)) {
  console.log('✅ loadProfile از قبل fallback داره');
} else {
  console.log('⏭️ loadProfile — باید دستی بررسی بشه');
}

// ═══════════════════════════════════════════
// ۴. CACHE_VERSION
// ═══════════════════════════════════════════
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
fs.copyFileSync(swPath, path.join(backupDir, `service-worker.js.${ts}.bak`));
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

fs.writeFileSync(appPath, app, 'utf8');
console.log(`\n✅ تمام! (${changes} تغییر)`);