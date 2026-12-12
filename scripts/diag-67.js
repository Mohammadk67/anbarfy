const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const cssPath = path.join(__dirname, '..', 'public', 'style.css');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');

const app = fs.readFileSync(appPath, 'utf8');
const css = fs.readFileSync(cssPath, 'utf8');
const html = fs.readFileSync(htmlPath, 'utf8');

console.log('═══════════════════════════════════════════');
console.log('🔍 تشخیص مشکل چیدمان صفحه‌ها');
console.log('═══════════════════════════════════════════\n');

// ═══ ۱. صفحه‌های HTML ═══
console.log('📄 صفحه‌های توی index.html:\n');
const pageRegex = /id="page-([a-z]+)"/g;
let match;
const pages = [];
while ((match = pageRegex.exec(html)) !== null) {
  pages.push(match[1]);
}
console.log('   ' + pages.join(', '));
console.log('   تعداد: ' + pages.length + '\n');

// ═══ ۲. تابع nav ═══
console.log('📄 تابع nav():\n');
const navIdx = app.indexOf('function nav(page');
if (navIdx !== -1) {
  const navEnd = app.indexOf('\n}', navIdx);
  console.log(app.slice(navIdx, navEnd + 2));
} else {
  console.log('❌ nav پیدا نشد');
}
console.log('\n');

// ═══ ۳. CSS مربوط به page ═══
console.log('📄 CSS مربوط به .page:\n');
const cssPageRegex = /[^\n]*\.page[^{]*\{[^}]*\}/g;
let cssMatch;
let found = 0;
while ((cssMatch = cssPageRegex.exec(css)) !== null) {
  console.log('   ' + cssMatch[0].replace(/\s+/g, ' ').slice(0, 200));
  found++;
}
console.log('\n   تعداد قوانین: ' + found + '\n');

// ═══ ۴. بررسی !important در CSS ═══
console.log('📄 جستجوی !important مربوط به page:\n');
const lines = css.split('\n');
let importantCount = 0;
lines.forEach(function(line, i) {
  if (line.includes('#page-') && line.includes('display') && line.includes('!important')) {
    console.log('   خط ' + (i+1) + ': ' + line.trim());
    importantCount++;
  }
});
console.log('\n   تعداد: ' + importantCount + '\n');

// ═══ ۵. بررسی duplicate active class CSS ═══
console.log('📄 جستجوی .page.active:\n');
const activeMatches = css.match(/\.page\.active[^{]*\{[^}]*\}/g);
if (activeMatches) {
  activeMatches.forEach(function(m) {
    console.log('   ' + m.replace(/\s+/g, ' ').slice(0, 200));
  });
} else {
  console.log('   ❌ پیدا نشد');
}