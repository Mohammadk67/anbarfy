const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');

// استفاده از indexOf برای پیدا کردن هر دو مورد
const search = "const AUDIT_KEY = 'anbar_audit_v1';";
const positions = [];
let pos = 0;
while ((pos = app.indexOf(search, pos)) !== -1) {
  positions.push(pos);
  pos += search.length;
}

console.log(`🔢 تعداد: ${positions.length}`);
positions.forEach(p => {
  const line = app.slice(0, p).split('\n').length;
  console.log(`   خط ${line} (بایت ${p})`);
});

if (positions.length < 2) {
  console.log('⚠️ فقط ۱ مورد هست');
  process.exit(0);
}

// حذف مورد دوم
const second = positions[1];
app = app.slice(0, second) + "// [fix-32 removed duplicate] // const AUDIT_KEY = ..." + app.slice(second + search.length);

// چک
const finalCount = (app.split(search).length - 1);
console.log(`\n📊 باقی‌مانده: ${finalCount}`);
fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ تمام!');