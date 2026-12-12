const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('function startQuickInvoice()')) {
  console.log('⏭️ تابع قبلاً هست');
  process.exit(0);
}

// پیدا کردن startNewInvoice
const marker = 'function startNewInvoice(preCustomerId = null) {';
if (!app.includes(marker)) {
  console.error('❌ startNewInvoice پیدا نشد');
  process.exit(1);
}

// تابع جدید
const quickFunc = `function startQuickInvoice() {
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
      این مشتری در لیست مشتریان با برچسب «یکبار مصرف» نمایش داده می‌شود. بعداً می‌توانید آن را به مشتری دائمی تبدیل کنید.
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
      name: name,
      phone: document.getElementById('qiPhone').value.trim(),
      city: document.getElementById('qiCity').value.trim(),
      address: document.getElementById('qiAddress').value.trim()
    };

    closeModal();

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

// درج قبل از startNewInvoice
app = app.replace(marker, quickFunc + marker);
fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ تابع startQuickInvoice اضافه شد');

// تأیید
const verify = app.includes('function startQuickInvoice()');
console.log('📊 بررسی: ' + (verify ? 'درست ✅' : 'مشکل ❌'));

// ═══════════════════════════════════════════
// CACHE_VERSION
// ═══════════════════════════════════════════
fs.copyFileSync(path.join(__dirname, '..', 'public', 'service-worker.js'), path.join(backupDir, `service-worker.js.${ts}.bak`));
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');