const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');

function backup(relPath) {
  const full = path.join(__dirname, '..', relPath);
  const safeName = relPath.replace(/[\\\/]/g, '_');
  fs.copyFileSync(full, path.join(backupDir, safeName + '.' + ts + '.bak'));
  console.log('💾 بکاپ: ' + relPath);
}

// ═══ ۱. index.html — toolbar ═══
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

if (!html.includes('bulkToolbar')) {
  const marker = '<input id="productSearch" class="search-input" type="search" placeholder="جستجو در کالاها...">';
  const toolbar = '<div class="bulk-toolbar" id="bulkToolbar">\n' +
    '          <label class="bulk-check-all">\n' +
    '            <input type="checkbox" id="bulkSelectAll">\n' +
    '            <span>انتخاب همه</span>\n' +
    '          </label>\n' +
    '          <span class="bulk-count" id="bulkCount">۰ انتخاب</span>\n' +
    '          <div class="bulk-actions">\n' +
    '            <button class="bulk-btn" data-bulk="price" disabled><i class="ph ph-currency-circle-dollar"></i> قیمت</button>\n' +
    '            <button class="bulk-btn" data-bulk="category" disabled><i class="ph ph-tag"></i> دسته</button>\n' +
    '            <button class="bulk-btn" data-bulk="archive" disabled><i class="ph ph-archive"></i> آرشیو</button>\n' +
    '            <button class="bulk-btn danger" data-bulk="clear" disabled><i class="ph ph-x"></i></button>\n' +
    '          </div>\n' +
    '        </div>\n        ';
  if (html.includes(marker)) {
    html = html.replace(marker, toolbar + marker);
    console.log('✅ ۱. toolbar به HTML اضافه شد');
  } else {
    console.log('❌ marker پیدا نشد');
  }
}
fs.writeFileSync(htmlPath, html, 'utf8');

// ═══ ۲. theme.css ═══
backup('public/theme.css');
const themePath = path.join(__dirname, '..', 'public', 'theme.css');
let theme = fs.readFileSync(themePath, 'utf8');

if (!theme.includes('bulk-toolbar')) {
  theme += [
    '',
    '/* ═══ fix-88 — Bulk Actions ═══ */',
    '.bulk-toolbar { display: flex; align-items: center; gap: 10px; padding: 10px 14px; margin-bottom: 10px; background: var(--theme-surface); -webkit-backdrop-filter: blur(var(--theme-blur)) saturate(var(--theme-saturate)); backdrop-filter: blur(var(--theme-blur)) saturate(var(--theme-saturate)); border: 1px solid var(--theme-border); border-inline-start: 4px solid var(--accent-bar-color); border-radius: 14px; box-shadow: var(--theme-shadow); flex-wrap: wrap; }',
    '.bulk-check-all { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 700; color: var(--theme-text); cursor: pointer; user-select: none; flex-shrink: 0; }',
    '.bulk-check-all input[type="checkbox"] { width: 18px; height: 18px; accent-color: var(--theme-primary); cursor: pointer; }',
    '.bulk-count { font-size: 11.5px; font-weight: 700; color: var(--theme-text-muted); background: var(--theme-border-soft); padding: 3px 10px; border-radius: 8px; flex-shrink: 0; }',
    '.bulk-actions { display: flex; gap: 5px; margin-inline-start: auto; flex-wrap: wrap; }',
    '.bulk-btn { background: var(--theme-surface-solid); color: var(--theme-text); border: 1px solid var(--theme-border-soft); padding: 6px 12px; border-radius: 10px; font-family: inherit; font-size: 12px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 4px; transition: 0.2s; }',
    '.bulk-btn:active { transform: scale(0.95); }',
    '.bulk-btn:disabled { opacity: 0.4; cursor: not-allowed; }',
    '.bulk-btn.danger { color: var(--theme-danger); border-color: rgba(220,38,38,0.3); }',
    '.bulk-btn i { font-size: 13px; }',
    '.bulk-checkbox { width: 20px; height: 20px; accent-color: var(--theme-primary); flex-shrink: 0; cursor: pointer; margin-inline-end: 8px; }',
    '.item.bulk-selected { border: 2px solid var(--theme-primary) !important; background: rgba(79, 70, 229, 0.08) !important; }',
    ''
  ].join('\n');
  fs.writeFileSync(themePath, theme, 'utf8');
  console.log('✅ ۲. استایل bulk-toolbar اضافه شد');
}

// ═══ ۳. app2.js ═══
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__bulkActionsInjected')) {
  console.log('⏭️ قبلاً اضافه شده');
  process.exit(0);
}

const bulkCode = `

// ═══ Bulk Actions (fix-88) ═══
window.__bulkActionsInjected = true;

(function() {
  const selected = new Set();

  function updateUI() {
    const count = selected.size;
    const countEl = document.getElementById('bulkCount');
    if (countEl) countEl.textContent = faNum(count) + ' انتخاب';
    document.querySelectorAll('.bulk-actions .bulk-btn').forEach(function(btn) {
      btn.disabled = count === 0;
    });
    document.querySelectorAll('#productsList .item[data-pid]').forEach(function(item) {
      const pid = item.dataset.pid;
      item.classList.toggle('bulk-selected', selected.has(pid));
    });
  }

  function injectCheckboxes() {
    const list = document.getElementById('productsList');
    if (!list) return;
    list.querySelectorAll('.item[data-pid]').forEach(function(item) {
      if (item.querySelector('.bulk-checkbox')) return;
      const pid = item.dataset.pid;
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'bulk-checkbox';
      cb.dataset.pid = pid;
      cb.checked = selected.has(pid);
      cb.addEventListener('click', function(e) { e.stopPropagation(); });
      cb.addEventListener('change', function(e) {
        e.stopPropagation();
        if (e.target.checked) selected.add(pid);
        else selected.delete(pid);
        updateUI();
      });
      const row = item.querySelector('.item-row');
      if (row) row.insertBefore(cb, row.firstChild);
    });
    updateUI();
  }

  function initObserver() {
    const list = document.getElementById('productsList');
    if (!list) return;
    const observer = new MutationObserver(function() { injectCheckboxes(); });
    observer.observe(list, { childList: true });
    injectCheckboxes();
  }

  document.addEventListener('change', function(e) {
    if (e.target.id === 'bulkSelectAll') {
      const checked = e.target.checked;
      const list = document.getElementById('productsList');
      if (!list) return;
      if (checked) {
        list.querySelectorAll('.item[data-pid]').forEach(function(item) {
          selected.add(item.dataset.pid);
        });
      } else {
        selected.clear();
      }
      list.querySelectorAll('.bulk-checkbox').forEach(function(cb) { cb.checked = checked; });
      updateUI();
    }
  });

  document.addEventListener('click', function(e) {
    const btn = e.target.closest('[data-bulk]');
    if (!btn) return;
    const action = btn.dataset.bulk;
    if (action === 'clear') {
      selected.clear();
      document.querySelectorAll('#productsList .bulk-checkbox').forEach(function(cb) { cb.checked = false; });
      const sa = document.getElementById('bulkSelectAll');
      if (sa) sa.checked = false;
      updateUI();
      return;
    }
    if (selected.size === 0) {
      toast('<i class="ph ph-warning"></i> هیچ کالایی انتخاب نشده');
      return;
    }
    const ids = Array.from(selected);
    if (action === 'price') showBulkPriceDialog(ids);
    else if (action === 'category') showBulkCategoryDialog(ids);
    else if (action === 'archive') showBulkArchiveDialog(ids);
  });

  function showBulkPriceDialog(ids) {
    const html = '<div style="background:rgba(79,70,229,.06);border-radius:12px;padding:12px;margin-bottom:14px;font-size:13px"><b>' + faNum(ids.length) + '</b> کالا انتخاب شده</div>' +
      '<div class="form-group"><label>روش تغییر قیمت</label><select id="bulkPriceMode" class="form-input"><option value="percent_add">افزایش درصدی (+٪)</option><option value="percent_sub">کاهش درصدی (−٪)</option><option value="fixed_add">افزایش مبلغ ثابت</option><option value="fixed_sub">کاهش مبلغ ثابت</option><option value="fixed_set">تنظیم به مبلغ ثابت</option></select></div>' +
      '<div class="form-group"><label>مقدار</label><input id="bulkPriceValue" class="form-input" type="text" inputmode="decimal" placeholder="مثلاً 10"></div>' +
      '<div class="form-group"><label>اعمال روی</label><select id="bulkPriceField" class="form-input"><option value="sale_price">فقط قیمت فروش</option><option value="buy_price">فقط قیمت خرید</option><option value="both">هر دو</option></select></div>' +
      '<button id="bulkPriceApply" class="btn-save"><i class="ph ph-check"></i> اعمال</button>';
    openModal('تغییر قیمت گروهی', html);
    document.getElementById('bulkPriceApply').addEventListener('click', async function() {
      const mode = document.getElementById('bulkPriceMode').value;
      const val = parseNum(document.getElementById('bulkPriceValue').value);
      const field = document.getElementById('bulkPriceField').value;
      if (val === 0 && mode !== 'fixed_set') { toast('مقدار را وارد کن'); return; }
      const btn = document.getElementById('bulkPriceApply');
      btn.disabled = true;
      btn.innerHTML = '<i class="ph ph-hourglass"></i> در حال اعمال...';
      let count = 0;
      for (const pid of ids) {
        const p = state.products.find(function(x) { return x.id === pid; });
        if (!p) continue;
        const applyChange = function(cur) {
          let r = Number(cur) || 0;
          if (mode === 'percent_add') r = r * (1 + val / 100);
          else if (mode === 'percent_sub') r = r * (1 - val / 100);
          else if (mode === 'fixed_add') r = r + val;
          else if (mode === 'fixed_sub') r = Math.max(0, r - val);
          else if (mode === 'fixed_set') r = val;
          return Math.round(r);
        };
        const upd = { _existing: true };
        if (field === 'sale_price' || field === 'both') upd.sale_price = applyChange(p.sale_price);
        if (field === 'buy_price' || field === 'both') upd.buy_price = applyChange(p.buy_price);
        const fp = Object.assign({}, p, upd);
        delete fp._pending;
        delete fp.stocks;
        await pushOp({ type: 'product_upsert', payload: fp });
        count++;
      }
      toast('<i class="ph ph-check-circle"></i> قیمت ' + faNum(count) + ' کالا به‌روز شد', 'success');
      auditLog('تغییر قیمت گروهی', { count: count });
      closeModal();
      selected.clear();
      const sa = document.getElementById('bulkSelectAll');
      if (sa) sa.checked = false;
      updateUI();
    });
  }

  function showBulkCategoryDialog(ids) {
    const cats = {};
    state.products.forEach(function(p) { if (p.category) cats[p.category] = true; });
    const catOpts = Object.keys(cats).map(function(c) { return '<option value="' + esc(c) + '">'; }).join('');
    const html = '<div style="background:rgba(79,70,229,.06);border-radius:12px;padding:12px;margin-bottom:14px;font-size:13px"><b>' + faNum(ids.length) + '</b> کالا انتخاب شده</div>' +
      '<div class="form-group"><label>دسته‌بندی جدید</label><input id="bulkCategoryValue" class="form-input" type="text" placeholder="مثلاً نایلون" list="bulkCategoryList"><datalist id="bulkCategoryList">' + catOpts + '</datalist></div>' +
      '<button id="bulkCategoryApply" class="btn-save"><i class="ph ph-check"></i> اعمال</button>';
    openModal('تغییر دسته‌بندی گروهی', html);
    document.getElementById('bulkCategoryApply').addEventListener('click', async function() {
      const val = document.getElementById('bulkCategoryValue').value.trim();
      if (!val) { toast('دسته‌بندی را وارد کن'); return; }
      const btn = document.getElementById('bulkCategoryApply');
      btn.disabled = true;
      btn.innerHTML = '<i class="ph ph-hourglass"></i> در حال اعمال...';
      let count = 0;
      for (const pid of ids) {
        const p = state.products.find(function(x) { return x.id === pid; });
        if (!p) continue;
        const fp = Object.assign({}, p, { category: val, _existing: true });
        delete fp._pending;
        delete fp.stocks;
        await pushOp({ type: 'product_upsert', payload: fp });
        count++;
      }
      toast('<i class="ph ph-check-circle"></i> ' + faNum(count) + ' کالا تغییر کرد', 'success');
      auditLog('تغییر دسته گروهی', { count: count, category: val });
      closeModal();
      selected.clear();
      const sa = document.getElementById('bulkSelectAll');
      if (sa) sa.checked = false;
      updateUI();
    });
  }

  function showBulkArchiveDialog(ids) {
    const html = '<div style="background:rgba(217,119,6,.08);border-radius:12px;padding:12px;margin-bottom:14px;font-size:13px;color:#92400e"><b>⚠️ ' + faNum(ids.length) + '</b> کالا به آرشیو می‌روند</div>' +
      '<div style="font-size:13px;color:var(--muted);margin-bottom:16px;line-height:1.8">کالاهای آرشیو شده از لیست فعال حذف می‌شوند ولی اطلاعاتشان حفظ می‌شود.</div>' +
      '<button id="bulkArchiveConfirm" class="btn-save" style="background:linear-gradient(135deg,#d97706,#b45309)"><i class="ph ph-archive"></i> تأیید آرشیو</button>';
    openModal('آرشیو گروهی', html);
    document.getElementById('bulkArchiveConfirm').addEventListener('click', async function() {
      const btn = document.getElementById('bulkArchiveConfirm');
      btn.disabled = true;
      btn.innerHTML = '<i class="ph ph-hourglass"></i> در حال آرشیو...';
      let count = 0;
      for (const pid of ids) {
        const p = state.products.find(function(x) { return x.id === pid; });
        if (!p) continue;
        await pushOp({ type: 'product_archive', payload: { id: pid, is_archived: true, name: p.name } });
        count++;
      }
      toast('<i class="ph ph-check-circle"></i> ' + faNum(count) + ' کالا آرشیو شد', 'success');
      auditLog('آرشیو گروهی', { count: count });
      closeModal();
      selected.clear();
      const sa = document.getElementById('bulkSelectAll');
      if (sa) sa.checked = false;
      updateUI();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initObserver);
  } else {
    setTimeout(initObserver, 500);
  }
})();

`;

const bootMarker = '\nboot();';
if (app.includes(bootMarker)) {
  app = app.replace(bootMarker, bulkCode + '\nboot();');
  fs.writeFileSync(appPath, app, 'utf8');
  console.log('✅ ۳. اسکریپت bulk actions اضافه شد');
} else {
  console.error('❌ boot() پیدا نشد');
  process.exit(1);
}

// ═══ ۴. CACHE_VERSION ═══
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, "const CACHE_VERSION = 'v" + Date.now() + "';");
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ ۴. CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');