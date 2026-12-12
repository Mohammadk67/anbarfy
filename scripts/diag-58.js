const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const app = fs.readFileSync(appPath, 'utf8');

// پیدا کردن startQuickInvoice
let pos = 0;
let count = 0;
while ((pos = app.indexOf('startQuickInvoice', pos)) !== -1) {
  count++;
  const lineNum = app.slice(0, pos).split('\n').length;
  const lineContent = app.slice(pos, app.indexOf('\n', pos)).slice(0, 120);
  console.log('#' + count + ' — خط ' + lineNum + ': ' + lineContent);
  pos += 20;
}

console.log('\n');

// محتوای خطوط اطراف اولین مورد
const firstIdx = app.indexOf('startQuickInvoice');
if (firstIdx !== -1) {
  const lineNum = app.slice(0, firstIdx).split('\n').length;
  console.log('=== ۱۰ خط قبل و بعد از خط ' + lineNum + ' ===\n');
  const lines = app.split('\n');
  for (let i = lineNum - 10; i < lineNum + 10; i++) {
    if (lines[i] !== undefined) {
      console.log((i + 1) + ': ' + lines[i].slice(0, 130));
    }
  }
}