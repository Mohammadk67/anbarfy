const fs = require('fs');
const path = require('path');

const workerPath = path.join(__dirname, '..', '_worker.js');
const worker = fs.readFileSync(workerPath, 'utf8');
const lines = worker.split('\n');

console.log('🔍 بررسی _worker.js:\n');

// بررسی توابع
console.log('📌 توابع موجود:');
['async function sendTelegramBackup', 'async function handleRestore', 'async scheduled', 'async fetch'].forEach(function(fn) {
  console.log('   ' + fn + ': ' + (worker.includes(fn) ? '✅' : '❌'));
});

console.log('\n📌 endpoint ها:');
['/api/backup/telegram', '/api/restore', '/api/health', '/api/sync'].forEach(function(ep) {
  console.log('   ' + ep + ': ' + (worker.includes(ep) ? '✅' : '❌'));
});

// نمایش انتهای فایل
console.log('\n📌 انتهای فایل (آخرین ۴۰ خط):\n');
const start = Math.max(0, lines.length - 40);
for (let i = start; i < lines.length; i++) {
  if (lines[i] !== undefined) {
    console.log((i + 1) + ': ' + lines[i].slice(0, 130));
  }
}