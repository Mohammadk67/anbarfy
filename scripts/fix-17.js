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
// ۱. index.html — اضافه کردن تایل گزارش‌ها
// ═══════════════════════════════════════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

if (!html.includes('data-ws="reports"')) {
  const settingsTile = /<button class="workspace-tile" data-ws="settings">[\s\S]*?<\/button>/;
  if (!settingsTile.test(html)) {
    console.error('❌ tile تنظیمات پیدا نشد');
    process.exit(1);
  }
  html = html.replace(settingsTile, `<button class="workspace-tile" data-ws="reports">
            <i class="ph ph-chart-line-up"></i>
            <span>گزارش‌ها</span>
          </button>
          $&`);
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('✅ index.html: تایل گزارش‌ها اضافه شد');
} else {
  console.log('⏭️ index.html: قبلاً هست');
}

// ═══════════════════════════════════════════
// ۲. app2.js — کد گزارش‌ها با تاریخ شمسی
// ═══════════════════════════════════════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__reportsInjected')) {
  console.log('⏭️ app2.js: قبلاً هست');
  process.exit(0);
}

const reportsCode = `

// ═══════════════════════════════════════════════════════════
// گزارش‌ها (فاز ۵) — با تاریخ شمسی
// ═══════════════════════════════════════════════════════════
window.__reportsInjected = true;

// ─── توابع کمکی تاریخ شمسی ───
// کتابخانه jalaali-js از CDN لود می‌شود (در index.html اضافه می‌شود)
// این توابع فرض می‌کنند window.jalaali وجود دارد

function toShamsi(isoDate) {
  if (!isoDate) return '—';
  try {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return '—';
    const j = window.jalaali.toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return \`\${j.jy}/\${String(j.jm).padStart(2, '0')}/\${String(j.jd).padStart(2, '0')}\`;
  } catch(e) { return isoDate; }
}

function toShamsiLong(isoDate) {
  if (!isoDate) return '—';
  try {
    return new Date(isoDate).toLocaleDateString('fa-IR', { dateStyle: 'long' });
  } catch(e) { return isoDate; }
}

function shamsiToIso(jy, jm, jd) {
  try {
    const g = window.jalaali.toGregorian(jy, jm, jd);
    return \`\${g.gy}-\${String(g.gm).padStart(2, '0')}-\${String(g.gd).padStart(2, '0')}\`;
  } catch(e) { return null; }
}

// ─── منوی گزارش‌ها ───
function openReportsMenu() {
  const html = \`
    <div class="workspace-grid">
      <button class="workspace-tile" data-rpt="profit">
        <i class="ph ph-chart-line-up"></i>
        <span>سود و زیان</span>
      </button>
      <button class="workspace-tile" data-rpt="monthly">
        <i class="ph ph-chart-bar"></i>
        <span>مقایسه ماهانه</span>
      </button>
      <button class="workspace-tile" data-rpt="idle">
        <i class="ph ph-hourglass-medium"></i>
        <span>کالاهای راکد</span>
      </button>
      <button class="workspace-tile" data-rpt="inactive">
        <i class="ph ph-user-minus"></i>
        <span>مشتریان غیرفعال</span>
      </button>
    </div>
  \`;
  openModal('گزارش‌ها', html);
  document.querySelectorAll('[data-rpt]').forEach(b => {
    b.addEventListener('click', () => {
      const type = b.dataset.rpt;
      closeModal();
      setTimeout(() => showReport(type), 250);
    });
  });
}

function showReport(type) {
  if (type === 'profit') showProfitReport();
  else if (type === 'monthly') showMonthlyReport();
  else if (type === 'idle') showIdleReport();
  else if (type === 'inactive') showInactiveReport();
}

// ─── گزارش سود و زیان ───
function showProfitReport() {
  const sales = state.invoices.filter(i => i.type === 'sale' && i.status === 'issued');
  let revenue = 0, cost = 0;
  sales.forEach(inv => {
    revenue += Number(inv.sum) || 0;
    const items = invoiceItemsOf(inv.id);
    items.forEach(it => {
      const p = state.products.find(x => x.id === it.product_id);
      if (p) cost += (Number(p.buy_price) || 0) * (Number(it.qty) || 0);
    });
  });
  const profit = revenue - cost;
  const margin = revenue > 0 ? (profit / revenue * 100) : 0;
  
  const html = \`
    <div class="stats-grid" style="margin-bottom:16px">
      <div class="stat-card">
        <span class="stat-label"><i class="ph ph-shopping-bag"></i> درآمد کل</span>
        <b>\${faNum(revenue)}</b>
      </div>
      <div class="stat-card">
        <span class="stat-label"><i class="ph ph-coins"></i> بهای تمام‌شده</span>
        <b>\${faNum(cost)}</b>
      </div>
      <div class="stat-card">
        <span class="stat-label"><i class="ph ph-trend-up"></i> سود کل</span>
        <b style="color:\${profit >= 0 ? 'var(--success)' : 'var(--danger)'}">\${faNum(profit)}</b>
      </div>
      <div class="stat-card">
        <span class="stat-label"><i class="ph ph-percent"></i> حاشیه سود</span>
        <b>\${faNum(margin)}٪</b>
      </div>
    </div>
    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-receipt"></i> جزئیات</div>
      <div style="font-size:13px;line-height:2;color:var(--muted-dark)">
        <div><b>تعداد فاکتور فروش:</b> \${faNum(sales.length)}</div>
        <div><b>میانگین هر فاکتور:</b> \${sales.length ? faNum(revenue / sales.length) : 0} ت</div>
      </div>
    </div>
  \`;
  openModal('گزارش سود و زیان', html);
}

// ─── گزارش مقایسه ماهانه ───
function showMonthlyReport() {
  const months = {};
  state.invoices.filter(i => i.type === 'sale' && i.status === 'issued').forEach(inv => {
    const iso = inv.date_iso || '';
    if (!iso) return;
    const d = new Date(iso);
    let jy, jm;
    try {
      const j = window.jalaali.toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
      jy = j.jy; jm = j.jm;
    } catch(e) { return; }
    const key = \`\${jy}/\${String(jm).padStart(2, '0')}\`;
    if (!months[key]) months[key] = { revenue: 0, cost: 0, count: 0 };
    months[key].revenue += Number(inv.sum) || 0;
    months[key].count++;
    const items = invoiceItemsOf(inv.id);
    items.forEach(it => {
      const p = state.products.find(x => x.id === it.product_id);
      if (p) months[key].cost += (Number(p.buy_price) || 0) * (Number(it.qty) || 0);
    });
  });
  const keys = Object.keys(months).sort().reverse().slice(0, 6);
  if (keys.length === 0) {
    openModal('مقایسه ماهانه', '<div class="empty-state"><i class="ph ph-chart-bar"></i>هنوز فروشی ثبت نشده</div>');
    return;
  }
  
  const rowsHtml = keys.map(m => {
    const d = months[m];
    const profit = d.revenue - d.cost;
    return \`
      <div style="padding:12px 0;border-bottom:1px dashed rgba(79,70,229,.14)">
        <div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:4px">
          <span>\${m}</span>
          <span style="color:\${profit >= 0 ? 'var(--success)' : 'var(--danger)'}">\${faNum(profit)} ت</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted)">
          <span>درآمد: \${faNum(d.revenue)}</span>
          <span>هزینه: \${faNum(d.cost)}</span>
          <span>\${faNum(d.count)} فاکتور</span>
        </div>
      </div>
    \`;
  }).join('');
  
  let compareHtml = '';
  if (keys.length >= 2) {
    const cur = months[keys[0]], prev = months[keys[1]];
    const diff = cur.revenue - prev.revenue;
    const pct = prev.revenue > 0 ? (diff / prev.revenue * 100) : 0;
    const arrow = diff > 0 ? '▲' : diff < 0 ? '▼' : '—';
    const color = diff > 0 ? 'var(--success)' : diff < 0 ? 'var(--danger)' : 'var(--muted)';
    compareHtml = \`
      <div class="stat-card" style="margin-bottom:16px">
        <span class="stat-label">تغییر نسبت به ماه قبل</span>
        <b style="color:\${color}">\${arrow} \${faNum(Math.abs(pct))}٪</b>
      </div>
    \`;
  }
  
  openModal('مقایسه ماهانه', compareHtml + '<div class="settings-section">' + rowsHtml + '</div>');
}

// ─── گزارش کالاهای راکد ───
function showIdleReport() {
  const days = appSettings.idleDays || 30;
  const cutoff = Date.now() - days * 86400000;
  const soldIds = {};
  state.invoices.filter(i => i.type === 'sale' && i.status === 'issued').forEach(inv => {
    const t = new Date(inv.date_iso || 0).getTime();
    if (t >= cutoff) {
      invoiceItemsOf(inv.id).forEach(it => {
        soldIds[it.product_id] = (soldIds[it.product_id] || 0) + (Number(it.qty) || 0);
      });
    }
  });
  const active = state.products.filter(p => !p.is_archived);
  const idle = active.filter(p => totalStockOf(p.id) > 0 && !soldIds[p.id]);
  
  if (idle.length === 0) {
    openModal('کالاهای راکد', '<div class="empty-state"><i class="ph ph-check-circle" style="color:var(--success)"></i>هیچ کالای راکدی نداری</div>');
    return;
  }
  const totalValue = idle.reduce((s, p) => s + totalStockOf(p.id) * (Number(p.buy_price) || 0), 0);
  const listHtml = idle.map(p => \`
    <div class="item" style="margin-bottom:8px">
      <div class="item-row">
        <div style="flex:1;min-width:0">
          <div class="item-title">\${esc(p.name)}</div>
          <div class="item-sub">موجودی: \${smartQty(totalStockOf(p.id), p.unit)} • \${faNum(p.sale_price)} ت</div>
        </div>
        <div class="stock-badge warn">\${faNum(totalStockOf(p.id) * (Number(p.buy_price) || 0))} ت</div>
      </div>
    </div>
  \`).join('');
  
  openModal('کالاهای راکد', \`
    <div class="stats-grid" style="margin-bottom:16px">
      <div class="stat-card">
        <span class="stat-label">تعداد</span>
        <b>\${faNum(idle.length)}</b>
      </div>
      <div class="stat-card">
        <span class="stat-label">ارزش راکد</span>
        <b>\${faNum(totalValue)}</b>
      </div>
    </div>
    <div style="font-size:12px;color:var(--muted);margin-bottom:10px">
      کالاهایی که در \${faNum(days)} روز اخیر فروش نداشتن:
    </div>
    \${listHtml}
  \`);
}

// ─── گزارش مشتریان غیرفعال ───
function showInactiveReport() {
  const days = appSettings.inactiveDays || 90;
  const inactive = state.customers.filter(c => {
    const cInvoices = state.invoices.filter(i => i.customer_id === c.id && i.status === 'issued');
    if (cInvoices.length === 0) return false;
    const last = cInvoices.map(i => i.date_iso).filter(Boolean).sort().pop();
    if (!last) return false;
    return Math.floor((Date.now() - new Date(last).getTime()) / 86400000) > days;
  });
  
  if (inactive.length === 0) {
    openModal('مشتریان غیرفعال', '<div class="empty-state"><i class="ph ph-check-circle" style="color:var(--success)"></i>هیچ مشتری غیرفعالی نداری</div>');
    return;
  }
  const listHtml = inactive.map(c => {
    const cInvoices = state.invoices.filter(i => i.customer_id === c.id && i.status === 'issued');
    const last = cInvoices.map(i => i.date_iso).filter(Boolean).sort().pop();
    const daysAgo = Math.floor((Date.now() - new Date(last).getTime()) / 86400000);
    return \`
      <div class="item" style="margin-bottom:8px">
        <div class="item-row">
          <div style="flex:1;min-width:0">
            <div class="item-title">\${esc(c.name)}</div>
            <div class="item-sub">آخرین خرید: \${toShamsi(last)} (\${faNum(daysAgo)} روز پیش)</div>
          </div>
          <div class="stock-badge bad">غیرفعال</div>
        </div>
      </div>
    \`;
  }).join('');
  
  openModal('مشتریان غیرفعال', \`
    <div class="settings-section">
      <div style="font-size:12px;color:var(--muted);margin-bottom:10px">
        مشتریانی که بیش از \${faNum(days)} روز خریدی نداشتن:
      </div>
      \${listHtml}
    </div>
  \`);
}

// ─── کلیک روی تایل گزارش‌ها ───
document.addEventListener('click', (e) => {
  const tile = e.target.closest('[data-ws="reports"]');
  if (tile) {
    openReportsMenu();
  }
});
`;

const bootMarker = '\nboot();';
if (!app.includes(bootMarker)) {
  console.error('❌ boot() پیدا نشد');
  process.exit(1);
}

app = app.replace(bootMarker, reportsCode + '\nboot();');
fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ app2.js: کد گزارش‌ها اضافه شد');

// ═══════════════════════════════════════════
// ۳. index.html — اضافه کردن CDN جلالی
// ═══════════════════════════════════════════
let html2 = fs.readFileSync(htmlPath, 'utf8');
if (!html2.includes('jalaali-js')) {
  html2 = html2.replace(
    '<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>',
    '<script src="https://cdn.jsdelivr.net/npm/jalaali-js/dist/jalaali.min.js"></script>\n  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>'
  );
  fs.writeFileSync(htmlPath, html2, 'utf8');
  console.log('✅ index.html: CDN jalaali-js اضافه شد');
} else {
  console.log('⏭️ index.html: CDN جلالی قبلاً هست');
}

// ═══════════════════════════════════════════
// ۴. service-worker.js — به‌روزرسانی CACHE_VERSION
// ═══════════════════════════════════════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ service-worker.js: CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');