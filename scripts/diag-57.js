const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const app = fs.readFileSync(appPath, 'utf8');

console.log('🔍 بررسی مارکرها:\n');

['__quickInvoiceInjected', '__quickInvoiceStep2', 'quickInvoiceBtn', 'startQuickInvoice'].forEach(function(m) {
  const count = (app.split(m).length - 1);
  console.log('   "' + m + '": ' + count + ' مورد');
});

console.log('\n🔍 بررسی توابع:\n');

['function startQuickInvoice()', 'function startNewInvoice(preCustomerId', 'async function saveInvoice()', 'function openInvoiceBuilder()'].forEach(function(m) {
  const count = (app.split(m).length - 1);
  console.log('   "' + m + '": ' + count + ' مورد');
});

console.log('\n🔍 بررسی شرط _isQuick:\n');

const isQuickCount = (app.split('_isQuick').length - 1);
console.log('   "_isQuick": ' + isQuickCount + ' مورد');