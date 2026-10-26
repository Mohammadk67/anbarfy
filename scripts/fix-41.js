const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');
let changes = 0;

// ═══════════════════════════════════════════
// ۱. اضافه کردن skippedCount
// ═══════════════════════════════════════════
if (app.includes("let successCount = 0, failCount = 0, quarantinedCount = 0;")) {
  app = app.replace(
    "let successCount = 0, failCount = 0, quarantinedCount = 0;",
    "let successCount = 0, failCount = 0, quarantinedCount = 0, skippedCount = 0;"
  );
  console.log('✅ ۱. skippedCount اضافه شد');
  changes++;
} else {
  console.log('⏭️ ۱. شمارنده‌ها قبلاً تغییر کرده');
}

// ═══════════════════════════════════════════
// ۲. چک nextRetry — بعد از quarantinedCount++
// ═══════════════════════════════════════════
// از indexOf استفاده می‌کنیم
const quarantineMarker = "quarantinedCount++;";
const quarantineIdx = app.indexOf(quarantineMarker);

if (quarantineIdx === -1) {
  console.error('❌ quarantinedCount++ پیدا نشد');
  process.exit(1);
}

// پیدا کردن continue بعد از quarantinedCount
const afterQuarantine = app.indexOf("continue;", quarantineIdx);
if (afterQuarantine === -1) {
  console.error('❌ continue بعد از quarantinedCount پیدا نشد');
  process.exit(1);
}

// پیدا کردن } بعد از continue
const closeBraceIdx = app.indexOf("}", afterQuarantine);
if (closeBraceIdx === -1) {
  console.error('❌ } بعد از continue پیدا نشد');
  process.exit(1);
}

// درج کد nextRetry بعد از }
const nextRetryCode = `

    if (op._nextRetry && op._nextRetry > Date.now()) {
      skippedCount++;
      continue;
    }`;

// اگه از قبل نبود، درج کن
if (!app.includes('op._nextRetry && op._nextRetry > Date.now()')) {
  app = app.slice(0, closeBraceIdx + 1) + nextRetryCode + app.slice(closeBraceIdx + 1);
  console.log('✅ ۲. چک nextRetry اضافه شد');
  changes++;
} else {
  console.log('⏭️ ۲. چک nextRetry قبلاً هست');
}

// ═══════════════════════════════════════════
// ۳. محاسبه backoff در catch
// ═══════════════════════════════════════════
const failMarker = "const newFailCount = (op._failCount || 0) + 1;";
const failIdx = app.indexOf(failMarker);

if (failIdx === -1) {
  console.error('❌ newFailCount پیدا نشد');
  process.exit(1);
}

// پیدا کردن updatePendingOp بعد از newFailCount
const updateIdx = app.indexOf("await updatePendingOp(op.id, {", failIdx);
if (updateIdx === -1) {
  console.error('❌ updatePendingOp پیدا نشد');
  process.exit(1);
}

// اضافه کردن محاسبه backoff قبل از updatePendingOp
const backoffCode = `const backoffMs = Math.pow(2, newFailCount - 1) * 1000;
      const nextRetry = Date.now() + backoffMs;
      `;

if (!app.includes('const backoffMs = Math.pow(2, newFailCount - 1) * 1000;')) {
  app = app.slice(0, updateIdx) + backoffCode + app.slice(updateIdx);
  console.log('✅ ۳. محاسبه backoff اضافه شد');
  changes++;
} else {
  console.log('⏭️ ۳. backoff قبلاً هست');
}

// ═══════════════════════════════════════════
// ۴. اضافه کردن nextRetry به updatePendingOp
// ═══════════════════════════════════════════
const oldPayload = `_failCount: newFailCount,
          _lastError: String(err.message || err).slice(0, 200)`;

const newPayload = `_failCount: newFailCount,
          _lastError: String(err.message || err).slice(0, 200),
          _lastAttempt: Date.now(),
          _nextRetry: nextRetry`;

if (app.includes(oldPayload)) {
  app = app.replace(oldPayload, newPayload);
  console.log('✅ ۴. nextRetry به payload اضافه شد');
  changes++;
} else {
  console.log('⏭️ ۴. payload قبلاً تغییر کرده یا pattern پیدا نشد');
}

// ═══════════════════════════════════════════
// ۵. CACHE_VERSION
// ═══════════════════════════════════════════
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
fs.copyFileSync(swPath, path.join(backupDir, `service-worker.js.${ts}.bak`));
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ ۵. CACHE_VERSION به‌روز شد');

fs.writeFileSync(appPath, app, 'utf8');
console.log(`\n✅ تمام! (${changes} تغییر)`);