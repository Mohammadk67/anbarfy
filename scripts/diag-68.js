const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

console.log('🔍 جستجوی page-dashboard:\n');

const dashIdx = html.indexOf('page-dashboard');
if (dashIdx === -1) {
  console.log('❌ page-dashboard پیدا نشد!');
} else {
  console.log('✅ در موقعیت ' + dashIdx);
  // نمایش ۳۰۰ کاراکتر از قبل و بعد
  console.log('\nمحتوا:');
  console.log(html.slice(Math.max(0, dashIdx - 100), dashIdx + 200));
}

console.log('\n\n🔍 جستجوی همه section ها:\n');
const sectionRegex = /<section[^>]*>/g;
let m;
let count = 0;
while ((m = sectionRegex.exec(html)) !== null) {
  count++;
  console.log(count + ': ' + m[0]);
}

console.log('\n\n🔍 جستجوی "dashboard":\n');
let pos = 0;
while ((pos = html.indexOf('dashboard', pos)) !== -1) {
  const line = html.slice(0, pos).split('\n').length;
  console.log('   خط ' + line + ': ' + html.slice(pos, html.indexOf('\n', pos)).slice(0, 100));
  pos += 10;
}