const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const backups = fs.readdirSync(backupDir)
  .filter(f => f.startsWith('app2.js.') && f.endsWith('.bak'))
  .map(f => ({
    name: f,
    fullPath: path.join(backupDir, f),
    time: fs.statSync(path.join(backupDir, f)).mtime
  }))
  .sort((a, b) => b.time - a.time);

console.log('📋 بررسی ۱۰ بکاپ اخیر:\n');

backups.slice(0, 10).forEach((b, i) => {
  const content = fs.readFileSync(b.fullPath, 'utf8');
  const hasFix06 = content.includes('__anbarHistoryReady');
  const mark = hasFix06 ? '❌ دارد' : '✅ ندارد';
  const date = b.time.toISOString().replace('T', ' ').slice(0, 19);
  console.log(`${i + 1}. ${date} UTC  |  fix-06: ${mark}  |  ${b.name}`);
});

// پیدا کردن بهترین بکاپ
const goodBackup = backups.find(b => {
  const content = fs.readFileSync(b.fullPath, 'utf8');
  return !content.includes('__anbarHistoryReady');
});

console.log('\n' + '='.repeat(70));
if (goodBackup) {
  console.log(`🎯 بکاپ پیشنهادی: ${goodBackup.name}`);
  console.log(`\nبرای بازگردانی، این دستور رو بزن:`);
  console.log(`\ncopy /Y "scripts\\backups\\${goodBackup.name}" "public\\app2.js"`);
} else {
  console.log('❌ هیچ بکاپی بدون fix-06 پیدا نشد');
}
console.log('='.repeat(70));