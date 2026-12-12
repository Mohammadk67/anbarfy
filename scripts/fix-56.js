const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');

function backup(relPath) {
  const full = path.join(__dirname, '..', relPath);
  const safeName = relPath.replace(/[\\\/]/g, '_');
  fs.copyFileSync(full, path.join(backupDir, `${safeName}.${ts}.bak`));
  console.log(`💾 بکاپ: ${relPath}`);
}

backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__quickInvoiceStep2')) {
  console.log('⏭️ مرحله ۲ قبلاً انجام شده');
  process.exit(0);
}

// ═══════════════════════════════════════════
// ۱. بخش مشتری در openInvoiceBuilder — شرطی
// ═══════════════════════════════════════════
const oldCust = [
  '    <div class="inv-section">',
  '      <div class="inv-section-title"><i class="ph ph-user"></i> مشتری</div>',
  '      <input type="hidden" id="invCustomerId" value="${d.customer_id || \'\'}">',
  '      <div class="prod-picker">',
  '        <button type="button" id="invCustDisplay" class="prod-picker-display">',
  '          ${d.customer_id ? esc(d.customer) + \' <i class="ph ph-caret-down pp-chevron"></i>\' : \'<span class="pp-placeholder">انتخاب مشتری</span> <i class="ph ph-caret-down pp-chevron"></i>\'}',
  '        </button>',
  '      </div>',
  '    </div>'
].join('\r\n');

const newCust = [
  '    <div class="inv-section">',
  '      <div class="inv-section-title"><i class="ph ph-user"></i> مشتری</div>',
  '      ${d._isQuick',
  '        ? `<div style="padding:12px;background:rgba(251,191,36,.08);border-radius:12px;border:1.5px solid rgba(251,191,36,.3)">',
  '            <div style="font-size:11.5px;color:#92400e;font-weight:800;margin-bottom:4px">⚡ مشتری یکبار مصرف</div>',
  '            <div style="font-weight:800;font-size:14px">${esc(d._quickCustomer.name)}</div>',
  '            ${d._quickCustomer.phone ? \'<div style="font-size:12px;color:var(--muted);margin-top:2px">📞 \' + esc(d._quickCustomer.phone) + \'</div>\' : \'\'}',
  '            ${d._quickCustomer.city ? \'<div style="font-size:12px;color:var(--muted)">🏙️ \' + esc(d._quickCustomer.city) + \'</div>\' : \'\'}',
  '          </div>`',
  '        : `<input type="hidden" id="invCustomerId" value="${d.customer_id || \'\'}">',
  '          <div class="prod-picker">',
  '            <button type="button" id="invCustDisplay" class="prod-picker-display">',
  '              ${d.customer_id ? esc(d.customer) + \' <i class="ph ph-caret-down pp-chevron"></i>\' : \'<span class="pp-placeholder">انتخاب مشتری</span> <i class="ph ph-caret-down pp-chevron"></i>\'}',
  '            </button>',
  '          </div>`}',
  '    </div>'
].join('\r\n');

if (!app.includes(oldCust)) {
  console.error('❌ بخش مشتری پیدا نشد');
  process.exit(1);
}
app = app.replace(oldCust, newCust);
console.log('✅ ۱. بخش مشتری شرطی شد');

// ═══════════════════════════════════════════
// ۲. listener invCustDisplay شرطی
// ═══════════════════════════════════════════
const oldListener = [
  "  $('#invCustDisplay').addEventListener('click', () => {",
  "    openCustomerPicker((cust) => {",
  "      state.invDraft.customer_id = cust.id;",
  "      state.invDraft.customer = cust.name;",
  "      $('#invCustomerId').value = cust.id;",
  "      $('#invCustDisplay').innerHTML = `${esc(cust.name)} <i class=\"ph ph-caret-down pp-chevron\"></i>`;",
  "    });",
  "  });"
].join('\r\n');

const newListener = [
  "  if (!d._isQuick) {",
  "    $('#invCustDisplay')?.addEventListener('click', () => {",
  "      openCustomerPicker((cust) => {",
  "        state.invDraft.customer_id = cust.id;",
  "        state.invDraft.customer = cust.name;",
  "        $('#invCustomerId').value = cust.id;",
  "        $('#invCustDisplay').innerHTML = `${esc(cust.name)} <i class=\"ph ph-caret-down pp-chevron\"></i>`;",
  "      });",
  "    });",
  "  }"
].join('\r\n');

if (!app.includes(oldListener)) {
  console.error('❌ listener invCustDisplay پیدا نشد');
  process.exit(1);
}
app = app.replace(oldListener, newListener);
console.log('✅ ۲. listener شرطی شد');

// ═══════════════════════════════════════════
// ۳. saveInvoice — ساخت خودکار مشتری
// ═══════════════════════════════════════════
const oldSaveStart = [
  'async function saveInvoice() {',
  '  const d = state.invDraft;',
  '  if (!d) return;',
  "  if (!d.customer_id) { toast('مشتری را انتخاب کن'); return; }",
  "  if (!d.warehouse_id) { toast('انبار را انتخاب کن'); return; }",
  "  if (!d.items.length) { toast('حداقل یک کالا اضافه کن'); return; }"
].join('\r\n');

const newSaveStart = [
  'async function saveInvoice() {',
  '  const d = state.invDraft;',
  '  if (!d) return;',
  "  if (!d._isQuick && !d.customer_id) { toast('مشتری را انتخاب کن'); return; }",
  "  if (d._isQuick && !d._quickCustomer) { toast('اطلاعات مشتری سریع ناقص است'); return; }",
  "  if (!d.warehouse_id) { toast('انبار را انتخاب کن'); return; }",
  "  if (!d.items.length) { toast('حداقل یک کالا اضافه کن'); return; }",
  '',
  '  if (d._isQuick && !d.customer_id) {',
  '    const quickId = newId();',
  '    const quickPayload = {',
  '      id: quickId,',
  '      name: d._quickCustomer.name,',
  "      phone: d._quickCustomer.phone || '',",
  "      city: d._quickCustomer.city || '',",
  "      address: d._quickCustomer.address || '',",
  "      customer_category: 'یکبار مصرف',",
  "      sale_type: 'retail',",
  '      credit_limit: 0,',
  '      credit_days: 7,',
  '      is_active: true,',
  '      created_by: state.user?.id || null,',
  '      _existing: false',
  '    };',
  "    const quickRes = await pushOp({ type: 'customer_upsert', payload: quickPayload });",
  '    if (quickRes.error) {',
  "      toast('<i class=\"ph ph-warning\"></i> خطا در ساخت مشتری: ' + (quickRes.error.message || ''), 'error');",
  '      return;',
  '    }',
  '    d.customer_id = quickId;',
  '    d.customer = d._quickCustomer.name;',
  '  }'
].join('\r\n');

if (!app.includes(oldSaveStart)) {
  console.error('❌ شروع saveInvoice پیدا نشد');
  process.exit(1);
}
app = app.replace(oldSaveStart, newSaveStart);
console.log('✅ ۳. saveInvoice اصلاح شد');

// ═══════════════════════════════════════════
// ۴. listener دکمه سریع
// ═══════════════════════════════════════════
const listenerMarker = "$('#newInvoiceBtn')?.addEventListener('click', () => startNewInvoice());";
if (app.includes(listenerMarker)) {
  if (!app.includes("$('#quickInvoiceBtn')")) {
    app = app.replace(listenerMarker, listenerMarker + "\r\n$('#quickInvoiceBtn')?.addEventListener('click', () => startQuickInvoice());\r\nwindow.__quickInvoiceStep2 = true;");
    console.log('✅ ۴. listener دکمه سریع اضافه شد');
  } else {
    console.log('⏭️ ۴. listener قبلاً هست');
  }
} else {
  console.error('❌ listener newInvoiceBtn پیدا نشد');
  process.exit(1);
}

fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ app2.js: مرحله ۲ اعمال شد');

// ═══════════════════════════════════════════
// ۵. CACHE_VERSION
// ═══════════════════════════════════════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ ۵. CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');