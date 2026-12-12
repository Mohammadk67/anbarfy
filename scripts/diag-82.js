const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, '..', 'public', 'style.css');
const css = fs.readFileSync(cssPath, 'utf8');

console.log('📊 آمار CSS فعلی:\n');
console.log('   حجم کل: ' + (css.length / 1024).toFixed(1) + ' KB');
console.log('   تعداد خطوط: ' + css.split('\n').length);

// شمارش کامنت‌ها
const comments = css.match(/\/\*[\s\S]*?\*\//g) || [];
const commentSize = comments.reduce((s, c) => s + c.length, 0);
console.log('   کامنت‌ها: ' + comments.length + ' عدد (' + (commentSize / 1024).toFixed(1) + ' KB)');

// شمارش کلاس‌های تکراری
const selectorRegex = /([^{}]+)\{/g;
const selectors = {};
let m;
while ((m = selectorRegex.exec(css)) !== null) {
  const sel = m[1].trim().replace(/\s+/g, ' ');
  if (sel.startsWith('@') || sel === '') continue;
  selectors[sel] = (selectors[sel] || 0) + 1;
}

const duplicates = Object.entries(selectors).filter(([k, v]) => v > 1);
console.log('\n🔍 سلکتورهای تکراری (بیشتر از ۱ بار تعریف شدن):');
duplicates.slice(0, 30).forEach(([sel, count]) => {
  console.log('   ' + count + '× → ' + sel.slice(0, 80));
});
console.log('   ...\n   جمع: ' + duplicates.length + ' سلکتور تکراری');

console.log('\n✅ تشخیص تموم شد');