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

// ═══════════════════════════════════════════
// ۱. index.html — دکمه فاکتور سریع
// ═══════════════════════════════════════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

if (html.includes('quickInvoiceBtn')) {
  console.log('⏭️ دکمه قبلاً اضافه شده');
} else {
  const newInvBtn = '<button id="newInvoiceBtn" class="btn-add"><i class="ph ph-plus"></i> فاکتور</button>';
  if (!html.includes(newInvBtn)) {
    console.error('❌ newInvoiceBtn پیدا نشد');
    process.exit(1);
  }
  const quickBtn = newInvBtn + '\n    <button id="quickInvoiceBtn" class="btn-add" style="background:linear-gradient(135deg,#fbbf24,#d97706)"><i class="ph ph-lightning"></i> سریع</button>';
  html = html.replace(newInvBtn, quickBtn);
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('✅ دکمه فاکتور سریع اضافه شد');
}

// ═══════════════════════════════════════════
// ۲. app2.js — تابع startQuickInvoice + تغییر openInvoiceBuilder
// ═══════════════════════════════════════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__quickInvoiceInjected')) {
  console.log('⏭️ کد قبلاً اضافه شده');
  process.exit(0);
}

// ─── ۲.۱. اضافه کردن تابع startQuickInvoice قبل از startNewInvoice ───
const startNewInvMarker = 'function startNewInvoice(preCustomerId = null) {';
if (!app.includes(startNewInvMarker)) {
  console.error('❌ startNewInvoice پیدا نشد');
  process.exit(1);
}

const quickInvoiceFunc = `function startQuickInvoice() {
  // فرم سریع: نام، تلفن، آدرس، شهر
  const html = \`
    <div class="form-group">
      <label>نام مشتری *</label>
      <input id="qiName" class="form-input" type="text" placeholder="نام مشتری">
    </div>
    <div class="form-group">
      <label>تلفن</label>
      <input id="qiPhone" class="form-input" type="tel" inputmode="numeric" placeholder="09...">
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>شهر</label>
        <input id="qiCity" class="form-input" type="text" placeholder="شهر">
      </div>
      <div class="form-group">
        <label>آدرس</label>
        <input id="qiAddress" class="form-input" type="text" placeholder="آدرس">
      </div>
    </div>
    <div style="background:rgba(251,191,36,.08);border:1.5px solid rgba(251,191,36,.3);border-radius:12px;padding:12px;margin-bottom:14px;font-size:12.5px;color:#92400e;line-height:1.8">
      <b>⚡ مشتری یکبار مصرف</b><br>
      این مشتری در لیست مشتریان عادی نمایش داده می‌شود اما با برچسب «یکبار مصرف» مشخص می‌شود. بعداً می‌توانید آن را به مشتری دائمی تبدیل کنید.
    </div>
    <button id="qiNextBtn" class="btn-save">
      <i class="ph ph-arrow-left"></i> ادامه به فاکتور
    </button>
  \`;
  openModal('فاکتور سریع — اطلاعات مشتری', html);
  
  setTimeout(() => document.getElementById('qiName')?.focus(), 200);
  
  document.getElementById('qiNextBtn').addEventListener('click', () => {
    const name = document.getElementById('qiName').value.trim();
    if (!name) { toast('نام مشتری را وارد کن'); return; }
    
    const quickCustomer = {
      name,
      phone: document.getElementById('qiPhone').value.trim(),
      city: document.getElementById('qiCity').value.trim(),
      address: document.getElementById('qiAddress').value.trim()
    };
    
    closeModal();
    
    // ساخت draft با مشتری سریع
    state.invDraft = {
      type: 'sale',
      customer_id: null,
      customer: name,
      warehouse_id: state.warehouses[0]?.id || null,
      items: [],
      discount_amount: 0,
      tax: 0,
      payment_type: 'cash',
      paid_amount: 0,
      notes: '',
      due_date: null,
      _isQuick: true,
      _quickCustomer: quickCustomer
    };
    
    setTimeout(() => openInvoiceBuilder(), 200);
  });
}

`;

app = app.replace(startNewInvMarker, quickInvoiceFunc + startNewInvMarker);
console.log('✅ تابع startQuickInvoice اضافه شد');

// ─── ۲.۲. تغییر openInvoiceBuilder برای پشتیبانی از مشتری سریع ───
// بخش customer picker در HTML
const oldCustSection = `    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-user"></i> مشتری</div>
      <input type="hidden" id="invCustomerId" value="\${d.customer_id || ''}">
      <div class="prod-picker">
        <button type="button" id="invCustDisplay" class="prod-picker-display">
          \${d.customer_id ? esc(d.customer) + ' <i class="ph ph-caret-down pp-chevron"></i>' : '<span class="pp-placeholder">انتخاب مشتری</span> <i class="ph ph-caret-down pp-chevron"></i>'}
        </button>
      </div>
    </div>`;

const newCustSection = `    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-user"></i> مشتری</div>
      \${d._isQuick 
        ? \`<div style="padding:12px;background:rgba(251,191,36,.08);border-radius:12px;border:1.5px solid rgba(251,191,36,.3)">
            <div style="font-size:11.5px;color:#92400e;font-weight:800;margin-bottom:4px">⚡ مشتری یکبار مصرف</div>
            <div style="font-weight:800;font-size:14px">\${esc(d._quickCustomer.name)}</div>
            \${d._quickCustomer.phone ? '<div style="font-size:12px;color:var(--muted);margin-top:2px">📞 ' + esc(d._quickCustomer.phone) + '</div>' : ''}
            \${d._quickCustomer.city ? '<div style="font-size:12px;color:var(--muted)">🏙️ ' + esc(d._quickCustomer.city) + '</div>' : ''}
          </div>\`
        : \`<input type="hidden" id="invCustomerId" value="\${d.customer_id || ''}">
          <div class="prod-picker">
            <button type="button" id="invCustDisplay" class="prod-picker-display">
              \${d.customer_id ? esc(d.customer) + ' <i class="ph ph-caret-down pp-chevron"></i>' : '<span class="pp-placeholder">انتخاب مشتری</span> <i class="ph ph-caret-down pp-chevron"></i>'}
            </button>
          </div>\`}
    </div>`;

if (!app.includes(oldCustSection)) {
  console.error('❌ بخش مشتری در openInvoiceBuilder پیدا نشد');
  process.exit(1);
}
app = app.replace(oldCustSection, newCustSection);
console.log('✅ بخش مشتری در openInvoiceBuilder شرطی شد');

// ─── ۲.۳. شرطی کردن listener invCustDisplay ───
const oldCustListener = `  $('#invCustDisplay').addEventListener('click', () => {
    openCustomerPicker((cust) => {
      state.invDraft.customer_id = cust.id;
      state.invDraft.customer = cust.name;
      $('#invCustomerId').value = cust.id;
      $('#invCustDisplay').innerHTML = \`\${esc(cust.name)} <i class="ph ph-caret-down pp-chevron"></i>\`;
    });
  });`;

const newCustListener = `  if (!d._isQuick) {
    $('#invCustDisplay')?.addEventListener('click', () => {
      openCustomerPicker((cust) => {
        state.invDraft.customer_id = cust.id;
        state.invDraft.customer = cust.name;
        $('#invCustomerId').value = cust.id;
        $('#invCustDisplay').innerHTML = \`\${esc(cust.name)} <i class="ph ph-caret-down pp-chevron"></i>\`;
      });
    });
  }`;

if (!app.includes(oldCustListener)) {
  console.error('❌ listener invCustDisplay پیدا نشد');
  process.exit(1);
}
app = app.replace(oldCustListener, newCustListener);
console.log('✅ listener شرطی شد');

// ─── ۲.۴. تغییر saveInvoice برای ساخت خودکار مشتری ───
const oldSaveStart = `async function saveInvoice() {
  const d = state.invDraft;
  if (!d) return;
  if (!d.customer_id) { toast('مشتری را انتخاب کن'); return; }
  if (!d.warehouse_id) { toast('انبار را انتخاب کن'); return; }
  if (!d.items.length) { toast('حداقل یک کالا اضافه کن'); return; }`;

const newSaveStart = `async function saveInvoice() {
  const d = state.invDraft;
  if (!d) return;
  if (!d._isQuick && !d.customer_id) { toast('مشتری را انتخاب کن'); return; }
  if (d._isQuick && !d._quickCustomer) { toast('اطلاعات مشتری سریع ناقص است'); return; }
  if (!d.warehouse_id) { toast('انبار را انتخاب کن'); return; }
  if (!d.items.length) { toast('حداقل یک کالا اضافه کن'); return; }
  
  // ⚡ اگه مشتری سریع بود، اول مشتری رو بساز
  if (d._isQuick && !d.customer_id) {
    const quickId = newId();
    const quickPayload = {
      id: quickId,
      name: d._quickCustomer.name,
      phone: d._quickCustomer.phone || '',
      city: d._quickCustomer.city || '',
      address: d._quickCustomer.address || '',
      customer_category: 'یکبار مصرف',
      sale_type: 'retail',
      credit_limit: 0,
      credit_days: 7,
      is_active: true,
      created_by: state.user?.id || null,
      _existing: false
    };
    const quickRes = await pushOp({ type: 'customer_upsert', payload: quickPayload });
    if (quickRes.error) {
      toast('<i class="ph ph-warning"></i> خطا در ساخت مشتری: ' + (quickRes.error.message || ''), 'error');
      return;
    }
    d.customer_id = quickId;
    d.customer = d._quickCustomer.name;
  }`;

if (!app.includes(oldSaveStart)) {
  console.error('❌ شروع saveInvoice پیدا نشد');
  process.exit(1);
}
app = app.replace(oldSaveStart, newSaveStart);
console.log('✅ saveInvoice اصلاح شد (ساخت خودکار مشتری سریع)');

// ─── ۲.۵. listener دکمه فاکتور سریع ───
const listenerMarker = "$('#newInvoiceBtn')?.addEventListener('click', () => startNewInvoice());";
if (app.includes(listenerMarker)) {
  const newListener = listenerMarker + "\n$('#quickInvoiceBtn')?.addEventListener('click', () => startQuickInvoice());\nwindow.__quickInvoiceInjected = true;";
  app = app.replace(listenerMarker, newListener);
  console.log('✅ listener دکمه سریع اضافه شد');
} else {
  console.error('❌ listener newInvoiceBtn پیدا نشد');
  process.exit(1);
}

fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ app2.js: کد فاکتور سریع اضافه شد');

// ═══════════════════════════════════════════
// ۳. CACHE_VERSION
// ═══════════════════════════════════════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');