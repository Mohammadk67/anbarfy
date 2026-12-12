const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const lines = html.split('\n');

// پیدا کردن بخش مشکل‌دار
const bannerIdx = html.indexOf('offline banner حذف شد');
if (bannerIdx === -1) {
  console.log('❌ marker پیدا نشد');
  process.exit(1);
}

const lineNum = html.slice(0, bannerIdx).split('\n').length;
console.log('📍 marker در خط ' + lineNum + '\n');
console.log('=== ۳۰ خط قبل و بعد ===\n');

for (let i = lineNum - 30; i < lineNum + 30; i++) {
  if (lines[i] !== undefined) {
    console.log((i + 1) + ': ' + lines[i].slice(0, 130));
  }
}