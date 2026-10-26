const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const app = fs.readFileSync(appPath, 'utf8');
const lines = app.split('\n');

console.log('🔍 خطوط کل فایل:', lines.length);
console.log('');

console.log('=== خط 1071 ± 3 ===');
for (let i = 1068; i < 1075; i++) {
  if (lines[i] !== undefined) console.log((i + 1) + ': ' + lines[i]);
}
console.log('');

console.log('=== خط 124 ± 2 ===');
for (let i = 122; i < 127; i++) {
  if (lines[i] !== undefined) console.log((i + 1) + ': ' + lines[i]);
}
console.log('');

console.log('=== خط 7079 ± 5 ===');
for (let i = 7074; i < 7085; i++) {
  if (lines[i] !== undefined) console.log((i + 1) + ': ' + lines[i]);
}
console.log('');

console.log('🔍 جستجوی "uInit":');
let pos = 0;
let count = 0;
while ((pos = app.indexOf('uInit', pos)) !== -1) {
  count++;
  const lineNum = app.slice(0, pos).split('\n').length;
  console.log('   خط ' + lineNum + ': ' + app.slice(pos, app.indexOf('\n', pos)).slice(0, 100));
  pos += 5;
}
if (count === 0) console.log('   (هیچی پیدا نشد)');

console.log('');
console.log('🔍 جستجوی "function getToken":');
const tokenMatches = app.match(/function getToken/g);
console.log('   تعداد: ' + (tokenMatches ? tokenMatches.length : 0));

if (tokenMatches) {
  let p = 0;
  while ((p = app.indexOf('function getToken', p)) !== -1) {
    const lineNum = app.slice(0, p).split('\n').length;
    console.log('   خط ' + lineNum);
    p += 15;
  }
}