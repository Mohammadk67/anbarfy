const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');

function backup(relPath) {
  const full = path.join(__dirname, '..', relPath);
  if (fs.existsSync(full)) {
    const safeName = relPath.replace(/[\\\/]/g, '_');
    fs.copyFileSync(full, path.join(backupDir, safeName + '.' + ts + '.bak'));
    console.log('💾 ' + relPath);
  }
}

function readFile(p) { return fs.readFileSync(p, 'utf8'); }
function writeFile(p, c) { fs.writeFileSync(p, c, 'utf8'); }

function replaceSafe(content, oldText, newText) {
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  const oldEol = oldText.replace(/\n/g, eol);
  const newEol = newText.replace(/\n/g, eol);
  if (content.includes(oldEol)) return { content: content.replace(oldEol, newEol), ok: true };
  if (content.includes(oldText)) return { content: content.replace(oldText, newText), ok: true };
  return { content, ok: false };
}

const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const themePath = path.join(__dirname, '..', 'public', 'theme.css');

// ═══════════════════════════════════════════
// بکاپ همه فایل‌ها
// ═══════════════════════════════════════════
['public/app2.js', 'public/theme.css', 'public/index.html', 'public/service-worker.js'].forEach(backup);
console.log('');

// ═══════════════════════════════════════════
// ۱. مدیریت انبارها — ارزش + کالا + آخرین فعالیت
// ═══════════════════════════════════════════
let app = readFile(appPath);
let changes1 = 0;

const oldWarehouseList = `  box.innerHTML = state.warehouses.map(w => {
    const productCount = state.products.filter(p => !p.is_archived && stockInWh(p.id, w.id) > 0).length;
    const pendingBadge = w._pending ? '<span class="item-pending"><i class="ph ph-hourglass"></i></span>' : '';
    const isInactive = w.is_active === false;
    return \`<div class="item item-clickable" data-wh-edit="\${w.id}">
        <div class="item-row">
          <div class="wh-row-icon \${isInactive ? 'inactive' : ''}"><i class="ph ph-warehouse"></i></div>
          <div style="flex:1;min-width:0;margin-inline-start:10px">
            <div class="item-title">\${esc(w.name)} \${pendingBadge} \${isInactive ? '<span class="wh-inactive-badge">غیرفعال</span>' : ''}</div>
            <div class="item-sub">\${w.address ? esc(w.address) + ' • ' : ''}\${faNum(productCount)} قلم کالا</div>
          </div>
          <div class="item-actions-row">
            <button class="btn-icon danger" data-wh-del="\${w.id}" title="حذف"><i class="ph ph-trash"></i></button>
          </div>
        </div>
      </div>\`;
  }).join('');`;

const newWarehouseList = `  box.innerHTML = state.warehouses.map(w => {
    const activeProducts = state.products.filter(p => !p.is_archived);
    const productCount = activeProducts.filter(p => stockInWh(p.id, w.id) > 0).length;
    const totalValue = activeProducts.reduce((s, p) => s + stockInWh(p.id, w.id) * (Number(p.buy_price) || 0), 0);
    const totalQty = activeProducts.reduce((s, p) => s + stockInWh(p.id, w.id), 0);
    const pendingBadge = w._pending ? '<span class="item-pending"><i class="ph ph-hourglass"></i></span>' : '';
    const isInactive = w.is_active === false;
    // آخرین فعالیت
    const lastTrx = state.transactions
      .filter(t => t.warehouse_id === w.id)
      .sort((a, b) => (b.date_iso || '').localeCompare(a.date_iso || ''))[0];
    const lastActivity = lastTrx ? toFa(lastTrx.date_iso) : '—';
    return \`<div class="item item-clickable" data-wh-edit="\${w.id}">
        <div class="item-row">
          <div class="wh-row-icon \${isInactive ? 'inactive' : ''}"><i class="ph ph-warehouse"></i></div>
          <div style="flex:1;min-width:0;margin-inline-start:10px">
            <div class="item-title">\${esc(w.name)} \${pendingBadge} \${isInactive ? '<span class="wh-inactive-badge">غیرفعال</span>' : ''}</div>
            <div class="item-sub">\${w.address ? esc(w.address) + ' • ' : ''}\${faNum(productCount)} قلم • \${faNumD(totalQty)} واحد</div>
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
              <span class="wh-chip" style="background:rgba(5,150,105,.1);color:var(--success)"><i class="ph ph-coins"></i> \${faNum(totalValue)} ت</span>
              <span class="wh-chip"><i class="ph ph-clock"></i> \${lastActivity}</span>
            </div>
          </div>
          <div class="item-actions-row">
            <button class="btn-icon danger" data-wh-del="\${w.id}" title="حذف"><i class="ph ph-trash"></i></button>
          </div>
        </div>
      </div>\`;
  }).join('');`;

let r = replaceSafe(app, oldWarehouseList, newWarehouseList);
if (r.ok) { app = r.content; changes1++; console.log('✅ ۱. مدیریت انبارها بهبود یافت'); }
else console.log('⚠️ ۱. مدیریت انبارها پیدا نشد');

// ═══════════════════════════════════════════
// ۲. گزارش‌ها — فیلتر تاریخ + CSV
// ═══════════════════════════════════════════
// اضافه کردن متغیر filter
if (!app.includes('__reportFilterInjected')) {
  const reportMenuOld = `function openReportsMenu() {
  const html = \`
    <div class="workspace-grid">`;

  const reportMenuNew = `let __reportDateFilter = 'all';

function __getFilteredInvoices() {
  const sales = state.invoices.filter(i => i.type === 'sale' && i.status === 'issued');
  if (__reportDateFilter === 'all') return sales;
  
  const now = new Date();
  let cutoff = 0;
  if (__reportDateFilter === 'month') {
    cutoff = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  } else if (__reportDateFilter === 'quarter') {
    cutoff = new Date(now.getFullYear(), now.getMonth() - 2, 1).getTime();
  } else if (__reportDateFilter === 'year') {
    cutoff = new Date(now.getFullYear(), 0, 1).getTime();
  }
  
  return sales.filter(function(inv) {
    if (!inv.date_iso) return false;
    return new Date(inv.date_iso).getTime() >= cutoff;
  });
}

function __getReportFilterBar() {
  const opts = [
    { value: 'all', label: 'همه' },
    { value: 'month', label: 'این ماه' },
    { value: 'quarter', label: '۳ ماه' },
    { value: 'year', label: 'امسال' }
  ];
  return '<div class="filter-tabs" style="margin-bottom:14px">' +
    opts.map(function(o) {
      return '<button class="filter-tab' + (__reportDateFilter === o.value ? ' active' : '') + '" data-rpt-filter="' + o.value + '">' + o.label + '</button>';
    }).join('') + '</div>';
}

function openReportsMenu() {
  const html = \`
    <div class="workspace-grid">`;

  let r2 = replaceSafe(app, reportMenuOld, reportMenuNew);
  if (r2.ok) { app = r2.content; changes1++; console.log('✅ ۲.۱ report filter اضافه شد'); }
}

// تغییر showProfitReport برای فیلتر
const profitOld = `function showProfitReport() {
  const sales = state.invoices.filter(i => i.type === 'sale' && i.status === 'issued');
  let revenue = 0, cost = 0;`;

const profitNew = `function showProfitReport() {
  const sales = __getFilteredInvoices();
  let revenue = 0, cost = 0;`;

r = replaceSafe(app, profitOld, profitNew);
if (r.ok) { app = r.content; changes1++; console.log('✅ ۲.۲ profit report فیلتر شد'); }

// اضافه کردن filter bar + CSV button به profit report
const profitHtmlOld = `  openModal('گزارش سود و زیان', html);
}`;

const profitHtmlNew = `  openModal('گزارش سود و زیان', __getReportFilterBar() + html + 
    '<button class="btn-wh-manager" onclick="__exportProfitCSV()" style="margin-top:14px;background:linear-gradient(135deg,#059669,#047857)"><i class="ph ph-file-csv"></i> خروجی CSV</button>');
  
  // بایند فیلتر
  document.querySelectorAll('[data-rpt-filter]').forEach(function(b) {
    b.addEventListener('click', function() {
      __reportDateFilter = b.dataset.rptFilter;
      closeModal();
      setTimeout(showProfitReport, 200);
    });
  });
}

function __exportProfitCSV() {
  const sales = __getFilteredInvoices();
  const headers = ['شماره فاکتور', 'تاریخ', 'مشتری', 'مبلغ کل', 'بهای تمام‌شده', 'سود'];
  const rows = sales.map(function(inv) {
    let cost = 0;
    invoiceItemsOf(inv.id).forEach(function(it) {
      const p = state.products.find(function(x) { return x.id === it.product_id; });
      if (p) cost += (Number(p.buy_price) || 0) * (Number(it.qty) || 0);
    });
    const final = Number(inv.final) || 0;
    return [inv.no, inv.date_fa || toFa(inv.date_iso), inv.customer_name || '—', final, cost, final - cost];
  });
  const csv = [headers].concat(rows).map(function(r) {
    return r.map(function(v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(',');
  }).join('\\n');
  const blob = new Blob(['\\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'profit-report-' + todayISO() + '.csv';
  a.click();
  setTimeout(function() { URL.revokeObjectURL(url); }, 2000);
  toast('<i class="ph ph-check-circle"></i> CSV دانلود شد');
}`;

r = replaceSafe(app, profitHtmlOld, profitHtmlNew);
if (r.ok) { app = r.content; changes1++; console.log('✅ ۲.۳ profit CSV + filter bar'); }

// ═══════════════════════════════════════════
// ۳. گزارش تغییرات — فیلتر + جستجو
// ═══════════════════════════════════════════
const auditOld = `function showAuditLog() {
  const logs = JSON.parse(localStorage.getItem(AUDIT_KEY) || '[]');
  const reversed = logs.slice().reverse();

  if (reversed.length === 0) {
    openModal('گزارش تغییرات', '<div class="empty-state"><i class="ph ph-clipboard-text"></i>هنوز تغییری ثبت نشده</div>');
    return;
  }

  const listHtml = reversed.slice(0, 100).map(function(log) {`;

const auditNew = `let __auditSearch = '';
let __auditFilter = 'all';

function showAuditLog() {
  const allLogs = JSON.parse(localStorage.getItem(AUDIT_KEY) || '[]');
  let logs = allLogs.slice().reverse();

  if (logs.length === 0) {
    openModal('گزارش تغییرات', '<div class="empty-state"><i class="ph ph-clipboard-text"></i>هنوز تغییری ثبت نشده</div>');
    return;
  }

  // فیلتر
  if (__auditFilter !== 'all') {
    logs = logs.filter(function(l) {
      return (l.event || '').indexOf(__auditFilter) !== -1;
    });
  }
  // جستجو
  if (__auditSearch) {
    const q = __auditSearch.toLowerCase();
    logs = logs.filter(function(l) {
      return (l.event || '').toLowerCase().indexOf(q) !== -1 ||
             JSON.stringify(l.details || {}).toLowerCase().indexOf(q) !== -1;
    });
  }

  const reversed = logs;
  const filters = [
    { value: 'all', label: 'همه' },
    { value: 'عملیات', label: 'عملیات' },
    { value: 'فاکتور', label: 'فاکتور' },
    { value: 'کالا', label: 'کالا' },
    { value: 'مشتری', label: 'مشتری' }
  ];

  const filterBar = '<div class="filter-tabs" style="margin-bottom:10px">' +
    filters.map(function(f) {
      return '<button class="filter-tab' + (__auditFilter === f.value ? ' active' : '') + '" data-audit-filter="' + f.value + '">' + f.label + '</button>';
    }).join('') + '</div>' +
    '<input class="search-input small" id="auditSearchInput" type="search" placeholder="جستجو..." value="' + esc(__auditSearch) + '">';

  if (reversed.length === 0) {
    openModal('گزارش تغییرات', filterBar + '<div class="empty-state"><i class="ph ph-magnifying-glass"></i>چیزی پیدا نشد</div>');
    document.querySelectorAll('[data-audit-filter]').forEach(function(b) {
      b.addEventListener('click', function() {
        __auditFilter = b.dataset.auditFilter;
        closeModal();
        setTimeout(showAuditLog, 200);
      });
    });
    const inp = document.getElementById('auditSearchInput');
    if (inp) inp.addEventListener('input', function(e) {
      __auditSearch = e.target.value;
      clearTimeout(window.__auditSearchTimer);
      window.__auditSearchTimer = setTimeout(function() {
        const val = __auditSearch;
        closeModal();
        setTimeout(function() { __auditSearch = val; showAuditLog(); }, 100);
      }, 500);
    });
    return;
  }

  const listHtml = reversed.slice(0, 200).map(function(log) {`;

r = replaceSafe(app, auditOld, auditNew);
if (r.ok) { app = r.content; changes1++; console.log('✅ ۳.۱ audit filter + search اضافه شد'); }

// اضافه کردن filterBar به modal
const auditModalOld = `  openModal('گزارش تغییرات',
    '<div style="display:flex;justify-content:space-between;margin-bottom:10px">' +
    '<div style="font-size:12px;color:var(--muted)">' + faNum(reversed.length) + ' رکورد</div>' +
    '<button id="clearAuditBtn" style="background:rgba(220,38,38,.1);color:var(--danger);border:0;padding:6px 12px;border-radius:8px;font-weight:700;font-family:inherit;font-size:12px;cursor:pointer">پاک کردن</button>' +
    '</div>' + listHtml);`;

const auditModalNew = `  openModal('گزارش تغییرات',
    filterBar +
    '<div style="display:flex;justify-content:space-between;margin-bottom:10px">' +
    '<div style="font-size:12px;color:var(--muted)">' + faNum(reversed.length) + ' رکورد</div>' +
    '<button id="clearAuditBtn" style="background:rgba(220,38,38,.1);color:var(--danger);border:0;padding:6px 12px;border-radius:8px;font-weight:700;font-family:inherit;font-size:12px;cursor:pointer">پاک کردن</button>' +
    '</div>' + listHtml);
  
  // بایند فیلترها
  document.querySelectorAll('[data-audit-filter]').forEach(function(b) {
    b.addEventListener('click', function() {
      __auditFilter = b.dataset.auditFilter;
      closeModal();
      setTimeout(showAuditLog, 200);
    });
  });
  const searchInp = document.getElementById('auditSearchInput');
  if (searchInp) {
    searchInp.addEventListener('input', function(e) {
      __auditSearch = e.target.value;
      clearTimeout(window.__auditSearchTimer);
      window.__auditSearchTimer = setTimeout(function() {
        const val = __auditSearch;
        closeModal();
        setTimeout(function() { __auditSearch = val; showAuditLog(); }, 100);
      }, 500);
    });
  }`;

r = replaceSafe(app, auditModalOld, auditModalNew);
if (r.ok) { app = r.content; changes1++; console.log('✅ ۳.۲ audit modal با filter'); }

// ═══════════════════════════════════════════
// ۴. مدیریت فروش — بهبود رنگ‌بندی
// ═══════════════════════════════════════════
// رنگ‌بندی قبلاً هست، فقط درصد پیشرفت اضافه کن
const crmPipelineOld = `    return '<div style="margin-bottom:10px">' +
      '<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">' +
      '<span style="font-weight:700;color:' + stage.color + '">' + stage.label + ' (' + faNum(list.length) + ')</span>' +
      '<span>' + faNum(val) + ' ت</span>' +
      '</div>' +
      '<div style="height:8px;background:rgba(79,70,229,.1);border-radius:4px;overflow:hidden">' +
      '<div style="width:' + pct + '%;height:100%;background:' + stage.color + ';border-radius:4px"></div>' +
      '</div></div>';`;

const crmPipelineNew = `    return '<div style="margin-bottom:10px">' +
      '<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">' +
      '<span style="font-weight:700;color:' + stage.color + '">' + stage.label + ' (' + faNum(list.length) + ')</span>' +
      '<span>' + faNum(val) + ' ت (' + faNum(Math.round(pct)) + '٪)</span>' +
      '</div>' +
      '<div style="height:10px;background:rgba(79,70,229,.1);border-radius:5px;overflow:hidden;position:relative">' +
      '<div style="width:' + pct + '%;height:100%;background:' + stage.color + ';border-radius:5px;transition:width .4s;box-shadow:0 0 8px ' + stage.color + '40"></div>' +
      '</div></div>';`;

r = replaceSafe(app, crmPipelineOld, crmPipelineNew);
if (r.ok) { app = r.content; changes1++; console.log('✅ ۴. CRM pipeline بهبود یافت'); }

// ═══════════════════════════════════════════
// ۵. پشتیبان — آخرین بکاپ
// ═══════════════════════════════════════════
const backupOld = `function showBackupSettings() {
  const enabled = localStorage.getItem(TG_KEY) === 'true';

  const html =`;

const backupNew = `function showBackupSettings() {
  const enabled = localStorage.getItem(TG_KEY) === 'true';
  const lastBackup = localStorage.getItem('anbar_last_telegram_backup');
  let lastBackupText = 'هیچ بکاپی گرفته نشده';
  if (lastBackup) {
    const d = new Date(Number(lastBackup));
    const diff = Date.now() - Number(lastBackup);
    lastBackupText = timeAgo(diff) + ' پیش (' + d.toLocaleDateString('fa-IR') + ')';
  }

  const html =
    '<div class="settings-section">' +
    '<div class="settings-title"><i class="ph ph-clock-clockwise"></i> آخرین بکاپ</div>' +
    '<div style="font-size:13px;color:var(--muted-dark);padding:8px 0">' + lastBackupText + '</div>' +
    '</div>' +`;

r = replaceSafe(app, backupOld, backupNew);
if (r.ok) { app = r.content; changes1++; console.log('✅ ۵.۱ آخرین بکاپ نمایش'); }

// ذخیره زمان بکاپ موفق
const backupSuccessOld = `      if (res.ok && data.ok) {
        toast('<i class="ph ph-check-circle"></i> پشتیبان ارسال شد', 'success');
      } else {`;

const backupSuccessNew = `      if (res.ok && data.ok) {
        localStorage.setItem('anbar_last_telegram_backup', String(Date.now()));
        toast('<i class="ph ph-check-circle"></i> پشتیبان ارسال شد', 'success');
      } else {`;

r = replaceSafe(app, backupSuccessOld, backupSuccessNew);
if (r.ok) { app = r.content; changes1++; console.log('✅ ۵.۲ ذخیره زمان بکاپ'); }

// ═══════════════════════════════════════════
// ۶. تنظیمات — تفکیک بهتر
// ═══════════════════════════════════════════
// از قبل تفکیک شده، فقط بخش "درباره" کامل‌تر
const settingsAboutOld = `    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-info"></i> درباره</div>
      <div class="settings-about">
        <div><b>دیار گستر</b></div>
        <div style="font-size:12px;color:var(--muted);margin-top:6px">سیستم مدیریت انبار</div>
        <div style="font-size:12px;color:var(--muted)">نسخه ۱.۰.۰</div>
      </div>
    </div>`;

const settingsAboutNew = `    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-info"></i> درباره</div>
      <div class="settings-about">
        <div><b>دیار گستر</b></div>
        <div style="font-size:12px;color:var(--muted);margin-top:6px">سیستم مدیریت انبار</div>
        <div style="font-size:12px;color:var(--muted)">نسخه ۱.۰.۰</div>
        <div style="font-size:11px;color:var(--muted);margin-top:8px;padding-top:8px;border-top:1px dashed rgba(79,70,229,.1)">
          <i class="ph ph-database"></i> پایگاه‌داده: Cloudflare D1<br>
          <i class="ph ph-cloud"></i> میزبانی: Cloudflare Workers<br>
          <i class="ph ph-calendar"></i> آخرین بروزرسانی: ${new Date().toLocaleDateString('fa-IR')}
        </div>
      </div>
    </div>`;

r = replaceSafe(app, settingsAboutOld, settingsAboutNew);
if (r.ok) { app = r.content; changes1++; console.log('✅ ۶. تنظیمات درباره بهبود یافت'); }

// ═══════════════════════════════════════════
// ۷. پیشرفته — rename به ابزارها
// ═══════════════════════════════════════════
// تغییر workspace tile
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = readFile('public' === 'public' ? htmlPath : htmlPath);
const tileOld = '<button class="workspace-tile" data-ws="advanced">\n            <i class="ph ph-rocket"></i>\n            <span>پیشرفته</span>\n          </button>';
const tileNew = '<button class="workspace-tile" data-ws="advanced">\n            <i class="ph ph-wrench"></i>\n            <span>ابزارها</span>\n          </button>';

let r3 = replaceSafe(html, tileOld, tileNew);
if (r3.ok) { html = r3.content; console.log('✅ ۷. tile پیشرفته → ابزارها'); }
else console.log('⚠️ ۷. tile پیدا نشد');

// تغییر عنوان modal
const advTitleOld = "openModal('قابلیت‌های پیشرفته', html);";
const advTitleNew = "openModal('ابزارها', html);";
r = replaceSafe(app, advTitleOld, advTitleNew);
if (r.ok) { app = r.content; changes1++; console.log('✅ ۷. عنوان modal ابزارها'); }

// ═══════════════════════════════════════════
// ذخیره فایل‌ها
// ═══════════════════════════════════════════
writeFile(appPath, app);
writeFile(htmlPath, html);
console.log('\n✅ app2.js و index.html ذخیره شدند');

// CACHE_VERSION
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = readFile(swPath);
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, "const CACHE_VERSION = 'v" + Date.now() + "';");
writeFile(swPath, sw);
console.log('✅ CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام! (' + changes1 + ' تغییر در app2.js)');