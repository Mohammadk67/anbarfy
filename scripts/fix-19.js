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

// ═══════════ ۱. جایگزینی toShamsi و toShamsiLong ═══════════
const oldToShamsi = /function toShamsi\(isoDate\) \{[\s\S]*?\n\}/;
const newToShamsi = `function toShamsi(isoDate) {
  if (!isoDate) return '—';
  try {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return '—';
    const parts = new Intl.DateTimeFormat('en-u-ca-persian', { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
    const jy = parts.find(p => p.type === 'year').value;
    const jm = parts.find(p => p.type === 'month').value;
    const jd = parts.find(p => p.type === 'day').value;
    return jy + '/' + jm + '/' + jd;
  } catch(e) { return isoDate; }
}`;

if (oldToShamsi.test(app)) {
  app = app.replace(oldToShamsi, newToShamsi);
  console.log('✅ toShamsi جایگزین شد');
}

const oldToShamsiLong = /function toShamsiLong\(isoDate\) \{[\s\S]*?\n\}/;
const newToShamsiLong = `function toShamsiLong(isoDate) {
  if (!isoDate) return '—';
  try {
    return new Date(isoDate).toLocaleDateString('fa-IR', { dateStyle: 'long' });
  } catch(e) { return isoDate; }
}`;

if (oldToShamsiLong.test(app)) {
  app = app.replace(oldToShamsiLong, newToShamsiLong);
  console.log('✅ toShamsiLong جایگزین شد');
}

// ═══════════ ۲. جایگزینی showMonthlyReport ═══════════
const oldMonthly = /function showMonthlyReport\(\) \{[\s\S]*?\n\}\n\n\/\/ ─── گزارش کالاهای راکد/;

const newMonthly = `function showMonthlyReport() {
  const months = {};
  const monthNames = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  
  state.invoices.filter(i => i.type === 'sale' && i.status === 'issued').forEach(inv => {
    const iso = inv.date_iso || '';
    if (!iso) return;
    const d = new Date(iso);
    if (isNaN(d.getTime())) return;
    
    let jy, jm;
    try {
      const parts = new Intl.DateTimeFormat('en-u-ca-persian', { year: 'numeric', month: '2-digit' }).formatToParts(d);
      jy = parts.find(p => p.type === 'year').value;
      jm = parts.find(p => p.type === 'month').value;
    } catch(e) { return; }
    
    const key = jy + '/' + jm;
    if (!months[key]) months[key] = { revenue: 0, cost: 0, count: 0, jy, jm };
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
  
  const rowsHtml = keys.map(k => {
    const d = months[k];
    const profit = d.revenue - d.cost;
    const monthName = monthNames[Number(d.jm) - 1] || d.jm;
    const displayName = monthName + ' ' + d.jy;
    return \`
      <div style="padding:12px 0;border-bottom:1px dashed rgba(79,70,229,.14)">
        <div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:4px">
          <span>\${displayName}</span>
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

// ─── گزارش کالاهای راکد`;

if (!oldMonthly.test(app)) {
  console.error('❌ showMonthlyReport پیدا نشد');
  process.exit(1);
}

app = app.replace(oldMonthly, newMonthly);
fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ showMonthlyReport جایگزین شد');

// ═══════════ ۳. به‌روزرسانی CACHE_VERSION ═══════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');