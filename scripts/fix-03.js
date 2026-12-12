// ============================================================
// fix-03.js — حذف بلوک تکراری note_upsert در applyPendingOpLocal
// ============================================================
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'public', 'app2.js');
const backupDir = path.join(__dirname, 'backups');

if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const backupName = `app2.js.${ts}.bak`;
fs.copyFileSync(filePath, path.join(backupDir, backupName));
console.log(`💾 بکاپ: ${backupName}\n`);

let content = fs.readFileSync(filePath, 'utf8');

// موقعیت quotation_delete
const quotationDeletePos = content.indexOf("case 'quotation_delete':");
if (quotationDeletePos === -1) {
  console.error('❌ case quotation_delete پیدا نشد');
  process.exit(1);
}
console.log(`✅ quotation_delete در بایت ${quotationDeletePos}`);

// اولین note_upsert بعد از quotation_delete
const p2 = content.indexOf("case 'note_upsert':", quotationDeletePos);
if (p2 === -1) {
  console.error('❌ اولین note_upsert بعد از quotation_delete پیدا نشد');
  process.exit(1);
}
console.log(`✅ اولین note_upsert بعد از quotation_delete در بایت ${p2}`);

// دومین note_upsert بعد از p2
const p3 = content.indexOf("case 'note_upsert':", p2 + 10);
if (p3 === -1) {
  console.error('❌ دومین note_upsert پیدا نشد');
  process.exit(1);
}
console.log(`✅ دومین note_upsert در بایت ${p3}`);

// شروع بلوک تکراری: از ابتدای خط p2
let start = p2;
while (start > 0 && content[start - 1] !== '\n') start--;

// پایان بلوک تکراری: از ابتدای خط p3
let end = p3;
while (end > 0 && content[end - 1] !== '\n') end--;

const removedBytes = end - start;
console.log(`\n🗑️ حذف ${removedBytes} بایت\n`);
console.log('--- محتوای حذف‌شده ---');
console.log(content.slice(start, end));
console.log('--- پایان محتوای حذف‌شده ---\n');

content = content.slice(0, start) + content.slice(end);
fs.writeFileSync(filePath, content, 'utf8');

// تأیید نهایی
const remainingCount = (content.match(/case 'note_upsert'/g) || []).length;
console.log(`💾 ذخیره شد.`);
console.log(`🔢 تعداد case note_upsert باقی‌مانده: ${remainingCount} (باید ۲ باشه)`);
console.log('✅ تمام!');