const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const workerPath = path.join(__dirname, '..', '_worker.js');

fs.copyFileSync(workerPath, path.join(backupDir, `_worker.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let worker = fs.readFileSync(workerPath, 'utf8');

// ═══════════════════════════════════════════
// ۱. حذف کامنت‌های تکراری
// ═══════════════════════════════════════════
const oldComments = `  async fetch(request, env, ctx) {
    // Cron Trigger handler
    // (بدون تغییر)
    // Cron Trigger handler
    // (بدون تغییر)
    const url = new URL(request.url);`;

const newComments = `  async fetch(request, env, ctx) {
    const url = new URL(request.url);`;

if (worker.includes(oldComments)) {
  worker = worker.replace(oldComments, newComments);
  console.log('✅ ۱. کامنت‌های تکراری حذف شد');
} else {
  console.log('⚠️ ۱. کامنت تکراری پیدا نشد');
}

// ═══════════════════════════════════════════
// ۲. اضافه کردن async scheduled
// ═══════════════════════════════════════════
const oldEnd = `    } catch (e) {
      console.error('Worker error:', e);
      return json({ error: e.message || 'خطای سرور' }, 500);
    }
  }
};`;

const newEnd = `    } catch (e) {
      console.error('Worker error:', e);
      return json({ error: e.message || 'خطای سرور' }, 500);
    }
  },

  // ═══════════════════════════════════════════════════════════
  // Cron Trigger — بکاپ خودکار روزانه
  // ساعت ۲ بامداد ایران = 30 22 * * * UTC
  // ═══════════════════════════════════════════════════════════
  async scheduled(event, env, ctx) {
    console.log('[cron] بکاپ تلگرام شروع شد:', new Date().toISOString());
    ctx.waitUntil(
      sendTelegramBackup(env, true)
        .then(function(result) {
          console.log('[cron] نتیجه:', JSON.stringify(result));
        })
        .catch(function(err) {
          console.error('[cron] خطا:', err.message || err);
        })
    );
  }
};`;

if (worker.includes(oldEnd)) {
  worker = worker.replace(oldEnd, newEnd);
  console.log('✅ ۲. async scheduled اضافه شد');
} else {
  console.error('❌ ۲. انتهای فایل پیدا نشد');
  process.exit(1);
}

// ═══════════════════════════════════════════
// ۳. تأیید نهایی
// ═══════════════════════════════════════════
const hasScheduled = worker.includes('async scheduled');
const hasBackup = worker.includes('sendTelegramBackup');
console.log('📊 بررسی:');
console.log('   async scheduled: ' + (hasScheduled ? '✅' : '❌'));
console.log('   sendTelegramBackup: ' + (hasBackup ? '✅' : '❌'));

fs.writeFileSync(workerPath, worker, 'utf8');
console.log('\n✅ تمام!');