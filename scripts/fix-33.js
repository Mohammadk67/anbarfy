const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');

// پیدا کردن مرزهای دو بلوک
const startMarker = 'window.__phase5Injected = true;';
const endMarker = 'window.__phase5Final = true;';

const startIdx = app.indexOf(startMarker);
const endIdx = app.indexOf(endMarker);

console.log(`📍 بلوک قدیمی (fix-26): ${startIdx > -1 ? 'پیدا شد' : 'نیست'}`);
console.log(`📍 بلوک جدید (fix-30): ${endIdx > -1 ? 'پیدا شد' : 'نیست'}`);

if (startIdx === -1) {
  console.log('⚠️ بلوک قدیمی وجود نداره — نیازی به حذف نیست');
  process.exit(0);
}

if (endIdx === -1) {
  console.error('❌ بلوک جدید پیدا نشد');
  process.exit(1);
}

if (startIdx > endIdx) {
  console.error('❌ ترتیب نامعتبر');
  process.exit(1);
}

// محاسبه‌ی مرزها (شروع خط و پایان خط)
let realStart = startIdx;
while (realStart > 0 && app[realStart - 1] !== '\n') realStart--;

let realEnd = endIdx;
while (realEnd > 0 && app[realEnd - 1] !== '\n') realEnd--;

const removedSize = realEnd - realStart;
console.log(`🗑️ حذف ${removedSize} بایت (بلوک قدیمی)`);

app = app.slice(0, realStart) + app.slice(realEnd);

// چک نهایی
const finalCountAuditKey = (app.match(/const AUDIT_KEY = 'anbar_audit_v1';/g) || []).length;
const finalCountAuditLog = (app.match(/^function auditLog\(/gm) || []).length;
const finalCountPhase5 = (app.match(/window\.__phase5/g) || []).length;

console.log(`\n📊 بعد از حذف:`);
console.log(`   AUDIT_KEY: ${finalCountAuditKey}`);
console.log(`   auditLog: ${finalCountAuditLog}`);
console.log(`   __phase5 blocks: ${finalCountPhase5}`);

if (finalCountAuditKey !== 1) {
  console.error('⚠️ هنوز تعداد AUDIT_KEY درست نیست');
}
if (finalCountAuditLog !== 1) {
  console.error('⚠️ هنوز تعداد auditLog درست نیست');
}

fs.writeFileSync(appPath, app, 'utf8');
console.log(`\n✅ تمام!`);