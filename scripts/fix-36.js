const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');

// خط خراب رو درست کن
const broken = "// [fix-31 removed duplicate] const AUDIT_KEY = ...;";
const fixed = "const AUDIT_KEY = 'anbar_audit_v1';";

if (!app.includes(broken)) {
  console.log('⚠️ خط خراب پیدا نشد');
  process.exit(0);
}

const count = (app.split(broken).length - 1);
console.log(`🔢 تعداد خط خراب: ${count}`);

app = app.split(broken).join(fixed);

// چک
const finalCount = (app.match(/const AUDIT_KEY = 'anbar_audit_v1';/g) || []).length;
console.log(`📊 AUDIT_KEY صحیح: ${finalCount}`);

fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ تمام!');