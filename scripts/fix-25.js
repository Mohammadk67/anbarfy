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
// ۱. index.html — اضافه کردن کتابخانه‌ها و تایل‌های جدید
// ═══════════════════════════════════════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

// اضافه کردن zxing-js
if (!html.includes('zxing')) {
  html = html.replace(
    '<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>',
    '<script src="https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js"></script>\n  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>'
  );
  console.log('✅ index.html: zxing-js اضافه شد');
}

// اضافه کردن تایل‌های جدید به فضای کاری
if (!html.includes('data-ws="advanced"')) {
  const settingsTile = /<button class="workspace-tile" data-ws="settings">[\s\S]*?<\/button>/;
  if (settingsTile.test(html)) {
    html = html.replace(settingsTile, `<button class="workspace-tile" data-ws="advanced">
            <i class="ph ph-rocket"></i>
            <span>پیشرفته</span>
          </button>
          $&`);
    console.log('✅ index.html: تایل پیشرفته اضافه شد');
  }
}

fs.writeFileSync(htmlPath, html, 'utf8');

// ═══════════════════════════════════════════
// ۲. app2.js — کدهای پیشرفته
// ═══════════════════════════════════════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__advancedInjected')) {
  console.log('⏭️ app2.js: قبلاً هست');
  process.exit(0);
}

const advancedCode = `

// ═══════════════════════════════════════════════════════════
// قابلیت‌های پیشرفته (فاز ۸)
// ═══════════════════════════════════════════════════════════
window.__advancedInjected = true;

// ─── ۱. اسکن بارکد ───
let barcodeReader = null;

function openBarcodeScanner(onResult) {
  const html = \`
    <div id="barcodeReader" style="width:100%;height:400px;position:relative;background:#000;border-radius:16px;overflow:hidden"></div>
    <div style="text-align:center;margin-top:12px;color:var(--muted);font-size:12px">
      دوربین را به سمت بارکد بگیرید
    </div>
    <button id="closeBarcode" class="btn-secondary" style="margin-top:12px">بستن</button>
  \`;
  openModal('اسکن بارکد', html);
  
  setTimeout(async () => {
    try {
      const codeReader = new ZXing.BrowserMultiFormatReader();
      barcodeReader = codeReader;
      
      const videoElement = document.createElement('video');
      videoElement.style.width = '100%';
      videoElement.style.height = '100%';
      videoElement.style.objectFit = 'cover';
      document.getElementById('barcodeReader').appendChild(videoElement);
      
      const result = await codeReader.decodeFromVideoDevice(null, videoElement, (result, err) => {
        if (result) {
          const code = result.getText();
          console.log('[barcode] scan result:', code);
          codeReader.reset();
          closeModal();
          
          // پیدا کردن کالا با بارکد
          const product = state.products.find(p => p.code === code || p.barcode === code);
          if (product) {
            toast(\`<i class="ph ph-check-circle"></i> کالا پیدا شد: \${product.name}\`, 'success');
            if (onResult) onResult(product, code);
          } else {
            toast(\`<i class="ph ph-info"></i> کالا با بارکد \${code} پیدا نشد\`, 'error');
            if (onResult) onResult(null, code);
          }
        }
      });
    } catch (e) {
      console.error('[barcode] error:', e);
      document.getElementById('barcodeReader').innerHTML = 
        '<div style="color:#fff;text-align:center;padding:40px">دوربین در دسترس نیست</div>';
    }
  }, 300);
  
  document.getElementById('closeBarcode').addEventListener('click', () => {
    if (barcodeReader) barcodeReader.reset();
    closeModal();
  });
}

// ─── ۲. اعلان‌های هوشمند (Web Push) ───
async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    toast('مرورگر شما از اعلان پشتیبانی نمی‌کند');
    return false;
  }
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') {
    toast('اعلان‌ها قبلاً رد شده‌اند. از تنظیمات مرورگر فعال کنید.');
    return false;
  }
  const result = await Notification.requestPermission();
  return result === 'granted';
}

function sendLocalNotification(title, body, options = {}) {
  if (Notification.permission !== 'granted') return;
  const notification = new Notification(title, {
    body,
    icon: 'icons/logo.png',
    badge: 'icons/logo.png',
    ...options
  });
  notification.onclick = () => {
    window.focus();
    notification.close();
  };
  setTimeout(() => notification.close(), 10000);
}

// بررسی خودکار موجودی و ارسال اعلان
function checkStockNotifications() {
  if (Notification.permission !== 'granted') return;
  
  const activeProducts = state.products.filter(p => !p.is_archived);
  const lowStock = activeProducts.filter(p => {
    const total = totalStockOf(p.id);
    return total <= (Number(p.min_stock) || 0) && total > 0;
  });
  const outOfStock = activeProducts.filter(p => totalStockOf(p.id) <= 0);
  
  if (outOfStock.length > 0) {
    sendLocalNotification(
      '⚠️ کالای ناموجود',
      \`\${outOfStock.length} کالا موجودی صفر دارند\`,
      { tag: 'out-of-stock', requireInteraction: true }
    );
  }
  
  if (lowStock.length > 0) {
    sendLocalNotification(
      '🔔 کمبود موجودی',
      \`\${lowStock.length} کالا به حداقل موجودی رسیده‌اند\`,
      { tag: 'low-stock' }
    );
  }
}

// ─── ۳. داشبورد زنده و قابل تنظیم ───
const DASHBOARD_LAYOUT_KEY = 'anbar_dashboard_layout_v1';

const DEFAULT_DASHBOARD = [
  { id: 'statProducts', type: 'stat', label: 'کالاها', icon: 'ph-package', enabled: true },
  { id: 'statStockValue', type: 'stat', label: 'ارزش موجودی', icon: 'ph-coins', enabled: true },
  { id: 'statCustomers', type: 'stat', label: 'مشتریان', icon: 'ph-users', enabled: true },
  { id: 'statSales', type: 'stat', label: 'فروش کل', icon: 'ph-chart-line-up', enabled: true },
  { id: 'dashDueSoon', type: 'section', label: 'سررسیدهای نزدیک', enabled: true },
  { id: 'dashWarehouses', type: 'section', label: 'موجودی انبارها', enabled: true },
  { id: 'dashLowStock', type: 'section', label: 'هشدار موجودی کم', enabled: true },
  { id: 'dashReminders', type: 'section', label: 'یادآورهای نزدیک', enabled: true },
  { id: 'dashOpportunities', type: 'section', label: 'فرصت‌های فروش', enabled: true }
];

function getDashboardLayout() {
  try {
    const saved = localStorage.getItem(DASHBOARD_LAYOUT_KEY);
    if (saved) return JSON.parse(saved);
  } catch(e) {}
  return DEFAULT_DASHBOARD.map(x => ({ ...x }));
}

function saveDashboardLayout(layout) {
  localStorage.setItem(DASHBOARD_LAYOUT_KEY, JSON.stringify(layout));
}

function renderCustomizableDashboard() {
  const layout = getDashboardLayout();
  const container = document.getElementById('page-dashboard');
  if (!container) return;
  
  // فقط بخش‌های فعال را نمایش بده
  layout.forEach(item => {
    const el = document.getElementById(item.id);
    if (el) {
      const parentSection = el.closest('h2.section-title') || el.closest('.stats-grid');
      if (parentSection) {
        parentSection.style.display = item.enabled ? '' : 'none';
      }
    }
  });
  
  // اضافه کردن دکمه تنظیمات داشبورد
  if (!document.getElementById('dashSettingsBtn')) {
    const btn = document.createElement('button');
    btn.id = 'dashSettingsBtn';
    btn.innerHTML = '<i class="ph ph-gear"></i> تنظیم داشبورد';
    btn.className = 'btn-secondary';
    btn.style.cssText = 'margin-bottom:16px;width:auto;display:inline-flex';
    btn.addEventListener('click', openDashboardSettings);
    const firstSection = container.querySelector('.stats-grid');
    if (firstSection) firstSection.parentNode.insertBefore(btn, firstSection);
  }
}

function openDashboardSettings() {
  const layout = getDashboardLayout();
  const html = layout.map((item, idx) => \`
    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px dashed rgba(79,70,229,.14)">
      <div style="display:flex;align-items:center;gap:10px">
        <i class="ph \${item.icon || 'ph-square'}" style="font-size:20px;color:var(--primary)"></i>
        <span style="font-weight:700">\${item.label}</span>
      </div>
      <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
        <input type="checkbox" data-dash-idx="\${idx}" \${item.enabled ? 'checked' : ''} style="width:20px;height:20px">
      </label>
    </div>
  \`).join('');
  
  openModal('تنظیمات داشبورد', html + \`
    <button id="saveDashLayout" class="btn-save" style="margin-top:16px">
      <i class="ph ph-floppy-disk"></i> ذخیره
    </button>
  \`);
  
  document.getElementById('saveDashLayout').addEventListener('click', () => {
    const newLayout = layout.map((item, idx) => {
      const cb = document.querySelector(\`[data-dash-idx="\${idx}"]\`);
      return { ...item, enabled: cb ? cb.checked : item.enabled };
    });
    saveDashboardLayout(newLayout);
    closeModal();
    renderCustomizableDashboard();
    toast('<i class="ph ph-check-circle"></i> تنظیمات داشبورد ذخیره شد', 'success');
  });
}

// ─── ۴. حالت آفلاین پیشرفته (Optimistic UI) ───
function optimisticUpdate(action, payload, localUpdateFn) {
  // ۱. اعمال فوری روی UI (Optimistic)
  localUpdateFn();
  renderAll();
  
  // ۲. ذخیره در صف و ارسال به سرور در پس‌زمینه
  pushOp({ type: action, payload }).catch(err => {
    console.warn('[optimistic] sync failed:', err);
  });
  
  return true;
}

// ─── ۵. سفارش‌گذاری خودکار ───
function suggestReorder() {
  const activeProducts = state.products.filter(p => !p.is_archived);
  const suggestions = [];
  
  const now = Date.now();
  const thirtyDaysAgo = now - 30 * 86400000;
  
  activeProducts.forEach(p => {
    const total = totalStockOf(p.id);
    const minStock = Number(p.min_stock) || 0;
    
    // محاسبه نرخ فروش ۳۰ روز اخیر
    let soldQty = 0;
    state.invoices.filter(i => i.type === 'sale' && i.status === 'issued').forEach(inv => {
      const t = new Date(inv.date_iso || 0).getTime();
      if (t >= thirtyDaysAgo) {
        invoiceItemsOf(inv.id).forEach(it => {
          if (it.product_id === p.id) soldQty += Number(it.qty) || 0;
        });
      }
    });
    
    const dailyRate = soldQty / 30;
    const daysUntilEmpty = dailyRate > 0 ? Math.floor(total / dailyRate) : 999;
    
    // اگر موجودی کمتر از حداقل یا کمتر از ۷ روز آینده
    if (total <= minStock || daysUntilEmpty <= 7) {
      const suggestedQty = Math.max(
        minStock * 2,
        Math.ceil(dailyRate * 30)
      );
      suggestions.push({
        product: p,
        current: total,
        min: minStock,
        dailyRate,
        daysUntilEmpty,
        suggestedQty
      });
    }
  });
  
  // مرتب‌سازی بر اساس فوریت
  suggestions.sort((a, b) => a.daysUntilEmpty - b.daysUntilEmpty);
  
  if (suggestions.length === 0) {
    openModal('سفارش‌گذاری خودکار', '<div class="empty-state"><i class="ph ph-check-circle" style="color:var(--success)"></i>همه کالاها موجودی کافی دارند</div>');
    return;
  }
  
  const listHtml = suggestions.map(s => \`
    <div class="item" style="margin-bottom:8px;border-inline-start:3px solid \${s.daysUntilEmpty <= 3 ? 'var(--danger)' : 'var(--warn)'}">
      <div class="item-row">
        <div style="flex:1;min-width:0">
          <div class="item-title">\${esc(s.product.name)}</div>
          <div class="item-sub">
            موجودی: \${smartQty(s.current, s.product.unit)} • 
            حداقل: \${faNum(s.min)} • 
            فروش روزانه: \${faNumD(s.dailyRate)}
          </div>
          <div class="item-sub" style="color:\${s.daysUntilEmpty <= 3 ? 'var(--danger)' : 'var(--warn)'};font-weight:700">
            \${s.daysUntilEmpty <= 0 ? '❌ تمام شده!' : \`⏰ \${faNum(s.daysUntilEmpty)} روز تا اتمام\`}
          </div>
        </div>
        <div style="text-align:center;flex-shrink:0">
          <div style="font-size:11px;color:var(--muted)">پیشنهاد سفارش</div>
          <div style="font-size:16px;font-weight:800;color:var(--primary)">\${faNum(s.suggestedQty)}</div>
        </div>
      </div>
    </div>
  \`).join('');
  
  openModal('سفارش‌گذاری خودکار', \`
    <div style="font-size:13px;color:var(--muted);margin-bottom:12px">
      <i class="ph ph-info"></i> \${faNum(suggestions.length)} کالا نیاز به سفارش دارند
    </div>
    \${listHtml}
  \`);
}

// ─── ۶. CRM پیشرفته (یادداشت‌های مدیر) ───
function openManagerNotes(customerId) {
  const c = state.customers.find(x => x.id === customerId);
  if (!c) return;
  
  const notes = c.manager_notes || '';
  const html = \`
    <div class="form-group">
      <label>یادداشت‌های مدیر</label>
      <textarea id="managerNotes" class="form-input" rows="6" style="min-height:140px" placeholder="یادداشت خصوصی درباره این مشتری...">\${esc(notes)}</textarea>
    </div>
    <button id="saveManagerNotes" class="btn-save">
      <i class="ph ph-floppy-disk"></i> ذخیره یادداشت
    </button>
  \`;
  openModal('یادداشت مدیر', html);
  
  document.getElementById('saveManagerNotes').addEventListener('click', async () => {
    const newNotes = document.getElementById('managerNotes').value;
    await pushOp({
      type: 'customer_upsert',
      payload: { ...c, manager_notes: newNotes, _existing: true }
    });
    toast('<i class="ph ph-check-circle"></i> یادداشت ذخیره شد', 'success');
    closeModal();
  });
}

// ─── ۷. برنامه وفاداری ───
function calculateLoyaltyPoints(customerId) {
  const invoices = state.invoices.filter(i =>
    i.customer_id === customerId && i.type === 'sale' && i.status === 'issued'
  );
  const totalPurchase = invoices.reduce((s, i) => s + (Number(i.final) || 0), 0);
  // هر ۱۰۰,۰۰۰ تومان = ۱ امتیاز
  return Math.floor(totalPurchase / 100000);
}

function getLoyaltyTier(points) {
  if (points >= 500) return { name: '💎 الماس', color: '#8b5cf6', discount: 10 };
  if (points >= 200) return { name: '🥇 طلایی', color: '#d97706', discount: 7 };
  if (points >= 100) return { name: '🥈 نقره‌ای', color: '#6b7280', discount: 5 };
  if (points >= 50) return { name: '🥉 برنزی', color: '#b45309', discount: 3 };
  return { name: 'عادی', color: '#4b5563', discount: 0 };
}

function showLoyaltyReport() {
  const customers = state.customers.map(c => {
    const points = calculateLoyaltyPoints(c.id);
    const tier = getLoyaltyTier(points);
    return { customer: c, points, tier };
  }).sort((a, b) => b.points - a.points);
  
  const listHtml = customers.slice(0, 20).map(item => \`
    <div class="item" style="margin-bottom:8px">
      <div class="item-row">
        <div style="flex:1;min-width:0">
          <div class="item-title">\${esc(item.customer.name)}</div>
          <div class="item-sub">\${faNum(item.points)} امتیاز</div>
        </div>
        <div style="text-align:center">
          <span style="font-weight:800;color:\${item.tier.color}">\${item.tier.name}</span>
          \${item.tier.discount > 0 ? \`<div style="font-size:10px;color:var(--muted)">\${faNum(item.tier.discount)}٪ تخفیف</div>\` : ''}
        </div>
      </div>
    </div>
  \`).join('');
  
  openModal('برنامه وفاداری', \`
    <div class="settings-section" style="margin-bottom:12px">
      <div style="font-size:12px;color:var(--muted);line-height:1.8">
        <div><b>نحوه امتیازدهی:</b> هر ۱۰۰,۰۰۰ تومان خرید = ۱ امتیاز</div>
        <div><b>🥉 برنزی (۵۰+):</b> ۳٪ تخفیف</div>
        <div><b>🥈 نقره‌ای (۱۰۰+):</b> ۵٪ تخفیف</div>
        <div><b>🥇 طلایی (۲۰۰+):</b> ۷٪ تخفیف</div>
        <div><b>💎 الماس (۵۰۰+):</b> ۱۰٪ تخفیف</div>
      </div>
    </div>
    \${listHtml}
  \`);
}

// ─── ۸. تحلیل پیشرفته (نمودار) ───
function showAdvancedAnalytics() {
  const months = {};
  state.invoices.filter(i => i.type === 'sale' && i.status === 'issued').forEach(inv => {
    const iso = inv.date_iso || '';
    if (!iso) return;
    const d = new Date(iso);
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
    invoiceItemsOf(inv.id).forEach(it => {
      const p = state.products.find(x => x.id === it.product_id);
      if (p) months[key].cost += (Number(p.buy_price) || 0) * (Number(it.qty) || 0);
    });
  });
  
  const keys = Object.keys(months).sort().slice(-6);
  const maxRevenue = Math.max(...keys.map(k => months[k].revenue), 1);
  const monthNames = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  
  const barsHtml = keys.map(k => {
    const d = months[k];
    const height = Math.max(5, (d.revenue / maxRevenue) * 150);
    const profit = d.revenue - d.cost;
    const monthName = monthNames[Number(d.jm) - 1] || d.jm;
    return \`
      <div style="display:flex;flex-direction:column;align-items:center;flex:1">
        <div style="font-size:10px;color:var(--muted);margin-bottom:4px">\${faNum(profit)}</div>
        <div style="width:100%;height:\${height}px;background:linear-gradient(180deg,var(--primary),var(--accent));border-radius:6px 6px 0 0;min-height:5px"></div>
        <div style="font-size:10px;color:var(--muted);margin-top:4px;white-space:nowrap">\${monthName.substring(0, 4)}</div>
      </div>
    \`;
  }).join('');
  
  // محصولات برتر
  const productSales = {};
  state.invoices.filter(i => i.type === 'sale' && i.status === 'issued').forEach(inv => {
    invoiceItemsOf(inv.id).forEach(it => {
      if (!productSales[it.product_id]) productSales[it.product_id] = { name: it.product_name, total: 0, qty: 0 };
      productSales[it.product_id].total += Number(it.final_total) || 0;
      productSales[it.product_id].qty += Number(it.qty) || 0;
    });
  });
  const topProducts = Object.values(productSales).sort((a, b) => b.total - a.total).slice(0, 5);
  
  const topHtml = topProducts.map((p, i) => \`
    <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed rgba(79,70,229,.1)">
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-weight:800;color:var(--muted)">\${i + 1}.</span>
        <span style="font-weight:700">\${esc(p.name)}</span>
      </div>
      <div style="font-weight:800;color:var(--primary)">\${faNum(p.total)} ت</div>
    </div>
  \`).join('');
  
  openModal('تحلیل پیشرفته', \`
    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-chart-bar"></i> فروش ۶ ماه اخیر</div>
      <div style="display:flex;align-items:flex-end;gap:6px;height:200px;padding:10px 0">
        \${barsHtml}
      </div>
    </div>
    <div class="settings-section" style="margin-top:12px">
      <div class="settings-title"><i class="ph ph-trophy"></i> پرفروش‌ترین کالاها</div>
      \${topHtml || '<div class="empty-state" style="padding:20px">داده‌ای موجود نیست</div>'}
    </div>
  \`);
}

// ─── ۹. مدیریت چرخه عمر کالا ───
function analyzeProductLifecycle() {
  const activeProducts = state.products.filter(p => !p.is_archived);
  const result = { new: [], growing: [], mature: [], declining: [], dead: [] };
  
  const now = Date.now();
  const ninetyDaysAgo = now - 90 * 86400000;
  const thirtyDaysAgo = now - 30 * 86400000;
  
  activeProducts.forEach(p => {
    // محاسبه فروش ۳۰ و ۹۰ روز اخیر
    let sales30 = 0, sales90 = 0;
    state.invoices.filter(i => i.type === 'sale' && i.status === 'issued').forEach(inv => {
      const t = new Date(inv.date_iso || 0).getTime();
      if (t >= ninetyDaysAgo) {
        invoiceItemsOf(inv.id).forEach(it => {
          if (it.product_id === p.id) {
            const qty = Number(it.qty) || 0;
            sales90 += qty;
            if (t >= thirtyDaysAgo) sales30 += qty;
          }
        });
      }
    });
    
    const createdAt = p.created_at ? new Date(p.created_at).getTime() : 0;
    const ageDays = createdAt ? Math.floor((now - createdAt) / 86400000) : 999;
    const stock = totalStockOf(p.id);
    
    if (ageDays <= 30 && sales30 === 0) result.new.push({ p, sales30, sales90, stock });
    else if (sales30 > sales90 * 0.5 && sales30 > 0) result.growing.push({ p, sales30, sales90, stock });
    else if (sales30 > 0) result.mature.push({ p, sales30, sales90, stock });
    else if (sales90 > 0 && sales30 === 0) result.declining.push({ p, sales30, sales90, stock });
    else if (stock > 0 && sales90 === 0) result.dead.push({ p, sales30, sales90, stock });
  });
  
  const sections = [
    { key: 'new', label: 'جدید', icon: 'ph-sparkle', color: 'var(--primary)' },
    { key: 'growing', label: 'در حال رشد', icon: 'ph-trend-up', color: 'var(--success)' },
    { key: 'mature', label: 'بالغ', icon: 'ph-check-circle', color: 'var(--muted-dark)' },
    { key: 'declining', label: 'در حال کاهش', icon: 'ph-trend-down', color: 'var(--warn)' },
    { key: 'dead', label: 'راکد', icon: 'ph-prohibit', color: 'var(--danger)' }
  ];
  
  const html = sections.map(s => {
    const items = result[s.key];
    if (items.length === 0) return '';
    return \`
      <div class="settings-section" style="margin-bottom:12px">
        <div class="settings-title" style="color:\${s.color}">
          <i class="ph \${s.icon}"></i> \${s.label} (\${faNum(items.length)})
        </div>
        \${items.map(item => \`
          <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed rgba(79,70,229,.08)">
            <span>\${esc(item.p.name)}</span>
            <span style="font-size:12px;color:var(--muted)">موجودی: \${faNum(item.stock)}</span>
          </div>
        \`).join('')}
      </div>
    \`;
  }).join('');
  
  openModal('چرخه عمر کالا', html || '<div class="empty-state">کالایی موجود نیست</div>');
}

// ─── ۱۰. منوی پیشرفته ───
function openAdvancedMenu() {
  const html = \`
    <div class="workspace-grid">
      <button class="workspace-tile" data-adv="barcode">
        <i class="ph ph-barcode"></i>
        <span>اسکن بارکد</span>
      </button>
      <button class="workspace-tile" data-adv="reorder">
        <i class="ph ph-shopping-cart"></i>
        <span>سفارش خودکار</span>
      </button>
      <button class="workspace-tile" data-adv="loyalty">
        <i class="ph ph-medal"></i>
        <span>باشگاه مشتریان</span>
      </button>
      <button class="workspace-tile" data-adv="analytics">
        <i class="ph ph-chart-polar"></i>
        <span>تحلیل پیشرفته</span>
      </button>
      <button class="workspace-tile" data-adv="lifecycle">
        <i class="ph ph-arrows-clockwise"></i>
        <span>چرخه عمر کالا</span>
      </button>
      <button class="workspace-tile" data-adv="notifications">
        <i class="ph ph-bell-ringing"></i>
        <span>فعال‌سازی اعلان</span>
      </button>
      <button class="workspace-tile" data-adv="dashLayout">
        <i class="ph ph-squares-four"></i>
        <span>تنظیم داشبورد</span>
      </button>
    </div>
  \`;
  openModal('قابلیت‌های پیشرفته', html);
  
  document.querySelectorAll('[data-adv]').forEach(b => {
    b.addEventListener('click', async () => {
      const action = b.dataset.adv;
      closeModal();
      setTimeout(async () => {
        if (action === 'barcode') openBarcodeScanner((product) => {
          if (product) editProduct(product.id);
        });
        else if (action === 'reorder') suggestReorder();
        else if (action === 'loyalty') showLoyaltyReport();
        else if (action === 'analytics') showAdvancedAnalytics();
        else if (action === 'lifecycle') analyzeProductLifecycle();
        else if (action === 'notifications') {
          const granted = await requestNotificationPermission();
          if (granted) {
            toast('<i class="ph ph-check-circle"></i> اعلان‌ها فعال شدند', 'success');
            checkStockNotifications();
          }
        }
        else if (action === 'dashLayout') openDashboardSettings();
      }, 250);
    });
  });
}

// ─── راه‌اندازی ───
document.addEventListener('click', (e) => {
  const tile = e.target.closest('[data-ws="advanced"]');
  if (tile) openAdvancedMenu();
});

// راه‌اندازی داشبورد سفارشی بعد از اولین رندر
setTimeout(() => {
  renderCustomizableDashboard();
  // بررسی خودکار موجودی هر ۳۰ دقیقه
  setInterval(checkStockNotifications, 30 * 60 * 1000);
}, 3000);

`;

const bootMarker = '\nboot();';
if (!app.includes(bootMarker)) {
  console.error('❌ boot() پیدا نشد');
  process.exit(1);
}

app = app.replace(bootMarker, advancedCode + '\nboot();');
fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ app2.js: کدهای پیشرفته اضافه شد');

// ═══════════════════════════════════════════
// ۳. service-worker.js — به‌روزرسانی CACHE_VERSION
// ═══════════════════════════════════════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ service-worker.js: CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');