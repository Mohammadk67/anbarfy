const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const app = fs.readFileSync(appPath, 'utf8');
const lines = app.split('\n');

// پیدا کردن flushPending
const flushIdx = app.indexOf('async function flushPending()');
if (flushIdx === -1) {
  console.log('❌ flushPending پیدا نشد');
  process.exit(1);
}
const flushLine = app.slice(0, flushIdx).split('\n').length;
console.log('📍 flushPending در خط ' + flushLine);

// نمایش ۵۰ خط بعد از flushPending
console.log('\n=== محتوای flushPending ===\n');
for (let i = flushLine - 1; i < flushLine + 55; i++) {
  if (lines[i] !== undefined) {
    console.log((i + 1) + ': ' + lines[i]);
  }
}