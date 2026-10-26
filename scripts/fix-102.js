const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const apiPath = path.join(__dirname, '..', 'public', 'api.js');

fs.copyFileSync(apiPath, path.join(backupDir, 'api.js.' + ts + '.bak'));
console.log('💾 بکاپ api.js گرفته شد');

let api = fs.readFileSync(apiPath, 'utf8');

// تغییر API_BASE
const oldBase = "const API_BASE = '/api';";
const newBase = `const API_BASE = (location.protocol === 'capacitor:' || location.protocol === 'file:') 
  ? 'https://app.diargoostar.ir/api' 
  : '/api';`;

if (api.includes(oldBase)) {
  api = api.replace(oldBase, newBase);
  fs.writeFileSync(apiPath, api, 'utf8');
  console.log('✅ API_BASE برای اندروید اصلاح شد');
} else {
  console.log('⚠️ API_BASE پیدا نشد (شاید قبلاً تغییر کرده)');
}

// CACHE_VERSION
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
fs.copyFileSync(swPath, path.join(backupDir, 'service-worker.js.' + ts + '.bak'));
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, "const CACHE_VERSION = 'v" + Date.now() + "';");
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');