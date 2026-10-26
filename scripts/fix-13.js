const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');

fs.copyFileSync(htmlPath, path.join(backupDir, `index.html.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let html = fs.readFileSync(htmlPath, 'utf8');

// حذف دکمه notesBtn با regex (بدون وابستگی به فارسی)
const notesBtnRegex = /\s*<button id="notesBtn"[^>]*>[\s\S]*?<\/button>/;

if (!notesBtnRegex.test(html)) {
  console.log('⚠️ دکمه پیدا نشد');
  process.exit(1);
}

html = html.replace(notesBtnRegex, '');
fs.writeFileSync(htmlPath, html, 'utf8');
console.log('✅ دکمه یادداشت از هدر حذف شد');

// تأیید
const verify = fs.readFileSync(htmlPath, 'utf8');
if (verify.includes('id="notesBtn"')) {
  console.error('❌ هنوز هست!');
  process.exit(1);
} else {
  console.log('✅ تأیید: دیگه نیست');
}