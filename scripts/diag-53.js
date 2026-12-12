const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const html = fs.readFileSync(htmlPath, 'utf8');
const app = fs.readFileSync(appPath, 'utf8');

console.log('═══════════════════════════════════════════════');
console.log('🔍 تشخیص marker ها برای فیچر فاکتور سریع');
console.log('═══════════════════════════════════════════════\n');

// ═══ ۱. در HTML ═══
console.log('📄 index.html:\n');

const markers1 = [
  ['<button id="newInvoiceBtn"', 'newInvoiceBtn'],
  ['<button id="newQuotationBtn"', 'newQuotationBtn'],
  ['id="invoiceList"', 'invoiceList']
];

markers1.forEach(function(item) {
  const found = html.indexOf(item[0]) !== -1;
  console.log((found ? '✅' : '❌') + ' ' + item[1]);
});

// ═══ ۲. در app2.js ═══
console.log('\n📄 app2.js:\n');

const markers2 = [
  ["function nextInvoiceNo()", 'nextInvoiceNo'],
  ["function startNewInvoice(preCustomerId", 'startNewInvoice'],
  ["function openInvoiceBuilder()", 'openInvoiceBuilder'],
  ["async function saveInvoice()", 'saveInvoice'],
  ["const invoiceNo = nextInvoiceNo();", 'invoiceNo در saveInvoice'],
  ["function renderInvoices()", 'renderInvoices'],
  ["function showInvoice(invoiceId)", 'showInvoice'],
  ["function askPaymentForInvoice(inv)", 'askPaymentForInvoice'],
  ["function finalizeInvoice(invoiceId, mode)", 'finalizeInvoice'],
  ["$('#newInvoiceBtn')?.addEventListener", 'listener newInvoiceBtn']
];

markers2.forEach(function(item) {
  const found = app.indexOf(item[0]) !== -1;
  console.log((found ? '✅' : '❌') + ' ' + item[1]);
});

// ═══ ۳. چک faNum برای شماره فاکتور ═══
console.log('\n📄 استفاده از faNum برای شماره فاکتور:\n');

const invoiceNoUsages = [
  'faNum(inv.no)',
  'faNum(q.no)',
  'faNum(invoiceNo)',
  'faNum(quotationNo)'
];

invoiceNoUsages.forEach(function(s) {
  const count = (app.split(s).length - 1);
  console.log('   ' + s + ': ' + count + ' مورد');
});

console.log('\n═══════════════════════════════════════════════');
console.log('✅ تشخیص تموم شد');
console.log('═══════════════════════════════════════════════');