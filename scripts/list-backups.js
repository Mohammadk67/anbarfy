const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const backups = fs.readdirSync(backupDir)
  .filter(f => f.startsWith('app2.js.') && f.endsWith('.bak'))
  .map(f => ({
    name: f,
    time: fs.statSync(path.join(backupDir, f)).mtime
  }))
  .sort((a, b) => b.time - a.time);

console.log('📋 لیست بکاپ‌های app2.js (جدید به قدیم):\n');
backups.slice(0, 15).forEach((b, i) => {
  const d = b.time;
  const date = d.toLocaleString('en-GB', { timeZone: 'Asia/Tehran' });
  console.log(`${i + 1}. ${date}  →  ${b.name}`);
});