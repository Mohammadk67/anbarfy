const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'public', 'app2.js');
const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
fs.copyFileSync(filePath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let content = fs.readFileSync(filePath, 'utf8');

const marker = "if (d._from_quotation) {";
const first = content.indexOf(marker);
const second = content.indexOf(marker, first + 10);

if (second === -1) {
  console.error('❌ دو تا نبود');
  process.exit(1);
}

// پایان بلوک دوم رو پیدا کن: تا state.invDraft = null;
const endMarker = "state.invDraft = null;";
const end = content.indexOf(endMarker, second);

if (end === -1) {
  console.error('❌ state.invDraft پیدا نشد');
  process.exit(1);
}

// به ابتدای خط دوم برو
let start = second;
while (start > 0 && content[start - 1] !== '\n') start--;

console.log(`✂️ حذف ${end - start} بایت`);
content = content.slice(0, start) + content.slice(end);
fs.writeFileSync(filePath, content, 'utf8');
console.log(`✅ تمام!`);