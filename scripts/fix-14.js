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
// ۱. index.html — آیکون پروفایل
// ═══════════════════════════════════════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const oldBtn = /<span id="userInitial">[^<]*<\/span>/;
if (oldBtn.test(html)) {
  html = html.replace(oldBtn, '<i class="ph ph-user-circle"></i>');
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('✅ index.html: آیکون پروفایل جایگزین شد');
} else {
  console.log('⏭️ index.html: الگو پیدا نشد');
}

// ═══════════════════════════════════════════
// ۲. style.css — استایل تنظیمات
// ═══════════════════════════════════════════
backup('public/style.css');
const cssPath = path.join(__dirname, '..', 'public', 'style.css');
let css = fs.readFileSync(cssPath, 'utf8');

if (!css.includes('.settings-section')) {
  css += `

/* ═══════════════════════════════════════
   تنظیمات (Settings)
   ═══════════════════════════════════════ */
.settings-section {
  background: rgba(79,70,229,.03);
  border: 1px solid rgba(79,70,229,.08);
  border-radius: 16px;
  padding: 16px;
  margin-bottom: 14px;
}
.settings-title {
  font-size: 13.5px;
  font-weight: 800;
  color: var(--primary-dark);
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.settings-title i {
  font-size: 18px;
  color: var(--primary);
}
.settings-about {
  text-align: center;
  padding: 8px 0;
  color: var(--text);
}
.settings-about b {
  font-size: 15px;
  color: var(--primary);
}
`;
  fs.writeFileSync(cssPath, css, 'utf8');
  console.log('✅ style.css: استایل تنظیمات اضافه شد');
} else {
  console.log('⏭️ style.css: قبلاً هست');
}

// ═══════════════════════════════════════════
// ۳. app2.js — کد تنظیمات
// ═══════════════════════════════════════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__settingsInjected')) {
  console.log('⏭️ app2.js: تنظیمات قبلاً اضافه شده');
} else {
  const settingsCode = `

// ═══════════════════════════════════════════════════════════
// تنظیمات اپ (فاز ۲.۲)
// ═══════════════════════════════════════════════════════════
window.__settingsInjected = true;

const SETTINGS_KEY = 'anbar_app_settings_v1';
let appSettings = {
  shopName: 'دیار گستر',
  address: 'دهگلان بلوار بعثت کوچه هاوین ۵',
  phone: '۰۹۱۸۳۸۱۸۰۴۱',
  taxRate: 0,
  vipThreshold: 50000000,
  inactiveDays: 90,
  dueWarnDays: 3
};

function loadSettings() {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) appSettings = { ...appSettings, ...JSON.parse(saved) };
  } catch(e) { console.warn('loadSettings:', e); }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(appSettings));
  } catch(e) { console.warn('saveSettings:', e); }
}

function exportBackup() {
  const data = {
    version: 1,
    exportedAt: new Date().toISOString(),
    products: state.products,
    warehouses: state.warehouses,
    stockMap: state.stockMap,
    transactions: state.transactions,
    transfers: state.transfers,
    customers: state.customers,
    suppliers: state.suppliers,
    supplierProducts: state.supplierProducts,
    invoices: state.invoices,
    invoiceItems: state.invoiceItems,
    payments: state.payments,
    reminders: state.reminders,
    notes: state.notes,
    quotations: state.quotations,
    quotationItems: state.quotationItems,
    openingBalances: state.openingBalances,
    settings: appSettings
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'diar-backup-' + todayISO() + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('<i class="ph ph-check-circle"></i> پشتیبان دانلود شد', 'success');
}

function exportCustomersCsv() {
  const headers = ['نام', 'تلفن', 'شهر', 'دسته‌بندی', 'بدهی'];
  const rows = state.customers.map(c => {
    const bal = customerBalance(c.id);
    return [c.name, c.phone || '', c.city || '', c.customer_category || '', bal.balance];
  });
  const csv = [headers, ...rows].map(r =>
    r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')
  ).join('\\n');
  const blob = new Blob(['\\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'customers-' + todayISO() + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('<i class="ph ph-check-circle"></i> فایل CSV دانلود شد', 'success');
}

function openSettings() {
  const isOwner = state.profile?.role === 'owner';
  const html = \`
    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-storefront"></i> اطلاعات کسب‌وکار</div>
      <div class="form-group">
        <label>نام فروشگاه</label>
        <input id="setShopName" class="form-input" type="text" value="\${esc(appSettings.shopName)}">
      </div>
      <div class="form-group">
        <label>آدرس</label>
        <input id="setAddress" class="form-input" type="text" value="\${esc(appSettings.address)}">
      </div>
      <div class="form-group">
        <label>تلفن</label>
        <input id="setPhone" class="form-input" type="tel" value="\${esc(appSettings.phone)}">
      </div>
    </div>

    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-percent"></i> تنظیمات مالی</div>
      <div class="form-group">
        <label>نرخ مالیات پیش‌فرض (٪)</label>
        <input id="setTaxRate" class="form-input" type="text" inputmode="decimal" value="\${appSettings.taxRate}">
      </div>
    </div>

    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-chart-line-up"></i> تنظیمات CRM</div>
      <div class="form-group">
        <label>آستانه VIP (تومان)</label>
        <input id="setVipThreshold" class="form-input" type="text" inputmode="decimal" value="\${appSettings.vipThreshold}">
      </div>
      <div class="form-group">
        <label>روزهای عدم فعالیت (برای غیرفعال)</label>
        <input id="setInactiveDays" class="form-input" type="text" inputmode="numeric" value="\${appSettings.inactiveDays}">
      </div>
      <div class="form-group">
        <label>روزهای هشدار سررسید</label>
        <input id="setDueWarnDays" class="form-input" type="text" inputmode="numeric" value="\${appSettings.dueWarnDays}">
      </div>
    </div>

    <button id="saveSettingsBtn" class="btn-save">
      <i class="ph ph-floppy-disk"></i> ذخیره تنظیمات
    </button>

    <div class="settings-section" style="margin-top:20px">
      <div class="settings-title"><i class="ph ph-database"></i> پشتیبان‌گیری</div>
      <button id="exportBackupBtn" class="btn-wh-manager">
        <i class="ph ph-download-simple"></i> دانلود پشتیبان کامل
      </button>
      <button id="exportCsvBtn" class="btn-wh-manager" style="background:linear-gradient(135deg,#059669,#047857)">
        <i class="ph ph-file-csv"></i> خروجی CSV مشتریان
      </button>
    </div>

    \${isOwner ? \`
    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-users-three"></i> مدیریت</div>
      <button id="userManagerBtn2" class="btn-wh-manager" style="background:linear-gradient(135deg,#d97706,#b45309)">
        <i class="ph ph-users-three"></i> مدیریت کاربران
      </button>
    </div>
    \` : ''}

    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-cloud-arrow-down"></i> همگام‌سازی</div>
      <button id="forceSyncBtn2" class="btn-wh-manager" style="background:linear-gradient(135deg,#059669,#047857)">
        <i class="ph ph-cloud-arrow-down"></i> همگام‌سازی دستی
      </button>
    </div>

    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-info"></i> درباره</div>
      <div class="settings-about">
        <div><b>دیار گستر</b></div>
        <div style="font-size:12px;color:var(--muted);margin-top:6px">سیستم مدیریت انبار</div>
        <div style="font-size:12px;color:var(--muted)">نسخه ۱.۰.۰</div>
      </div>
    </div>
  \`;

  openModal('تنظیمات', html);

  $('#saveSettingsBtn').addEventListener('click', () => {
    appSettings.shopName = $('#setShopName').value.trim();
    appSettings.address = $('#setAddress').value.trim();
    appSettings.phone = $('#setPhone').value.trim();
    appSettings.taxRate = parseNum($('#setTaxRate').value);
    appSettings.vipThreshold = parseNum($('#setVipThreshold').value);
    appSettings.inactiveDays = parseNum($('#setInactiveDays').value);
    appSettings.dueWarnDays = parseNum($('#setDueWarnDays').value);
    saveSettings();
    toast('<i class="ph ph-check-circle"></i> تنظیمات ذخیره شد', 'success');
  });

  $('#exportBackupBtn').addEventListener('click', exportBackup);
  $('#exportCsvBtn').addEventListener('click', exportCustomersCsv);
  $('#userManagerBtn2')?.addEventListener('click', openUserManager);
  $('#forceSyncBtn2').addEventListener('click', doForceSync);
}

// تغییر اتصال: دکمه تنظیمات در فضای کاری، حالا openSettings رو صدا بزنه
`;

  // جایگزینی اتصال settings از openProfile به openSettings
  app = app.replace(
    "  } else if (action === 'settings') {\n    openProfile();\n  }",
    "  } else if (action === 'settings') {\n    openSettings();\n  }"
  );

  // اضافه کردن کد قبل از boot
  const bootMarker = '\nboot();';
  if (!app.includes(bootMarker)) {
    console.error('❌ boot() پیدا نشد');
    process.exit(1);
  }

  app = app.replace(bootMarker, settingsCode + '\nloadSettings();\nboot();');

  // حذف خط تنظیم userInitial (چون دیگه span نیست)
  app = app.replace(
    "    if (uInit) uInit.textContent = name.trim().charAt(0) || '؟';\n",
    ""
  );
  app = app.replace(
    "const wName = $('#welcomeName'), wRole = $('#welcomeRole'), uInit = $('#userInitial');",
    "const wName = $('#welcomeName'), wRole = $('#welcomeRole');"
  );

  fs.writeFileSync(appPath, app, 'utf8');
  console.log('✅ app2.js: کد تنظیمات اضافه شد');
}

console.log('\n✅ تمام!');