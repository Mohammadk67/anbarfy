const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');

fs.copyFileSync(swPath, path.join(backupDir, `service-worker.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let content = fs.readFileSync(swPath, 'utf8');

const oldVersion = /const CACHE_VERSION = 'v\d+';/;
const newVersion = `const CACHE_VERSION = 'v${Date.now()}';`;

if (!oldVersion.test(content)) {
  console.error('❌ CACHE_VERSION پیدا نشد');
  process.exit(1);
}

content = content.replace(oldVersion, newVersion);
fs.writeFileSync(swPath, content, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد به:', newVersion);