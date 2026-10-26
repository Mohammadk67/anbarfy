const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const app = fs.readFileSync(appPath, 'utf8');

// پیدا کردن openInvoiceBuilder
const idx = app.indexOf('function openInvoiceBuilder()');
if (idx === -1) {
  console.log('❌ پیدا نشد');
  process.exit(1);
}

// پیدا کردن پایان تابع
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

const funcBody = app.slice(idx, end);
const lines = funcBody.split('\n');

console.log('🔍 محتوای openInvoiceBuilder (فقط بخش مشتری):\n');

// نمایش ۳۰ خط اول تابع
for (let j = 0; j < Math.min(40, lines.length); j++) {
  console.log((j + 1) + ': ' + JSON.stringify(lines[j]));
}