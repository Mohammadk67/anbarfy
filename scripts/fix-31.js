const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');

// حذف تعریف‌های تکراری
const dupKeys = ['AUDIT_KEY', 'OPP_KEY', 'TG_KEY'];
let totalFixed = 0;

dupKeys.forEach(function(key) {
  const re = new RegExp(`const ${key} = '[^']+';`, 'g');
  const m = app.match(re);
  if (m && m.length > 1) {
    let c = 0;
    app = app.replace(re, function(match) {
      c++;
      if (c === 1) return match;
      return `// [fix-31 removed duplicate] const ${key} = ...;`;
    });
    console.log(`✅ ${key}: ${m.length} → 1 (حذف ${m.length - 1} تکراری)`);
    totalFixed += m.length - 1;
  } else {
    console.log(`✅ ${key}: فقط 1 تعریف`);
  }
});

// چک نهایی
const remaining = (app.match(/const AUDIT_KEY = 'anbar_audit_v1';/g) || []).length;
console.log(`\n📊 AUDIT_KEY باقی‌مانده: ${remaining}`);

fs.writeFileSync(appPath, app, 'utf8');
console.log(`✅ تمام! (${totalFixed} تکراری حذف شد)`);