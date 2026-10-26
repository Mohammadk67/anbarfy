const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const workerPath = path.join(__dirname, '..', '_worker.js');

fs.copyFileSync(workerPath, path.join(backupDir, `_worker.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let worker = fs.readFileSync(workerPath, 'utf8');

// ═══════════════════════════════════════════
// ۱. حذف کامنت‌های تکراری (regex)
// ═══════════════════════════════════════════
const commentRegex = /  async fetch\(request, env, ctx\) \{\r?\n    \/\/ Cron Trigger handler\r?\n    \/\/ \(بدون تغییر\)\r?\n    \/\/ Cron Trigger handler\r?\n    \/\/ \(بدون تغییر\)\r?\n    const url = new URL\(request\.url\);/;

if (commentRegex.test(worker)) {
  worker = worker.replace(commentRegex, `  async fetch(request, env, ctx) {\n    const url = new URL(request.url);`);
  console.log('✅ ۱. کامنت‌های تکراری حذف شد');
} else {
  console.log('⏭️ ۱. کامنت تکراری پیدا نشد — ادامه');
}

// ═══════════════════════════════════════════
// ۲. اضافه کردن async scheduled (regex)
// ═══════════════════════════════════════════
const endRegex = /(\s+catch \(e\) \{\r?\n      console\.error\('Worker error:', e\);\r?\n      return json\(\{ error: e\.message \|\| 'خطای سرور' \}, 500\);\r?\n    \}\r?\n  \})(\r?\n\};)/;

if (!endRegex.test(worker)) {
  console.error('❌ ۲. انتهای فایل پیدا نشد');
  // نمایش دقیق ۱۵ خط آخر
  const lines = worker.split('\n');
  console.log('\n📄 آخرین ۱۵ خط:');
  for (let i = Math.max(0, lines.length - 15); i < lines.length; i++) {
    console.log((i+1) + ': ' + JSON.stringify(lines[i]));
  }
  process.exit(1);
}

const scheduledCode = `,

  // ═══════════════════════════════════════════════════════════
  // Cron Trigger — بکاپ خودکار روزانه
  // 30 22 * * * UTC = 2:00 بامداد ایران
  // ═══════════════════════════════════════════════════════════
  async scheduled(event, env, ctx) {
    console.log('[cron] بکاپ تلگرام:', new Date().toISOString());
    ctx.waitUntil(
      sendTelegramBackup(env, true)
        .then(function(result) {
          console.log('[cron] نتیجه:', JSON.stringify(result));
        })
        .catch(function(err) {
          console.error('[cron] خطا:', err.message || err);
        })
    );
  }`;

worker = worker.replace(endRegex, '$1' + scheduledCode + '$2');
console.log('✅ ۲. async scheduled اضافه شد');

// تأیید
console.log('\n📊 بررسی:');
console.log('   async scheduled: ' + (worker.includes('async scheduled') ? '✅' : '❌'));
console.log('   sendTelegramBackup: ' + (worker.includes('async function sendTelegramBackup') ? '✅' : '❌'));

fs.writeFileSync(workerPath, worker, 'utf8');
console.log('\n✅ تمام!');