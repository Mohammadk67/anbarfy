const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const app = fs.readFileSync(appPath, 'utf8');

// پیدا کردن boot
const idx = app.indexOf('async function boot()');
if (idx === -1) {
  console.log('❌ boot پیدا نشد');
  process.exit(1);
}

// پیدا کردن پایان
let depth = 0;
let i = idx;
let foundStart = false;
let end = -1;
while (i < app.length) {
  if (app[i] === '{') { depth++; foundStart = true; }
  else if (app[i] === '}') {
    depth--;
    if (foundStart && depth === 0) { end = i + 1; break; }
  }
  i++;
}

console.log('🔍 محتوای تابع boot():\n');
console.log(app.slice(idx, end));
console.log('\n');

// پیدا کردن checkRealConnection
console.log('🔍 checkRealConnection:');
console.log(app.includes('function checkRealConnection') ? '✅ وجود دارد' : '❌ وجود ندارد');

// listener online
console.log('\n🔍 listener online:');
const onlineListeners = (app.match(/addEventListener\('online'/g) || []).length;
console.log('تعداد: ' + onlineListeners);