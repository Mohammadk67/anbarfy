const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');

// پیدا کردن خط مشکل‌دار
const brokenLine = "    const isNetErr = error.message && /failed to fetch|networkerror|load failed|timeout|aborted|connection/i.test(error.message);";

if (!app.includes(brokenLine)) {
  console.error('❌ خط مشکل‌دار پیدا نشد');
  // شاید CRLF باشه
  const brokenLineCRLF = "    const isNetErr = error.message && /failed to fetch|networkerror|load failed|timeout|aborted|connection/i.test(error.message);\r";
  if (app.includes(brokenLineCRLF)) {
    const fixed = "    const isNetErr = error && error.message && /failed to fetch|networkerror|load failed|timeout|aborted|connection/i.test(error.message);\r";
    app = app.replace(brokenLineCRLF, fixed);
    console.log('✅ خط اصلاح شد (CRLF)');
  } else {
    process.exit(1);
  }
} else {
  const fixed = "    const isNetErr = error && error.message && /failed to fetch|networkerror|load failed|timeout|aborted|connection/i.test(error.message);";
  app = app.replace(brokenLine, fixed);
  console.log('✅ خط اصلاح شد');
}

// چک نهایی
const ok = app.includes("const isNetErr = error && error.message &&");
console.log(`📊 بررسی: ${ok ? 'درست ✅' : 'مشکل'}`);

fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ تمام!');