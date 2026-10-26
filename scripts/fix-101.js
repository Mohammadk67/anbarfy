const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, 'app2.js.' + ts + '.bak'));
console.log('💾 بکاپ گرفته شد');

let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__printDebtInjected')) {
  console.log('⏭️ قبلاً اضافه شده');
  process.exit(0);
}

// پیدا کردن showInvoice و تزریق کد محاسبه بدهی
const targetMarker = "  const viewHtml = `\r\n    <div class=\"invoice-view\" id=\"pdfContent\">";
const targetMarkerLF = "  const viewHtml = `\n    <div class=\"invoice-view\" id=\"pdfContent\">";

let replaced = false;

// محاسبه بدهی قبل از ساخت viewHtml
const debtCalcCode = `
  // ✅ محاسبه بدهی مشتری برای چاپ
  let debtHtml = '';
  if (inv.type === 'sale' && inv.customer_id) {
    const bal = customerBalance(inv.customer_id);
    const prevDebt = bal.balance - (Number(inv.final) || 0);
    const totalDebt = bal.balance;
    if (prevDebt > 0 || totalDebt > 0) {
      debtHtml = \`
        <div style="margin-top:14px;padding:10px 12px;background:rgba(79,70,229,.06);border-radius:8px;border:1px solid rgba(79,70,229,.15);font-size:11.5px;direction:rtl;text-align:right">
          <div style="font-weight:800;margin-bottom:6px;color:#1e293b"><i class="ph ph-chart-bar"></i> وضعیت حساب مشتری</div>
          <div style="display:flex;justify-content:space-between;margin-bottom:3px"><span>بدهی قبلی:</span><b>\${faNum(Math.max(0, prevDebt))} تومان</b></div>
          <div style="display:flex;justify-content:space-between;margin-bottom:3px"><span>مبلغ این فاکتور:</span><b>\${faNum(inv.final)} تومان</b></div>
          <div style="display:flex;justify-content:space-between;padding-top:6px;border-top:1px dashed rgba(79,70,229,.2);margin-top:6px"><span style="font-weight:800">بدهی کل:</span><b style="font-size:13px;color:#dc2626">\${faNum(Math.max(0, totalDebt))} تومان</b></div>
        </div>\`;
    }
  }

  const viewHtml = \``;

if (app.includes(targetMarker)) {
  app = app.replace(targetMarker, debtCalcCode);
  replaced = true;
} else if (app.includes(targetMarkerLF)) {
  app = app.replace(targetMarkerLF, debtCalcCode.replace(/\n/g, '\n'));
  replaced = true;
}

if (!replaced) {
  console.error('❌ marker پیدا نشد');
  process.exit(1);
}

// حالا debtHtml رو توی viewHtml قرار بده (قبل از امضا)
const signMarker = '      <div class="invoice-view-sign">';
const signMarkerLF = '      <div class="invoice-view-sign">';

let injectedDebt = false;
if (app.includes(signMarker)) {
  // اولین باری که بعد از viewHtml هست رو پیدا کن
  const viewHtmlIdx = app.indexOf(debtCalcCode);
  const signIdx = app.indexOf(signMarker, viewHtmlIdx);
  if (signIdx !== -1) {
    app = app.slice(0, signIdx) + '      ${debtHtml}\r\n' + app.slice(signIdx);
    injectedDebt = true;
  }
}

if (!injectedDebt) {
  // با LF
  const viewHtmlIdx = app.indexOf(debtCalcCode);
  const signIdx = app.indexOf(signMarkerLF, viewHtmlIdx);
  if (signIdx !== -1) {
    app = app.slice(0, signIdx) + '      ${debtHtml}\n' + app.slice(signIdx);
    injectedDebt = true;
  }
}

if (injectedDebt) {
  console.log('✅ بدهی به فاکتور چاپی اضافه شد');
} else {
  console.log('⚠️ نتوانستیم بدهی را در viewHtml قرار دهیم');
}

app += '\nwindow.__printDebtInjected = true;\n';

fs.writeFileSync(appPath, app, 'utf8');

// CACHE_VERSION
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
fs.copyFileSync(swPath, path.join(backupDir, 'service-worker.js.' + ts + '.bak'));
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, "const CACHE_VERSION = 'v" + Date.now() + "';");
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');