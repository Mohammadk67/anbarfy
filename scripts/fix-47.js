const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const apiPath = path.join(__dirname, '..', 'public', 'api.js');

fs.copyFileSync(apiPath, path.join(backupDir, `api.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let api = fs.readFileSync(apiPath, 'utf8');

// پیدا کردن signOut
const signOutRegex = /(async signOut\(\) \{[\s\S]*?clearOfflineCreds\(\);\s*\n)/;

if (!signOutRegex.test(api)) {
  console.error('❌ الگوی signOut پیدا نشد');
  process.exit(1);
}

// حذف clearOfflineCreds
api = api.replace(signOutRegex, function(match) {
  return match.replace('clearOfflineCreds();', '// clearOfflineCreds(); // 🔓 پاک نمیشه — برای ورود آفلاین لازمه');
});

console.log('✅ clearOfflineCreds از signOut حذف شد');

// چک
const stillHas = api.includes('clearOfflineCreds();') && !api.includes('// clearOfflineCreds();');
console.log(`📊 clearOfflineCreds فعال: ${stillHas ? 'بله (باید نه)' : 'خیر ✅'}`);

fs.writeFileSync(apiPath, api, 'utf8');
console.log('✅ تمام!');