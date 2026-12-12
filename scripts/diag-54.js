const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const html = fs.readFileSync(htmlPath, 'utf8');
const app = fs.readFileSync(appPath, 'utf8');

console.log('═══════════════════════════════════════════════');
console.log('🔍 تشخیص دقیق‌تر');
console.log('═══════════════════════════════════════════════\n');

// ═══ ۱. محتوای بخش فاکتورها در HTML ═══
console.log('📄 بخش فاکتورها در index.html:\n');
const invSection = html.indexOf('id="page-invoices"');
if (invSection !== -1) {
  const endSection = html.indexOf('</section>', invSection);
  console.log(html.slice(invSection, endSection + 10));
} else {
  console.log('❌ page-invoices پیدا نشد');
}

console.log('\n\n');

// ═══ ۲. محتوای saveInvoice ═══
console.log('📄 محتوای saveInvoice:\n');
const saveInvIdx = app.indexOf('async function saveInvoice()');
if (saveInvIdx !== -1) {
  // پیدا کردن پایان تابع
  let depth = 0;
  let i = saveInvIdx;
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
  console.log(app.slice(saveInvIdx, end));
} else {
  console.log('❌ saveInvoice پیدا نشد');
}

console.log('\n\n');

// ═══ ۳. جستجوی payment_type و paid_amount ═══
console.log('📄 جستجوی کلمات کلیدی:\n');
['payment_type', 'paid_amount', 'پرداخت', 'نقد', 'credit', 'cash'].forEach(function(kw) {
  const count = (app.split(kw).length - 1);
  console.log('   "' + kw + '": ' + count + ' مورد');
});