import { SUPABASE_URL, SUPABASE_ANON_KEY, APP_NAME } from './config.js';
import {
  saveCache, loadCache, clearCache, getCacheAge,
  queueOp, getAllPending, deletePending, getPendingCount,
  updatePendingOp
} from './db.js';
import {
  renderTimelineHtml,
  renderRemindersTabHtml,
  REMINDER_TYPES,
  REMINDER_PRIORITIES
} from './crm.js';
import { openNotesModal } from './notes.js';
import { openMapPicker, openMapViewer } from './map.js';
// ============================================================
// چک تنظیمات
// ============================================================
if (!SUPABASE_URL.startsWith('http') || !SUPABASE_ANON_KEY.startsWith('ey')) {
  document.body.innerHTML = `
    <div style="padding:40px;text-align:center;font-family:Tahoma">
      <h2 style="color:#dc2626">⚠️ تنظیمات ناقص</h2>
      <p>مقادیر <code>config.js</code> رو پر کن.</p>
    </div>`;
  throw new Error('Config missing');
}

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: 'anbar_auth_v1'
  }
});

// ============================================================
// ثابت‌ها
// ============================================================
const REASONS_IN = [
  { value: 'purchase',    label: 'خرید از تأمین‌کننده',   icon: 'ph-shopping-cart' },
  { value: 'return_sale', label: 'برگشت از فروش',         icon: 'ph-arrow-u-up-left' },
  { value: 'initial',     label: 'موجودی اول دوره',       icon: 'ph-package' },
  { value: 'adjust_add',  label: 'اصلاح موجودی (افزایش)', icon: 'ph-wrench' },
  { value: 'other_in',    label: 'سایر',                  icon: 'ph-dots-three' }
];
const REASONS_OUT = [
  { value: 'sale',            label: 'فروش',                      icon: 'ph-shopping-bag' },
  { value: 'waste',           label: 'ضایعات',                    icon: 'ph-trash' },
  { value: 'return_purchase', label: 'مرجوعی به تأمین‌کننده',      icon: 'ph-arrow-u-up-left' },
  { value: 'internal',        label: 'مصرف داخلی',                icon: 'ph-buildings' },
  { value: 'lost',            label: 'مفقودی',                    icon: 'ph-question' },
  { value: 'adjust_sub',      label: 'اصلاح موجودی (کاهش)',       icon: 'ph-wrench' },
  { value: 'other_out',       label: 'سایر',                      icon: 'ph-dots-three' }
];
const SALE_TYPES = [
  { value: 'retail',    label: 'مویرگی (خرده)' },
  { value: 'wholesale', label: 'عمده' }
];
const WEEK_DAYS = [
  { value: 0, label: 'شنبه' }, { value: 1, label: 'یکشنبه' },
  { value: 2, label: 'دوشنبه' }, { value: 3, label: 'سه‌شنبه' },
  { value: 4, label: 'چهارشنبه' }, { value: 5, label: 'پنجشنبه' },
  { value: 6, label: 'جمعه' }
];
const PAYMENT_TYPES = [
  { value: 'cash',   label: 'نقد',     icon: 'ph-money' },
  { value: 'credit', label: 'بدهکاری', icon: 'ph-calendar-clock' },
  { value: 'check',  label: 'چک',      icon: 'ph-notepad' },
  { value: 'mixed',  label: 'ترکیبی',  icon: 'ph-scales' }
];

function reasonLabel(v) { const r = [...REASONS_IN, ...REASONS_OUT].find(x => x.value === v); return r ? r.label : (v || '—'); }
function reasonIcon(v) { const r = [...REASONS_IN, ...REASONS_OUT].find(x => x.value === v); return r ? r.icon : 'ph-dots-three'; }
function saleTypeLabel(v) { const t = SALE_TYPES.find(x => x.value === v); return t ? t.label : ''; }
function visitDayLabel(v) {
  if (v === null || v === undefined) return '—';
  const d = WEEK_DAYS.find(x => x.value === v); return d ? d.label : '—';
}
function paymentTypeLabel(v) { const p = PAYMENT_TYPES.find(x => x.value === v); return p ? p.label : (v || '—'); }
function paymentTypeIcon(v) { const p = PAYMENT_TYPES.find(x => x.value === v); return p ? p.icon : 'ph-money'; }

// ============================================================
// وضعیت
// ============================================================
const state = {
  user: null, profile: null, online: navigator.onLine,
  products: [], warehouses: [], stockMap: {}, profilesMap: {},
  transactions: [], transfers: [],
    customers: [], openingBalances: {}, suppliers: [], supplierProducts: {},
  invoices: [], invoiceItems: {}, quotations: [], quotationItems: {}, payments: [], reminders: [], notes: [],
  editingProductId: null, searchQuery: '', productTab: 'active',
  ioTab: 'inout', ioType: 'in', stockTabWh: null, stockTabSearch: '',
  historySearch: '', historyRange: 'all',
  customerSearch: '', editingCustomerId: null,
    partyTab: 'customers', supplierSearch: '',
  editingSupplierId: null, editingSupplierProducts: null, editingSupplierUnitOpts: null,
  invoiceSearch: '', invoiceFilter: 'all', invoiceMode: 'invoices', quotationFilter: 'all',
  invDraft: null,
  loaded: false, cacheLoaded: false, lastSyncAt: null
};

let flushing = false;
let flushTimer = null;

// ============================================================
// Splash
// ============================================================
const SPLASH_MIN_TIME = 1800;
const bootStartTime = Date.now();
let splashHidden = false;

function hideSplash(callback) {
  if (splashHidden) { callback && callback(); return; }
  const splash = document.getElementById('splashScreen');
  if (!splash) { splashHidden = true; callback && callback(); return; }
  const elapsed = Date.now() - bootStartTime;
  const remaining = Math.max(0, SPLASH_MIN_TIME - elapsed);
  setTimeout(() => {
    splash.classList.add('fade-out');
    setTimeout(() => {
      splash.hidden = true;
      splash.style.display = 'none';
      splashHidden = true;
      callback && callback();
    }, 500);
  }, remaining);
}

// ============================================================
// ابزارها
// ============================================================
const $  = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

function toast(msg, type = '') {
  const t = $('#toast');
  if (!t) return;
  t.innerHTML = msg;
  t.className = 'toast show ' + type;
  clearTimeout(t._tm);
  t._tm = setTimeout(() => t.className = 'toast ' + type, 2400);
}
function faNum(n) {
  const num = Math.round(Number(n) || 0);
  const sign = num < 0 ? '−' : '';
  const abs = Math.abs(num).toString();
  const withSep = abs.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return sign + withSep.replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
}

function faNumD(n) {
  const num = Number(n) || 0;
  const sign = num < 0 ? '−' : '';
  const abs = Math.abs(num);
  // سه رقم اعشار حداکثر، بدون صفر اضافی
  const str = abs.toFixed(3).replace(/\.?0+$/, '');
  const parts = str.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return sign + parts.join('.').replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
}
function esc(s) { return String(s || '').replace(/[<>&"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c])); }
function parseNum(v) {
  if (v === null || v === undefined || v === '') return 0;
  const s = String(v).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g, '').trim();
  const n = Number(s); return isNaN(n) ? 0 : n;
}
function toFa(iso) { try { return new Date(iso).toLocaleDateString('fa-IR'); } catch { return iso || ''; } }
function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function newId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}
function smartQty(qty, unit) {
  const q = Number(qty) || 0, u = unit || '', absQ = Math.abs(q);
  if ((u === 'کیلوگرم' || u === 'kg') && absQ >= 1000) return faNumD(q / 1000) + ' تن';
  return faNumD(q) + (u ? ' ' + u : '');
}
function smartQtyNum(qty, unit) {
  const q = Number(qty) || 0, u = unit || '', absQ = Math.abs(q);
  if ((u === 'کیلوگرم' || u === 'kg') && absQ >= 1000) return faNumD(q / 1000) + ' تن';
  return faNumD(q);
}
function totalStockOf(productId) {
  const map = state.stockMap[productId] || {};
  return Object.values(map).reduce((sum, q) => sum + (Number(q) || 0), 0);
}
function stockInWh(productId, warehouseId) { return (state.stockMap[productId]?.[warehouseId]) || 0; }
function timeAgo(ms) {
  if (!ms) return '';
  const sec = Math.floor(ms / 1000);
  if (sec < 60) return 'الآن';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${faNum(min)} دقیقه پیش`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${faNum(hr)} ساعت پیش`;
  return `${faNum(Math.floor(hr / 24))} روز پیش`;
}
function isNetworkError(err) {
  if (!err) return false;
  const msg = String(err.message || err).toLowerCase();
  return msg.includes('failed to fetch') || msg.includes('networkerror') ||
         msg.includes('network request failed') || msg.includes('load failed') ||
         msg.includes('timeout') || msg.includes('err_internet_disconnected') ||
         msg.includes('err_name_not_resolved');
}
function isMobileDevice() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

// ============================================================
// چاپ فاکتور با printArea
// ============================================================
function printInvoiceIframe(inv) {
  const src = document.getElementById('pdfContent');
  if (!src) { toast('فاکتور آماده نیست', 'error'); return; }

  const printArea = document.getElementById('printArea');
  if (!printArea) { toast('سیستم چاپ آماده نیست', 'error'); return; }

  printArea.innerHTML = '';
  printArea.style.display = 'block';

  const clone = src.cloneNode(true);
  clone.removeAttribute('id');
  clone.querySelectorAll('button, .no-print').forEach(el => el.remove());
  printArea.appendChild(clone);

  const waitForImages = () => {
    const imgs = printArea.querySelectorAll('img');
    return Promise.all(Array.from(imgs).map(img => {
      if (img.complete && img.naturalHeight > 0) return Promise.resolve();
      return new Promise(r => {
        img.onload = r;
        img.onerror = r;
        setTimeout(r, 2000);
      });
    }));
  };
  const waitForFonts = () => {
    if (document.fonts && document.fonts.ready) return document.fonts.ready.catch(() => {});
    return Promise.resolve();
  };

  Promise.all([waitForImages(), waitForFonts()]).then(() => {
    setTimeout(() => {
      try { window.print(); } catch (e) {
        console.error('print error:', e);
        toast('خطا در چاپ', 'error');
      }
      setTimeout(() => {
        printArea.style.display = '';
        printArea.innerHTML = '';
      }, 1000);
    }, 400);
  });
}

// ============================================================
// تولید PDF با html3pdf (روی #pdfContent)
// ============================================================
async function generateInvoicePdfBlob(inv) {
  const element = document.getElementById('pdfContent');
  if (!element) throw new Error('فاکتور آماده نیست');

  const worker = window.html3pdf;
  if (!worker) throw new Error('کتابخانه PDF لود نشده');

  const opt = {
    margin: [8, 8, 8, 8],
    filename: `invoice-${inv.no}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff'
    },
    jsPDF: {
      unit: 'mm',
      format: 'a4',
      orientation: 'portrait'
    },
    pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
  };

  return await worker().set(opt).from(element).outputPdf('blob');
}

// ═══ مشتری ═══
function customerBalance(customerId) {
  const balances = state.openingBalances[customerId] || [];
  const opening = balances.reduce((s, b) => s + (Number(b.amount) || 0), 0);

  const invs = state.invoices.filter(i => i.customer_id === customerId && i.type === 'sale' && i.status === 'issued');
  const invoicesSum = invs.reduce((s, i) => s + (Number(i.final) || 0), 0);
  const invoicePaid = invs.reduce((s, i) => s + (Number(i.paid_amount) || 0), 0);

  const returns = state.invoices.filter(i => i.customer_id === customerId && i.type === 'return_sale' && i.status === 'issued');
  const returnsSum = returns.reduce((s, i) => s + (Number(i.final) || 0), 0);

  const paymentList = state.payments.filter(p => p.customer_id === customerId);
  const paymentsSum = paymentList.reduce((s, p) => {
    const t = p.type || 'receive';
    if (t === 'receive') return s + (Number(p.amount) || 0);
    if (t === 'refund')  return s - (Number(p.amount) || 0);
    return s;
  }, 0);

  const paid = invoicePaid + paymentsSum;
  return {
    opening: opening,
    invoices: invoicesSum,
    paid: paid,
    invoicePaid: invoicePaid,
    paymentsSum: paymentsSum,
    paymentList: paymentList,
    returnsSum: returnsSum,
    balance: opening + invoicesSum - returnsSum - paid
  };
}
function customerSegment(c) {
  if (c.is_active === false) return 'inactive';
  const createdAt = c.created_at ? new Date(c.created_at) : null;
  const ageDays = createdAt ? Math.floor((Date.now() - createdAt.getTime()) / 86400000) : 0;
  const bal = customerBalance(c.id);
  if (c.credit_limit > 0 && bal.balance > c.credit_limit) return 'risk';
  if (ageDays < 30) return 'new';
  if (c.credit_limit > 0 && bal.balance >= c.credit_limit * 0.7) return 'followup';
  if (bal.paid > 0 && bal.paid > 50000000) return 'vip';
  return 'active';
}
function customerSegmentLabel(seg) {
  return { vip: '⭐ VIP', active: '🟢 فعال', new: '🆕 جدید', followup: '🟡 نیازمند پیگیری', risk: '🔴 در خطر', inactive: '⚫ غیرفعال' }[seg] || '🟢 فعال';
}
function customerSegmentClass(seg) {
  return { vip: 'vip', active: 'active', new: 'new', followup: 'followup', risk: 'risk', inactive: 'inactive' }[seg] || 'active';
}
function invoiceItemsOf(invoiceId) { return state.invoiceItems[invoiceId] || []; }
function nextInvoiceNo() {
  const maxNo = state.invoices.reduce((m, i) => Math.max(m, Number(i.no) || 0), 1000);
  return maxNo + 1;
}

// ============================================================
// اینترنت + بج‌ها
// ============================================================
function updateNetBadge() {
  const badge = $('#netBadge'); const syncEl = $('#syncStatus');
  if (!badge) return;
  if (state.online) {
    badge.className = 'net-badge online';
    badge.innerHTML = '<i class="ph ph-wifi-high"></i> متصل';
    if (syncEl && !syncEl.classList.contains('syncing')) {
      syncEl.className = 'sync-status online';
      syncEl.innerHTML = '<i class="ph ph-cloud-check"></i>';
    }
  } else {
    badge.className = 'net-badge offline';
    badge.innerHTML = '<i class="ph ph-wifi-slash"></i> آفلاین';
    if (syncEl) {
      syncEl.className = 'sync-status offline';
      syncEl.innerHTML = '<i class="ph ph-cloud-slash"></i>';
    }
  }
}
async function updateOfflineBanner() {
  const icon = document.getElementById('offlineIconBtn');
  if (!icon) return;

  // 🛡️ تمیزکاری: اگه متن اضافی داخل دکمه مونده، پاکش کن
  if (icon.textContent && icon.textContent.trim() && !icon.querySelector('i')) {
    icon.innerHTML = '<i class="ph ph-wifi-slash"></i>';
  }

  if (state.online) {
    icon.style.display = 'none';
    return;
  }

  // آفلاین — آیکون رو نشون بده
  icon.style.display = 'flex';

  // کلیک: نمایش جزئیات
  if (!icon.dataset.bound) {
    icon.dataset.bound = '1';
    icon.addEventListener('click', async () => {
      let ageText = 'نامشخص';
      try {
        const age = await getCacheAge();
        if (age) {
          const min = Math.floor(age / 60000);
          if (min < 1) ageText = 'همین الان';
          else if (min < 60) ageText = faNum(min) + ' دقیقه پیش';
          else ageText = faNum(Math.floor(min / 60)) + ' ساعت پیش';
        }
      } catch (e) {}

      let pendingCount = 0;
      try { pendingCount = await getPendingCount(); } catch (e) {}

      const html =
        '<div style="text-align:center;padding:20px 0">' +
        '<div style="font-size:56px;color:#d97706;margin-bottom:12px"><i class="ph ph-wifi-slash"></i></div>' +
        '<div style="font-size:16px;font-weight:800;margin-bottom:6px">حالت آفلاین</div>' +
        '<div style="font-size:13px;color:var(--muted);line-height:1.8">' +
        'شما در حال مشاهده‌ی داده‌های ذخیره‌شده روی این دستگاه هستید.' +
        '</div>' +
        '</div>' +
        '<div class="settings-section">' +
        '<div style="display:flex;justify-content:space-between;padding:8px 0;font-size:13px">' +
        '<span>آخرین به‌روزرسانی:</span>' +
        '<b>' + ageText + '</b>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;padding:8px 0;font-size:13px">' +
        '<span>عملیات در انتظار سینک:</span>' +
        '<b>' + faNum(pendingCount) + ' مورد</b>' +
        '</div>' +
        '</div>' +
        '<button id="tryReconnectBtn" class="btn-save" style="margin-top:12px">' +
        '<i class="ph ph-arrows-clockwise"></i> بررسی اتصال' +
        '</button>';

      openModal('حالت آفلاین', html);

      const tryBtn = document.getElementById('tryReconnectBtn');
      if (tryBtn) tryBtn.addEventListener('click', async () => {
        tryBtn.disabled = true;
        tryBtn.innerHTML = '<i class="ph ph-hourglass"></i> در حال بررسی...';
        const ok = await checkRealConnection();
        if (ok) {
          state.online = true;
          updateNetBadge();
          updateOfflineBanner();
          toast('<i class="ph ph-check-circle"></i> اتصال برقرار شد', 'success');
          closeModal();
          flushPending().then(() => loadAll()).catch(() => {});
        } else {
          toast('<i class="ph ph-warning"></i> هنوز آفلاین هستید', 'error');
          tryBtn.disabled = false;
          tryBtn.innerHTML = '<i class="ph ph-arrows-clockwise"></i> بررسی اتصال';
        }
      });
    });
  }
}

// ============================================================
// صف عملیات
// ============================================================
function opLabel(op) {
  switch(op.type) {
    case 'product_upsert': return { name: op.payload.name || '—', type: op.payload._existing ? 'ویرایش کالا' : 'کالای جدید', icon: 'ph-package' };
    case 'product_delete': return { name: op.payload.name || '—', type: 'حذف کالا', icon: 'ph-trash' };
    case 'product_archive': return { name: op.payload.name || '—', type: op.payload.is_archived ? 'آرشیو' : 'بازگردانی', icon: 'ph-archive' };
    case 'transaction_create': { const p = state.products.find(x => x.id === op.payload.product_id); return { name: p?.name || '—', type: op.payload.type === 'in' ? 'ورود' : 'خروج', icon: op.payload.type === 'in' ? 'ph-arrow-down' : 'ph-arrow-up' }; }
    case 'transfer_create': { const p = state.products.find(x => x.id === op.payload.product_id); return { name: p?.name || '—', type: 'انتقال', icon: 'ph-arrows-left-right' }; }
    case 'warehouse_upsert': return { name: op.payload.name || '—', type: op.payload._existing ? 'ویرایش انبار' : 'انبار جدید', icon: 'ph-warehouse' };
    case 'warehouse_delete': return { name: op.payload.name || '—', type: 'حذف انبار', icon: 'ph-trash' };
    case 'supplier_upsert': return { name: op.payload.name || '—', type: op.payload._existing ? 'ویرایش تأمین‌کننده' : 'تأمین‌کننده جدید', icon: 'ph-truck' };
    case 'supplier_delete': return { name: op.payload.name || '—', type: 'حذف تأمین‌کننده', icon: 'ph-trash' };
    case 'customer_upsert': return { name: op.payload.name || '—', type: op.payload._existing ? 'ویرایش مشتری' : 'مشتری جدید', icon: 'ph-user' };
    case 'customer_delete': return { name: op.payload.name || '—', type: 'حذف مشتری', icon: 'ph-trash' };
    case 'opening_balance_create': return { name: op.payload._customerName || '—', type: 'بدهی اول دوره', icon: 'ph-receipt' };
    case 'opening_balance_delete': return { name: op.payload._customerName || '—', type: 'حذف بدهی', icon: 'ph-trash' };
    case 'invoice_upsert': return { name: op.payload.invoice?.customer_name || '—', type: 'فاکتور جدید', icon: 'ph-receipt' };
    case 'invoice_delete': return { name: op.payload.customer || '—', type: 'حذف فاکتور', icon: 'ph-trash' };
    case 'payment_create': return { name: op.payload._customerName || '—', type: 'پرداخت جدید', icon: 'ph-coins' };
    case 'payment_delete': return { name: op.payload._customerName || '—', type: 'حذف پرداخت', icon: 'ph-trash' };
case 'reminder_upsert': return { name: op.payload.title || '—', type: op.payload._existing ? 'ویرایش یادآور' : 'یادآور جدید', icon: 'ph-bell' };
case 'reminder_delete': return { name: op.payload.title || '—', type: 'حذف یادآور', icon: 'ph-trash' };
case 'reminder_done':   return { name: op.payload.title || '—', type: 'انجام یادآور', icon: 'ph-check-circle' };
case 'note_upsert': return { name: op.payload.title || '—', type: op.payload._existing ? 'ویرایش یادداشت' : 'یادداشت جدید', icon: 'ph-notebook' };
case 'note_delete': return { name: op.payload.title || '—', type: 'حذف یادداشت', icon: 'ph-trash' };
case 'quotation_upsert': return { name: op.payload.quotation?.customer_name || '—', type: 'پیش‌فاکتور جدید', icon: 'ph-file-text' };
case 'quotation_delete': return { name: op.payload.customer || '—', type: 'حذف پیش‌فاکتور', icon: 'ph-trash' };
    default: return { name: '—', type: op.type, icon: 'ph-dots-three' };
  }
}

async function updatePendingUI() {
  try {
    const count = await getPendingCount();
    const badge = $('#pendingBadge');
    if (badge) {
      if (count > 0) { badge.hidden = false; badge.innerHTML = '<i class="ph ph-hourglass"></i> ' + faNum(count); }
      else badge.hidden = true;
    }
    const banner = $('#pendingBanner');
    const bannerCount = $('#pendingBannerCount');
    const list = $('#pendingList');
    if (count > 0) {
      if (banner) banner.hidden = false;
      if (bannerCount) bannerCount.textContent = faNum(count);
      const items = await getAllPending();
      if (list && items.length) {
        list.hidden = false;
        list.innerHTML = `
          <div class="pending-list-title">
            <span><i class="ph ph-hourglass"></i> عملیات در انتظار سینک</span>
            <span>${faNum(items.length)} مورد</span>
          </div>
          ${items.map(op => {
            const lb = opLabel(op);
            const t = op.createdAt ? timeAgo(Date.now() - op.createdAt) : '—';
            const failTag = op._failCount > 0 ? `<div class="pending-op-type" style="background:rgba(220,38,38,.12);color:var(--danger)">خطا ${faNum(op._failCount)}×</div>` : '';
            return `<div class="pending-op">
                <i class="ph ${lb.icon}" style="color:var(--warn);font-size:14px"></i>
                <div class="pending-op-name">${esc(lb.name)}</div>
                <div class="pending-op-type">${esc(lb.type)}</div>
                ${failTag}
                <div class="pending-op-time">${esc(t)}</div>
              </div>`;
          }).join('')}`;
      } else if (list) list.hidden = true;
    } else {
      if (banner) banner.hidden = true;
      if (list) list.hidden = true;
    }
  } catch (e) { console.warn('updatePendingUI error:', e); }
}

// ============================================================
// اعمال عملیات روی state لوکال
// ============================================================
function applyPendingOpLocal(op) {
  switch(op.type) {
    case 'product_upsert': {
      const { _existing, ...prod } = op.payload;
      const idx = state.products.findIndex(x => x.id === prod.id);
      if (idx >= 0) state.products[idx] = { ...state.products[idx], ...prod, _pending: true };
      else state.products.unshift({ ...prod, _pending: true });
      if (op.stocks) {
        state.stockMap[prod.id] = {};
        op.stocks.forEach(s => { state.stockMap[prod.id][s.warehouse_id] = Number(s.quantity) || 0; });
      }
      break;
    }
    case 'product_delete':
      state.products = state.products.filter(x => x.id !== op.payload.id);
      delete state.stockMap[op.payload.id];
      break;
    case 'product_archive': {
      const p = state.products.find(x => x.id === op.payload.id);
      if (p) { p.is_archived = !!op.payload.is_archived; p._pending = true; }
      break;
    }
    case 'transaction_create': {
      state.transactions.unshift({ ...op.payload, _pending: true });
      if (op.stockOp) {
        const { product_id, warehouse_id, delta } = op.stockOp;
        if (!state.stockMap[product_id]) state.stockMap[product_id] = {};
        const cur = state.stockMap[product_id][warehouse_id] || 0;
        state.stockMap[product_id][warehouse_id] = cur + Number(delta);
      }
      break;
    }
    case 'transfer_create': {
      state.transfers.unshift({ ...op.payload, _pending: true });
      if (op.stockOp) {
        const { from_warehouse_id, to_warehouse_id, product_id, qty } = op.stockOp;
        if (!state.stockMap[product_id]) state.stockMap[product_id] = {};
        const fromCur = state.stockMap[product_id][from_warehouse_id] || 0;
        const toCur = state.stockMap[product_id][to_warehouse_id] || 0;
        state.stockMap[product_id][from_warehouse_id] = fromCur - Number(qty);
        state.stockMap[product_id][to_warehouse_id] = toCur + Number(qty);
      }
      break;
    }
    case 'warehouse_upsert': {
      const { _existing, ...wh } = op.payload;
      const idx = state.warehouses.findIndex(x => x.id === wh.id);
      if (idx >= 0) state.warehouses[idx] = { ...state.warehouses[idx], ...wh, _pending: true };
      else state.warehouses.push({ ...wh, _pending: true });
      break;
    }
    case 'warehouse_delete':
      state.warehouses = state.warehouses.filter(x => x.id !== op.payload.id);
      Object.keys(state.stockMap).forEach(pid => {
        if (state.stockMap[pid]) delete state.stockMap[pid][op.payload.id];
      });
      break;
    case 'supplier_upsert': {
      const { _existing, products, ...sup } = op.payload;
      const idx = state.suppliers.findIndex(x => x.id === sup.id);
      if (idx >= 0) state.suppliers[idx] = { ...state.suppliers[idx], ...sup, _pending: true };
      else state.suppliers.unshift({ ...sup, _pending: true });
      if (products) state.supplierProducts[sup.id] = products;
      break;
    }
    case 'supplier_delete':
      state.suppliers = state.suppliers.filter(x => x.id !== op.payload.id);
      delete state.supplierProducts[op.payload.id];
      break;
    case 'customer_upsert': {
      const { _existing, ...cust } = op.payload;
      const idx = state.customers.findIndex(x => x.id === cust.id);
      if (idx >= 0) state.customers[idx] = { ...state.customers[idx], ...cust, _pending: true };
      else state.customers.unshift({ ...cust, _pending: true });
      break;
    }
    case 'customer_delete':
      state.customers = state.customers.filter(x => x.id !== op.payload.id);
      delete state.openingBalances[op.payload.id];
      break;
    case 'opening_balance_create': {
      const { _customerName, ...bal } = op.payload;
      if (!state.openingBalances[bal.customer_id]) state.openingBalances[bal.customer_id] = [];
      state.openingBalances[bal.customer_id].unshift({ ...bal, _pending: true });
      break;
    }
    case 'opening_balance_delete': {
      const cid = op.payload.customer_id;
      if (state.openingBalances[cid]) {
        state.openingBalances[cid] = state.openingBalances[cid].filter(b => b.id !== op.payload.id);
      }
      break;
    }
    case 'invoice_upsert': {
      const { invoice, items } = op.payload;
      const cleanInv = { ...invoice };
      delete cleanInv._existing;
      const idx = state.invoices.findIndex(x => x.id === cleanInv.id);
      if (idx >= 0) state.invoices[idx] = { ...state.invoices[idx], ...cleanInv, _pending: true };
      else state.invoices.unshift({ ...cleanInv, _pending: true });
      if (items) state.invoiceItems[cleanInv.id] = items;
      if (op.stockOps) {
        op.stockOps.forEach(so => {
          const { product_id, warehouse_id, delta } = so;
          if (!state.stockMap[product_id]) state.stockMap[product_id] = {};
          const cur = state.stockMap[product_id][warehouse_id] || 0;
          state.stockMap[product_id][warehouse_id] = cur + Number(delta);
        });
      }
      break;
    }
    case 'invoice_delete': {
      const inv = state.invoices.find(x => x.id === op.payload.id);
      if (inv && op.stockOps) {
        op.stockOps.forEach(so => {
          const { product_id, warehouse_id, delta } = so;
          if (!state.stockMap[product_id]) state.stockMap[product_id] = {};
          const cur = state.stockMap[product_id][warehouse_id] || 0;
          state.stockMap[product_id][warehouse_id] = cur + Number(delta);
        });
      }
      state.invoices = state.invoices.filter(x => x.id !== op.payload.id);
      delete state.invoiceItems[op.payload.id];
      break;
    }
    case 'payment_create': {
      const { _customerName, ...pay } = op.payload;
      state.payments.unshift({ ...pay, _pending: true });
      break;
    }
case 'reminder_upsert': {
  const { _existing, ...rem } = op.payload;
  const idx = state.reminders.findIndex(x => x.id === rem.id);
  if (idx >= 0) state.reminders[idx] = { ...state.reminders[idx], ...rem, _pending: true };
  else state.reminders.unshift({ ...rem, _pending: true });
  break;
}
case 'reminder_delete':
  state.reminders = state.reminders.filter(x => x.id !== op.payload.id);
  break;
case 'reminder_done': {
  const r = state.reminders.find(x => x.id === op.payload.id);
  if (r) { r.status = 'done'; r.done_at = new Date().toISOString(); r._pending = true; }
  break;
}
    case 'note_upsert': {
      const { _existing, ...note } = op.payload;
      const idx = state.notes.findIndex(x => x.id === note.id);
      if (idx >= 0) state.notes[idx] = { ...state.notes[idx], ...note, _pending: true };
      else state.notes.unshift({ ...note, _pending: true });
      break;
    }
    case 'note_delete':
      state.notes = state.notes.filter(x => x.id !== op.payload.id);
      break;
case 'quotation_upsert': {
  const { quotation, items } = op.payload;
  const cleanQ = { ...quotation };
  delete cleanQ._existing;
  const idx = state.quotations.findIndex(x => x.id === cleanQ.id);
  if (idx >= 0) state.quotations[idx] = { ...state.quotations[idx], ...cleanQ, _pending: true };
  else state.quotations.unshift({ ...cleanQ, _pending: true });
  if (items) state.quotationItems[cleanQ.id] = items;
  break;
}
case 'quotation_delete': {
  state.quotations = state.quotations.filter(x => x.id !== op.payload.id);
  delete state.quotationItems[op.payload.id];
  break;
}
    case 'payment_delete': {
      state.payments = state.payments.filter(p => p.id !== op.payload.id);
      break;
    }
  }
}

// ============================================================
// ارسال عملیات به سرور
// ============================================================
async function sendOpToServer(op) {
  switch(op.type) {
    case 'product_upsert': {
      const { _existing, ...prod } = op.payload;
      const { error } = await sb.from('products').upsert([prod], { onConflict: 'id' });
      if (error) throw error;
      if (op.stocks && op.stocks.length) {
        const rows = op.stocks.map(s => ({
          product_id: prod.id, warehouse_id: s.warehouse_id,
          quantity: Number(s.quantity) || 0, updated_at: new Date().toISOString()
        }));
        const { error: stErr } = await sb.from('product_stocks').upsert(rows, { onConflict: 'product_id,warehouse_id' });
        if (stErr) throw stErr;
      }
      break;
    }
    case 'product_delete': {
      const { error } = await sb.from('products').update({ deleted_at: new Date().toISOString() }).eq('id', op.payload.id);
      if (error) throw error;
      break;
    }
    case 'product_archive': {
      const { error } = await sb.from('products').update({ is_archived: !!op.payload.is_archived }).eq('id', op.payload.id);
      if (error) throw error;
      break;
    }
    case 'transaction_create': {
      const { error } = await sb.from('transactions').insert([op.payload]);
      if (error) throw error;
      if (op.stockOp) {
        const { error: stErr } = await sb.rpc('increment_stock', {
          p_product_id: op.stockOp.product_id, p_warehouse_id: op.stockOp.warehouse_id, p_delta: Number(op.stockOp.delta)
        });
        if (stErr) throw stErr;
      }
      break;
    }
    case 'transfer_create': {
      const { error } = await sb.from('transfers').insert([op.payload]);
      if (error) throw error;
      if (op.stockOp) {
        const { product_id, from_warehouse_id, to_warehouse_id, qty } = op.stockOp;
        const { error: e1 } = await sb.rpc('increment_stock', { p_product_id: product_id, p_warehouse_id: from_warehouse_id, p_delta: -Number(qty) });
        if (e1) throw e1;
        const { error: e2 } = await sb.rpc('increment_stock', { p_product_id: product_id, p_warehouse_id: to_warehouse_id, p_delta: Number(qty) });
        if (e2) throw e2;
      }
      break;
    }
    case 'warehouse_upsert': {
      const { _existing, ...wh } = op.payload;
      const { error } = await sb.from('warehouses').upsert([wh], { onConflict: 'id' });
      if (error) throw error;
      break;
    }
    case 'warehouse_delete': {
      const { error } = await sb.from('warehouses').update({ deleted_at: new Date().toISOString() }).eq('id', op.payload.id);
      if (error) throw error;
      break;
    }
    case 'customer_upsert': {
      const { _existing, ...cust } = op.payload;
      const { error } = await sb.from('customers').upsert([cust], { onConflict: 'id' });
      if (error) throw error;
      break;
    }
    case 'supplier_upsert': {
      const { _existing, products, ...sup } = op.payload;
      const { error } = await sb.from('suppliers').upsert([sup], { onConflict: 'id' });
      if (error) throw error;
      if (products) {
        await sb.from('supplier_products').delete().eq('supplier_id', sup.id);
        if (products.length) {
          const rows = products.map(p => ({
            id: p.id, supplier_id: sup.id,
            name: p.name, code: p.code || '',
            category: p.category || '', color: p.color || '', size: p.size || '',
            unit: p.unit || 'عدد',
            buy_price: Number(p.buy_price) || 0,
            carton_qty: Number(p.carton_qty) || 0,
            carton_price: Number(p.carton_price) || 0,
            note: p.note || ''
          }));
          const { error: pErr } = await sb.from('supplier_products').insert(rows);
          if (pErr) throw pErr;
        }
      }
      break;
    }
    case 'supplier_delete': {
      const { error } = await sb.from('suppliers').update({ deleted_at: new Date().toISOString() }).eq('id', op.payload.id);
      if (error) throw error;
      break;
    }
    case 'customer_delete': {
      const { error } = await sb.from('customers').update({ deleted_at: new Date().toISOString() }).eq('id', op.payload.id);
      if (error) throw error;
      break;
    }
    case 'opening_balance_create': {
      const { _customerName, ...bal } = op.payload;
      const { error } = await sb.from('customer_opening_balances').insert([bal]);
      if (error) throw error;
      break;
    }
    case 'opening_balance_delete': {
      const { error } = await sb.from('customer_opening_balances').delete().eq('id', op.payload.id);
      if (error) throw error;
      break;
    }
    case 'invoice_upsert': {
      const { invoice, items } = op.payload;
      const cleanInv = { ...invoice };
      delete cleanInv._existing;
      const { error } = await sb.from('invoices').upsert([cleanInv], { onConflict: 'id' });
      if (error) throw error;

      await sb.from('invoice_items').delete().eq('invoice_id', cleanInv.id);
      if (items && items.length) {
        const rows = items.map(it => ({
          id: it.id, invoice_id: cleanInv.id,
          product_id: it.product_id, product_name: it.product_name,
          unit: it.unit, qty: it.qty,
          carton_qty: it.carton_qty, carton_price: it.carton_price,
          piece_qty: it.piece_qty, piece_price: it.piece_price,
          price: it.price, total: it.total,
          discount_percent: it.discount_percent, discount_amount: it.discount_amount,
          total_before_discount: it.total_before_discount, final_total: it.final_total
        }));
        const { error: iErr } = await sb.from('invoice_items').insert(rows);
        if (iErr) throw iErr;
      }

      if (op.stockOps) {
        for (const so of op.stockOps) {
          const { error: stErr } = await sb.rpc('increment_stock', {
            p_product_id: so.product_id, p_warehouse_id: so.warehouse_id, p_delta: Number(so.delta)
          });
          if (stErr) throw stErr;
        }
      }
      break;
    }
    case 'invoice_delete': {
      if (op.stockOps) {
        for (const so of op.stockOps) {
          const { error: stErr } = await sb.rpc('increment_stock', {
            p_product_id: so.product_id, p_warehouse_id: so.warehouse_id, p_delta: Number(so.delta)
          });
          if (stErr) throw stErr;
        }
      }
      await sb.from('invoice_items').delete().eq('invoice_id', op.payload.id);
      const { error } = await sb.from('invoices').delete().eq('id', op.payload.id);
      if (error) throw error;
      break;
    }
    case 'payment_create': {
      const { _customerName, ...pay } = op.payload;
      const { error } = await sb.from('payments').insert([pay]);
      if (error) throw error;
      break;
    }
    case 'payment_delete': {
      const { error } = await sb.from('payments').delete().eq('id', op.payload.id);
      if (error) throw error;
      break;
    }
case 'reminder_upsert': {
  const { _existing, ...rem } = op.payload;
  const { error } = await sb.from('reminders').upsert([rem], { onConflict: 'id' });
  if (error) throw error;
  break;
}
case 'reminder_delete': {
  const { error } = await sb.from('reminders').update({ deleted_at: new Date().toISOString() }).eq('id', op.payload.id);
  if (error) throw error;
  break;
}
case 'reminder_done': {
  const { error } = await sb.from('reminders').update({
    status: 'done',
    done_at: new Date().toISOString()
  }).eq('id', op.payload.id);
  if (error) throw error;
  break;
}
    case 'note_upsert': {
      const { _existing, ...note } = op.payload;
      const { error } = await sb.from('notes').upsert([note], { onConflict: 'id' });
      if (error) throw error;
      break;
    }
    case 'note_delete': {
      const { error } = await sb.from('notes').update({ deleted_at: new Date().toISOString() }).eq('id', op.payload.id);
      if (error) throw error;
      break;
    }
case 'quotation_upsert': {
  const { quotation, items } = op.payload;
  const cleanQ = { ...quotation };
  delete cleanQ._existing;
  const { error } = await sb.from('quotations').upsert([cleanQ], { onConflict: 'id' });
  if (error) throw error;
  await sb.from('quotation_items').delete().eq('quotation_id', cleanQ.id);
  if (items && items.length) {
    const rows = items.map(it => ({
      id: it.id, quotation_id: cleanQ.id,
      product_id: it.product_id, product_name: it.product_name,
      unit: it.unit, qty: it.qty,
      piece_price: it.piece_price,
      discount_amount: it.discount_amount,
      total_before_discount: it.total_before_discount,
      final_total: it.final_total
    }));
    const { error: iErr } = await sb.from('quotation_items').insert(rows);
    if (iErr) throw iErr;
  }
  break;
}
case 'quotation_delete': {
  await sb.from('quotation_items').delete().eq('quotation_id', op.payload.id);
  const { error } = await sb.from('quotations').update({ deleted_at: new Date().toISOString() }).eq('id', op.payload.id);
  if (error) throw error;
  break;
}
  }
}

// ============================================================
// pushOp
// ============================================================
async function pushOp(op) {
  applyPendingOpLocal(op);
  renderProducts(); renderDashboard(); renderCustomers(); renderInvoices();
  if ($('#page-inout')?.classList.contains('active')) renderInOutPage();
  await saveToCache();

  if (!state.online) {
    await queueOp(op);
    await updatePendingUI();
    return { queued: true };
  }
  try {
    await sendOpToServer(op);
    await updatePendingUI();
    return { ok: true };
  } catch (err) {
    if (isNetworkError(err)) {
      state.online = false;
      updateNetBadge(); updateOfflineBanner();
      await queueOp(op);
      await updatePendingUI();
      return { queued: true, reason: 'network' };
    }
    console.warn('sendOpToServer error:', err);
    return { error: err };
  }
}

// ============================================================
// flushPending (فیکس‌شده — دیگر عملیات را روی خطا delete نمی‌کند)
// ============================================================
const MAX_RETRY = 5;

async function flushPending() {
  if (flushing) return;
  if (!state.online) return;
  let pending;
  try { pending = await getAllPending(); } catch (e) { return; }
  if (!pending.length) { await updatePendingUI(); return; }

  flushing = true;
  const syncEl = $('#syncStatus');
  if (syncEl) { syncEl.className = 'sync-status syncing'; syncEl.innerHTML = '<i class="ph ph-arrows-clockwise"></i>'; }

  let successCount = 0, failCount = 0, quarantinedCount = 0, skippedCount = 0;

  for (const op of pending) {
    // قرنطینه: عملیاتی که چند بار پشت‌سرهم fail شده، دیگه تلاش نمی‌کنیم
    if ((op._failCount || 0) >= MAX_RETRY) {
      quarantinedCount++;
      continue;
    }

    if (op._nextRetry && op._nextRetry > Date.now()) {
      skippedCount++;
      continue;
    }
    try {
      await sendOpToServer(op);
      await deletePending(op.id);
      successCount++;
    } catch (err) {
      console.warn('flush op failed:', op.type, err);
      if (isNetworkError(err)) {
        state.online = false; updateNetBadge(); updateOfflineBanner(); break;
      }
      // ⚠️ نکته: این‌جا قبلاً deletePending بود که باعث سوختن داده می‌شد.
      // حالا فقط failCount رو زیاد می‌کنیم و op تو صف می‌مونه.
      const newFailCount = (op._failCount || 0) + 1;
      try {
        const backoffMs = Math.pow(2, newFailCount - 1) * 1000;
      const nextRetry = Date.now() + backoffMs;
      await updatePendingOp(op.id, {
          _failCount: newFailCount,
          _lastError: String(err.message || err).slice(0, 200),
          _lastAttempt: Date.now(),
          _nextRetry: nextRetry
        });
      } catch (e) {}
      failCount++;
    }
  }
  flushing = false;
  updateNetBadge();
  await updatePendingUI();

  if (successCount > 0) {
    await loadAll();
    toast(`<i class="ph ph-check-circle"></i> ${faNum(successCount)} عملیات سینک شد`, 'success');
  }
  if (failCount > 0) {
    toast(`<i class="ph ph-warning"></i> ${faNum(failCount)} عملیات خطا داد — تو صف می‌مونه`, 'error');
  }
  if (quarantinedCount > 0) {
    toast(`<i class="ph ph-prohibit"></i> ${faNum(quarantinedCount)} عملیات مشکل‌دار کنار گذاشته شد`, 'error');
  }
}

// ═══════════════════════════════════════════════════════════
// چک دوره‌ای آنلاین شدن (fix-76-safe)
// ═══════════════════════════════════════════════════════════
window.__onlineCheckScheduled = false;

function scheduleOnlineCheck() {
  if (window.__onlineCheckScheduled) return;
  window.__onlineCheckScheduled = true;

  setInterval(async () => {
    // فقط اگه آفلاین هستیم چک کن
    if (state.online) return;

    const reallyOnline = await checkRealConnection();
    if (!reallyOnline) return;

    // 🎉 آنلاین شدیم!
    state.online = true;
    updateNetBadge();
    updateOfflineBanner();
    toast('<i class="ph ph-wifi-high"></i> اتصال برقرار شد', 'success');

    // سینک خودکار
    try {
      await flushPending();
      await loadAll();
      renderAll();
      renderDashboard();
      renderProducts();
      renderCustomers();
      renderInvoices();
      if (document.getElementById('page-inout')?.classList.contains('active')) {
        renderInOutPage();
      }
    } catch(e) {
      console.warn('online check sync error:', e);
    }
  }, 10000); // هر ۱۰ ثانیه
}

function schedulePeriodicFlush() {
  if (flushTimer) clearInterval(flushTimer);
  flushTimer = setInterval(() => {
    if (state.online && !flushing) {
      getPendingCount().then(c => { if (c > 0) flushPending(); }).catch(() => {});
    }
  }, 15000);
}

// ============================================================
// ناوبری
// ============================================================
const pageTitles = {
  dashboard: 'داشبورد', products: 'کالاها', inout: 'انبار',
  invoices: 'فاکتورها', customers: 'مشتریان'
};
function nav(page) {
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  const titleEl = $('#pageTitle');
  if (titleEl) titleEl.textContent = pageTitles[page] || '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (page === 'dashboard') renderDashboard();
  if (page === 'products')  renderProducts();
  if (page === 'inout')     renderInOutPage();
    if (page === 'customers') renderCustomersPage();
  if (page === 'invoices')  renderInvoices();
}

// ============================================================
// مودال
// ============================================================
function openModal(title, html) {
  const titleEl = $('#modalTitle');
  const bodyEl = $('#modalBody');
  const modalEl = $('#modal');
  if (!titleEl || !bodyEl || !modalEl) return;
  titleEl.textContent = title;
  bodyEl.innerHTML = html;
  modalEl.classList.add('open');

  // اتصال مطمئن به دکمه close (override)
  const closeBtn = document.getElementById('modalClose');
  if (closeBtn) {
    closeBtn.onclick = null;
    closeBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeModal();
    };
  }
}

function closeModal() {
  const modal = $('#modal');
  if (modal) modal.classList.remove('open');
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#modalClose') || e.target.id === 'modal') closeModal();
});

document.addEventListener('click', (e) => {
  const startInvBtn = e.target.closest('[data-start-invoice]');
  if (startInvBtn) {
    const cid = startInvBtn.dataset.startInvoice;
    closeModal();
    setTimeout(() => startNewInvoice(cid), 200);
    return;
  }
    const mapViewBtn = e.target.closest('[data-map-view]');
  if (mapViewBtn) {
    const cid = mapViewBtn.dataset.mapView;
    const cust = state.customers.find(x => x.id === cid);
    if (cust && cust.latitude && cust.longitude) {
      openMapViewer(cust.latitude, cust.longitude, cust.name);
    } else {
      toast('موقعیت این مشتری ثبت نشده');
    }
    return;
  }
const editCustBtn = e.target.closest('[data-edit-customer]');
  if (editCustBtn) {
    editCustomer(editCustBtn.dataset.editCustomer);
    return;
  }
});

// ============================================================
// نمایش
// ============================================================
function showLogin() {
  hideSplash(() => {
    const login = $('#loginScreen'); const app = $('#appShell');
    if (login) login.hidden = false;
    if (app) app.hidden = true;
    updateNetBadge(); updateOfflineBanner();
    setTimeout(() => $('#loginEmail')?.focus(), 300);
  });
}
function showApp() {
  hideSplash(() => {
    const login = $('#loginScreen'); const app = $('#appShell');
    if (login) login.hidden = true;
    if (app) app.hidden = false;
    const name = state.profile?.full_name || state.user?.email || 'کاربر';
    const role = state.profile?.role || 'user';
    const wName = $('#welcomeName'), wRole = $('#welcomeRole');
    if (wName) wName.textContent = name;
    if (wRole) wRole.innerHTML = role === 'admin' ? '<i class="ph ph-crown"></i> مدیر' : (role === 'viewer' ? '<i class="ph ph-eye"></i> مهمان' : '<i class="ph ph-user"></i> کاربر');
    document.body.classList.toggle('viewer-mode', role === 'viewer');
    updateNetBadge(); updateOfflineBanner(); updatePendingUI();
    nav('dashboard');
  });
}

// ============================================================
// پیکر کالا
// ============================================================
let prodPickerState = null;
function openProductPicker(targetInputId, onSelect) {
  prodPickerState = { targetInputId, onSelect };
  const modal = document.createElement('div');
  modal.className = 'prod-picker-modal';
  modal.id = 'prodPickerModal';
  modal.innerHTML = `
    <div class="prod-picker-box">
      <div class="prod-picker-header">
        <h3>انتخاب کالا</h3>
        <button type="button" id="ppClose"><i class="ph ph-x"></i></button>
      </div>
      <input type="search" class="prod-picker-search" id="ppSearch" placeholder="جستجوی کالا..." autocomplete="off">
      <div class="prod-picker-list" id="ppList"></div>
    </div>`;
  document.body.appendChild(modal);
  setTimeout(() => modal.classList.add('open'), 10);
  const searchInput = modal.querySelector('#ppSearch');
  searchInput.focus();
  const renderList = (q = '') => {
    const list = modal.querySelector('#ppList');
    const q2 = q.trim().toLowerCase();
    let prods = state.products.filter(p => !p.is_archived);
    if (q2) {
      prods = prods.filter(p =>
        (p.name || '').toLowerCase().includes(q2) ||
        (p.code || '').toLowerCase().includes(q2) ||
        (p.category || '').toLowerCase().includes(q2) ||
        (p.color || '').toLowerCase().includes(q2));
    }
    if (!prods.length) {
      list.innerHTML = '<div class="empty-state" style="padding:30px;font-size:13px">چیزی پیدا نشد</div>';
      return;
    }
    list.innerHTML = prods.map(p => {
      const total = totalStockOf(p.id);
      return `<div class="prod-picker-item" data-id="${p.id}">
          <div class="prod-picker-item-body">
            <div class="prod-picker-item-title">${esc(p.name)}${p.color ? ' (' + esc(p.color) + ')' : ''}</div>
            <div class="prod-picker-item-sub">${p.category ? esc(p.category) : '—'}${p.code ? ' • ' + esc(p.code) : ''}</div>
          </div>
          <div class="prod-picker-item-stock">
            <b>${smartQtyNum(total, p.unit)}</b><br>
            <span style="font-size:10.5px;color:var(--muted)">${esc(p.unit || '')}</span>
          </div>
        </div>`;
    }).join('');
    list.querySelectorAll('.prod-picker-item').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.id;
        const prod = state.products.find(x => x.id === id);
        if (prod && prodPickerState.onSelect) prodPickerState.onSelect(prod);
        closeProductPicker();
      });
    });
  };
  searchInput.addEventListener('input', (e) => renderList(e.target.value));
  modal.querySelector('#ppClose').addEventListener('click', closeProductPicker);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeProductPicker(); });
  renderList('');
}
function closeProductPicker() {
  const modal = document.getElementById('prodPickerModal');
  if (modal) { modal.classList.remove('open'); setTimeout(() => modal.remove(), 200); }
  prodPickerState = null;
}

// ============================================================
// پیکر مشتری
// ============================================================
let custPickerState = null;
function openCustomerPicker(onSelect) {
  custPickerState = { onSelect };
  const modal = document.createElement('div');
  modal.className = 'cust-picker-modal';
  modal.id = 'custPickerModal';
  modal.innerHTML = `
    <div class="cust-picker-box">
      <div class="prod-picker-header">
        <h3>انتخاب مشتری</h3>
        <button type="button" id="cpClose"><i class="ph ph-x"></i></button>
      </div>
      <input type="search" class="prod-picker-search" id="cpSearch" placeholder="جستجوی مشتری..." autocomplete="off">
      <div class="cust-picker-list" id="cpList"></div>
    </div>`;
  document.body.appendChild(modal);
  setTimeout(() => modal.classList.add('open'), 10);
  const searchInput = modal.querySelector('#cpSearch');
  searchInput.focus();
  const renderList = (q = '') => {
    const list = modal.querySelector('#cpList');
    const q2 = q.trim().toLowerCase();
    let custs = state.customers.filter(c => c.is_active !== false);
    if (q2) {
      custs = custs.filter(c =>
        (c.name || '').toLowerCase().includes(q2) ||
        (c.phone || '').includes(q2));
    }
    if (!custs.length) {
      list.innerHTML = '<div class="empty-state" style="padding:30px;font-size:13px">چیزی پیدا نشد</div>';
      return;
    }
        list.innerHTML = custs.map(c => {
      const bal = customerBalance(c.id);
      return `<div class="cust-picker-item" data-id="${c.id}">
          <div class="cust-picker-item-body">
            <div class="cust-picker-item-title">${esc(c.name)}</div>
            <div class="cust-picker-item-sub">
              ${c.customer_category ? `<i class="ph ph-tag"></i> ${esc(c.customer_category)} • ` : ''}
              ${c.phone ? esc(c.phone) : '—'}
            </div>
          </div>
          ${bal.balance > 0 ? `<div style="text-align:left;flex-shrink:0;font-size:11.5px;color:var(--danger);font-weight:700">${faNum(bal.balance)}<br><span style="font-size:10px;color:var(--muted)">بدهکار</span></div>` : ''}
        </div>`;
    }).join('');
    list.querySelectorAll('.cust-picker-item').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.id;
        const cust = state.customers.find(x => x.id === id);
        if (cust && custPickerState.onSelect) custPickerState.onSelect(cust);
        closeCustomerPicker();
      });
    });
  };
  searchInput.addEventListener('input', (e) => renderList(e.target.value));
  modal.querySelector('#cpClose').addEventListener('click', closeCustomerPicker);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeCustomerPicker(); });
  renderList('');
}
function closeCustomerPicker() {
  const modal = document.getElementById('custPickerModal');
  if (modal) { modal.classList.remove('open'); setTimeout(() => modal.remove(), 200); }
  custPickerState = null;
}

// ============================================================
// پروفایل کاربر
// ============================================================
async function doForceSync() {
  if (!state.online) {
    toast('<i class="ph ph-wifi-slash"></i> برای همگام‌سازی به اینترنت نیاز داری', 'error');
    return;
  }

  const btn = $('#forceSyncBtn');
  if (!btn) return;
  const originalHTML = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="ph ph-hourglass"></i> در حال همگام‌سازی...';

  try {
    await flushPending();
    await loadAll();
    await saveToCache();
    renderAll();
    renderDashboard();
    renderProducts();
    renderCustomers();
    renderInvoices();
    if ($('#page-inout')?.classList.contains('active')) renderInOutPage();

    toast('<i class="ph ph-check-circle"></i> همگام‌سازی کامل شد', 'success');
    btn.innerHTML = '<i class="ph ph-check-circle"></i> انجام شد';
    setTimeout(() => {
      btn.innerHTML = originalHTML;
      btn.disabled = false;
    }, 1500);
  } catch (err) {
    console.error('doForceSync error:', err);
    toast('<i class="ph ph-warning"></i> خطا در همگام‌سازی: ' + (err.message || ''), 'error');
    btn.innerHTML = originalHTML;
    btn.disabled = false;
  }
}
function openProfile() {
  const name = state.profile?.full_name || 'کاربر';
  const role = state.profile?.role || 'user';
  const email = state.user?.email || '—';
  const createdAt = state.user?.created_at ? toFa(state.user.created_at.slice(0, 10)) : '—';
  const initial = (name || '؟').trim().charAt(0);
  const isOwner = role === 'owner';
  const roleLabel = role === 'owner' ? 'مالک' : role === 'admin' ? 'مدیر' : role === 'accountant' ? 'حسابدار' : role === 'warehouseman' ? 'انباردار' : role === 'salesperson' ? 'ویزیتور' : role === 'viewer' ? 'مهمان' : 'کاربر';
  const roleIcon = role === 'owner' ? 'ph-crown-simple' : role === 'admin' ? 'ph-crown' : role === 'viewer' ? 'ph-eye' : 'ph-user';
  const html = `
    <div class="profile-header">
      <div class="profile-avatar">${esc(initial)}</div>
      <div class="profile-name">${esc(name)}</div>
      <div class="profile-role-badge ${role === 'owner' || role === 'admin' ? 'admin' : ''}">
        <i class="ph ${roleIcon}"></i>
        ${roleLabel}
      </div>
    </div>
    <div class="profile-info-row">
      <span class="profile-info-label"><i class="ph ph-envelope"></i> ایمیل</span>
      <span class="profile-info-value" style="direction:ltr">${esc(email)}</span>
    </div>
    <div class="profile-info-row">
      <span class="profile-info-label"><i class="ph ph-calendar"></i> تاریخ عضویت</span>
      <span class="profile-info-value">${esc(createdAt)}</span>
    </div>
    <div class="form-group" style="margin-top:20px">
      <label>نام نمایشی</label>
      <input id="profNameInput" class="form-input" type="text" value="${esc(name)}" placeholder="نام و نام خانوادگی">
    </div>
    <button id="saveProfileBtn" class="btn-save"><i class="ph ph-floppy-disk"></i> ذخیره نام</button>
    <div class="profile-actions">
  ${isOwner ? `<button id="userManagerBtn" class="btn-wh-manager" style="background:linear-gradient(135deg,#d97706,#b45309)"><i class="ph ph-users-three"></i> مدیریت کاربران</button>` : ''}
  <button id="forceSyncBtn" class="btn-wh-manager" style="background:linear-gradient(135deg,#059669,#047857)"><i class="ph ph-cloud-arrow-down"></i> همگام‌سازی دستی</button>
  <!-- مدیریت انبارها به فضای کاری منتقل شد -->
  <button id="logoutBtn" class="btn-logout"><i class="ph ph-sign-out"></i> خروج از حساب</button>
</div>`;
  openModal('پروفایل من', html);
  $('#saveProfileBtn').addEventListener('click', saveProfile);
if (isOwner) $('#userManagerBtn')?.addEventListener('click', openUserManager);
$('#forceSyncBtn').addEventListener('click', doForceSync);
// (دکمه مدیریت انبار به فضای کاری منتقل شد)
$('#logoutBtn').addEventListener('click', doLogout);
}
async function saveProfile() {
  const newName = $('#profNameInput').value.trim();
  if (!newName) { toast('نام را وارد کن'); return; }
  if (newName === state.profile?.full_name) { toast('تغییری نکرده'); return; }
  const btn = $('#saveProfileBtn');
  btn.disabled = true; btn.innerHTML = '<i class="ph ph-hourglass"></i> ذخیره...';
  if (!state.online) {
    toast('<i class="ph ph-warning"></i> برای ویرایش پروفایل به اینترنت نیاز داری', 'error');
    btn.disabled = false; btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ذخیره نام'; return;
  }
  try {
    const { error } = await sb.from('profiles').update({ full_name: newName }).eq('id', state.user.id);
    if (error) throw error;
    state.profile.full_name = newName;
    if (state.user?.id) localStorage.setItem('anbar_profile_' + state.user.id, JSON.stringify(state.profile));
    const wName = $('#welcomeName'), uInit = $('#userInitial');
    if (wName) wName.textContent = newName;
    await loadProfilesMap(); await saveToCache(); renderAll();
    toast('<i class="ph ph-check-circle"></i> نام ذخیره شد', 'success');
    closeModal();
  } catch (err) {
    toast('<i class="ph ph-warning"></i> خطا: ' + (err.message || 'ذخیره نشد'), 'error');
    btn.disabled = false; btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ذخیره نام';
  }
}

async function doLogout() {
  const name = state.profile?.full_name || 'کاربر';
  if (!confirm(`از حساب «${name}» خارج می‌شوی؟`)) return;
  try { await sb.auth.signOut(); } catch (e) {}
  const bioEnabled = !!localStorage.getItem('anbar_bio_cred_id');
  if (state.user?.id && !bioEnabled) {
    localStorage.removeItem('anbar_profile_' + state.user.id);
  }
  state.user = null; state.profile = null;
  state.products = []; state.warehouses = []; state.stockMap = {};
  state.profilesMap = {}; state.transactions = []; state.transfers = [];
  state.customers = []; state.suppliers = []; state.supplierProducts = {}; state.openingBalances = {};
  state.invoices = []; state.invoiceItems = []; state.reminders = []; state.notes = [];
  state.searchQuery = ''; state.historySearch = '';
  state.customerSearch = '';
  state.invoiceSearch = ''; state.invoiceFilter = 'all';
  state.loaded = false; state.cacheLoaded = false; state.lastSyncAt = null;
  splashHidden = true; closeModal(); showLogin();
  toast('<i class="ph ph-sign-out"></i> خارج شدی');
}
// ============================================================
// مدیریت کاربران (فقط owner)
// ============================================================
async function openUserManager() {
  if (state.profile?.role !== 'owner') {
    toast('فقط مالک می‌تونه کاربران رو مدیریت کنه', 'error');
    return;
  }

  const html = `
    <div style="margin-bottom:14px">
      <button id="addUserBtn" class="btn-save" style="margin:0">
        <i class="ph ph-user-plus"></i> افزودن کاربر جدید
      </button>
    </div>
    <div id="usersList" class="list">
      <div class="empty-state"><i class="ph ph-hourglass"></i>در حال بارگذاری...</div>
    </div>`;
  openModal('مدیریت کاربران', html);
  $('#addUserBtn').addEventListener('click', () => openUserForm(null));

  await loadAllUsersList();
}

async function loadAllUsersList() {
  const box = $('#usersList');
  if (!box) return;

  if (!state.online) {
    box.innerHTML = '<div class="empty-state"><i class="ph ph-wifi-slash"></i>برای مشاهده‌ی کاربران به اینترنت نیاز داری</div>';
    return;
  }

  try {
    const { data, error } = await sb
      .from('profiles')
      .select('id, full_name, role, is_active, access_expires_at, created_at, last_login_at')
      .order('created_at', { ascending: false });

    if (error) throw error;

    if (!data || !data.length) {
      box.innerHTML = '<div class="empty-state"><i class="ph ph-users"></i>هنوز کاربری نیست</div>';
      return;
    }

    box.innerHTML = data.map(u => {
      const isMe = u.id === state.user?.id;
      const roleLabel = u.role === 'owner' ? 'مالک' : u.role === 'admin' ? 'مدیر' : u.role === 'accountant' ? 'حسابدار' : u.role === 'warehouseman' ? 'انباردار' : u.role === 'salesperson' ? 'ویزیتور' : u.role === 'viewer' ? 'مهمان' : 'کاربر';
      const roleIcon = u.role === 'owner' ? 'ph-crown-simple' : u.role === 'admin' ? 'ph-crown' : u.role === 'viewer' ? 'ph-eye' : 'ph-user';

      let expiryBadge = '';
      if (u.access_expires_at) {
        const expTime = new Date(u.access_expires_at).getTime();
        const daysLeft = Math.ceil((expTime - Date.now()) / 86400000);
        if (daysLeft <= 0) {
          expiryBadge = '<span class="stock-badge bad" style="font-size:10px">منقضی</span>';
        } else if (daysLeft <= 3) {
          expiryBadge = `<span class="stock-badge warn" style="font-size:10px">${faNum(daysLeft)} روز مانده</span>`;
        } else {
          expiryBadge = `<span class="stock-badge" style="font-size:10px">تا ${toFa(u.access_expires_at.slice(0,10))}</span>`;
        }
      }

      const activeBadge = u.is_active === false
        ? '<span class="stock-badge bad" style="font-size:10px">غیرفعال</span>'
        : '';

      const meBadge = isMe
        ? '<span class="stock-badge ok" style="font-size:10px">شما</span>'
        : '';

      const initial = (u.full_name || '؟').trim().charAt(0);

      return `<div class="item" data-uid="${u.id}">
        <div class="customer-avatar-sm">${esc(initial)}</div>
        <div style="flex:1;min-width:0;margin-inline-start:10px">
          <div class="item-title">
            ${esc(u.full_name || '—')} ${meBadge} ${activeBadge} ${expiryBadge}
          </div>
          <div class="item-sub">
            <i class="ph ${roleIcon}"></i> ${roleLabel}
          </div>
        </div>
        <div class="item-actions-row">
          <button class="btn-icon cardex" data-uedit="${u.id}" title="ویرایش">
            <i class="ph ph-pencil"></i>
          </button>
          ${!isMe ? `<button class="btn-icon danger" data-udel="${u.id}" title="حذف"><i class="ph ph-trash"></i></button>` : ''}
        </div>
      </div>`;
    }).join('');

    box.onclick = (e) => {
      const editBtn = e.target.closest('[data-uedit]');
      const delBtn = e.target.closest('[data-udel]');
      if (editBtn) {
        const u = data.find(x => x.id === editBtn.dataset.uedit);
        if (u) openUserEditForm(u);
        return;
      }
      if (delBtn) {
        deleteUserProfile(delBtn.dataset.udel);
        return;
      }
    };

  } catch (err) {
    console.error('loadAllUsersList:', err);
    box.innerHTML = '<div class="empty-state"><i class="ph ph-warning"></i>خطا در بارگذاری کاربران</div>';
  }
}

async function openUserEditForm(u) {
  const roleLabel = u.role === 'owner' ? 'مالک' : u.role === 'admin' ? 'مدیر' : u.role === 'accountant' ? 'حسابدار' : u.role === 'warehouseman' ? 'انباردار' : u.role === 'salesperson' ? 'ویزیتور' : u.role === 'viewer' ? 'مهمان' : 'کاربر';

  const isMe = u.id === state.user?.id;
  const expiryDate = u.access_expires_at ? u.access_expires_at.slice(0, 10) : '';

  const html = `
    <div class="profile-header" style="padding-bottom:14px">
      <div class="profile-avatar" style="width:60px;height:60px;font-size:24px;border-radius:18px">${esc((u.full_name || '؟').charAt(0))}</div>
      <div class="profile-name" style="font-size:17px">${esc(u.full_name || '—')}</div>
      <div class="profile-role-badge">${roleLabel}</div>
    </div>

    <div class="form-group">
      <label>نام نمایشی</label>
      <input id="ueName" class="form-input" type="text" value="${esc(u.full_name || '')}">
    </div>

    <div class="form-group">
      <label>نقش</label>
      <select id="ueRole" class="form-input" ${isMe ? 'disabled' : ''}>
        <option value="owner" ${u.role === 'owner' ? 'selected' : ''}>👑 مالک — دسترسی کامل</option>
        <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>👤 مدیر — دسترسی کامل به‌جز مدیریت کاربران</option>
        <option value="accountant" ${u.role === 'accountant' ? 'selected' : ''}>🧮 حسابدار — مالی</option>
        <option value="warehouseman" ${u.role === 'warehouseman' ? 'selected' : ''}>📦 انباردار — انبار</option>
        <option value="salesperson" ${u.role === 'salesperson' ? 'selected' : ''}>🛒 ویزیتور — فروش</option>
        <option value="viewer" ${u.role === 'viewer' ? 'selected' : ''}>👁️ مهمان — فقط مشاهده</option>
      </select>
      ${isMe ? '<div class="field-hint" style="color:var(--warn)">نقش خودت رو نمی‌تونی تغییر بدی</div>' : ''}
    </div>

    <div class="form-group">
      <label>تاریخ انقضای دسترسی</label>
      <input id="ueExpiry" class="form-input" type="text" value="${expiryDate}" placeholder="YYYY-MM-DD (خالی = بدون انقضا)" data-jalali-picker readonly>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        <button type="button" class="filter-tab" data-exp="0">بدون انقضا</button>
        <button type="button" class="filter-tab" data-exp="1">۱ روز</button>
        <button type="button" class="filter-tab" data-exp="7">۱ هفته</button>
        <button type="button" class="filter-tab" data-exp="30">۱ ماه</button>
        <button type="button" class="filter-tab" data-exp="90">۳ ماه</button>
      </div>
    </div>

    <div class="form-group">
      <label>وضعیت</label>
      <select id="ueActive" class="form-input" ${isMe ? 'disabled' : ''}>
        <option value="true" ${u.is_active !== false ? 'selected' : ''}>✅ فعال</option>
        <option value="false" ${u.is_active === false ? 'selected' : ''}>⛔ غیرفعال</option>
      </select>
    </div>

    <button id="ueSave" class="btn-save"><i class="ph ph-floppy-disk"></i> ذخیره تغییرات</button>
    <button id="ueBack" class="btn-secondary"><i class="ph ph-arrow-right"></i> بازگشت</button>`;

  openModal('ویرایش کاربر', html);

  // دکمه‌های سریع انقضا
  $$('[data-exp]').forEach(b => {
    b.addEventListener('click', () => {
      const d = Number(b.dataset.exp);
      if (d === 0) {
        $('#ueExpiry').value = '';
      } else {
        const dt = new Date();
        dt.setDate(dt.getDate() + d);
        $('#ueExpiry').value = dt.toISOString().slice(0, 10);
      }
      $$('[data-exp]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
    });
  });

  $('#ueBack').addEventListener('click', () => openUserManager());

  $('#ueSave').addEventListener('click', async () => {
    const newName = $('#ueName').value.trim();
    const newRole = $('#ueRole').value;
    const expiryVal = $('#ueExpiry').value.trim();
    const newActive = $('#ueActive').value === 'true';

    if (!newName) { toast('نام را وارد کن'); return; }

    const btn = $('#ueSave');
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-hourglass"></i> ذخیره...';

    const updates = {
      full_name: newName,
      access_expires_at: expiryVal ? new Date(expiryVal + 'T23:59:59').toISOString() : null
    };

    // فقط اگه خودم نیستم، نقش و فعالی رو تغییر بده
    if (!isMe) {
      updates.role = newRole;
      updates.is_active = newActive;
    }

    try {
      const { error } = await sb.from('profiles').update(updates).eq('id', u.id);
      if (error) throw error;
      toast('<i class="ph ph-check-circle"></i> ذخیره شد', 'success');
      await loadAllUsersList();
      // اگه پروفایل خودم رو تغییر دادم، refresh کن
      if (isMe) {
        state.profile = { ...state.profile, ...updates };
        localStorage.setItem('anbar_profile_' + state.user.id, JSON.stringify(state.profile));
      }
    } catch (err) {
      console.error(err);
      toast('<i class="ph ph-warning"></i> خطا: ' + (err.message || 'ذخیره نشد'), 'error');
      btn.disabled = false;
      btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ذخیره تغییرات';
    }
  });
}

async function deleteUserProfile(uid) {
  if (uid === state.user?.id) { toast('نمی‌تونی خودت رو حذف کنی'); return; }
  const confirmed = confirm('⚠️ این کاربر از سیستم حذف بشه؟\n\n(حساب ورودش هنوز باقی می‌مونه ولی دیگه نمی‌تونه وارد بشه)');
  if (!confirmed) return;

  try {
    const { error } = await sb.from('profiles').delete().eq('id', uid);
    if (error) throw error;
    toast('<i class="ph ph-check-circle"></i> کاربر حذف شد', 'success');
    await loadAllUsersList();
  } catch (err) {
    console.error(err);
    toast('<i class="ph ph-warning"></i> خطا در حذف', 'error');
  }
}

async function openUserForm() {
  const html = `
    <div class="form-group">
      <label>ایمیل *</label>
      <input id="nuEmail" class="form-input" type="email" placeholder="user@example.com" style="direction:ltr">
    </div>
    <div class="form-group">
      <label>رمز عبور موقت *</label>
      <input id="nuPassword" class="form-input" type="text" placeholder="حداقل ۶ کاراکتر" style="direction:ltr">
      <div class="field-hint">کاربر می‌تونه بعداً از پروفایل خودش عوضش کنه</div>
    </div>
    <div class="form-group">
      <label>نام نمایشی *</label>
      <input id="nuName" class="form-input" type="text" placeholder="نام و نام خانوادگی">
    </div>
    <div class="form-group">
      <label>نقش</label>
      <select id="nuRole" class="form-input">
        <option value="admin">👤 مدیر — دسترسی کامل به‌جز مدیریت کاربران</option>
        <option value="accountant">🧮 حسابدار — مالی</option>
        <option value="warehouseman">📦 انباردار — انبار</option>
        <option value="salesperson" selected>🛒 ویزیتور — فروش</option>
        <option value="viewer">👁️ مهمان — فقط مشاهده</option>
      </select>
    </div>
    <div class="form-group">
      <label>تاریخ انقضای دسترسی</label>
      <input id="nuExpiry" class="form-input" type="text" placeholder="YYYY-MM-DD (خالی = بدون انقضا)" data-jalali-picker readonly>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        <button type="button" class="filter-tab active" data-exp="0">بدون انقضا</button>
        <button type="button" class="filter-tab" data-exp="7">۱ هفته</button>
        <button type="button" class="filter-tab" data-exp="30">۱ ماه</button>
        <button type="button" class="filter-tab" data-exp="90">۳ ماه</button>
      </div>
    </div>
    <button id="nuSave" class="btn-save"><i class="ph ph-user-plus"></i> ساخت کاربر</button>
    <button id="nuBack" class="btn-secondary"><i class="ph ph-arrow-right"></i> بازگشت</button>`;

  openModal('کاربر جدید', html);

  $$('[data-exp]').forEach(b => {
    b.addEventListener('click', () => {
      const d = Number(b.dataset.exp);
      if (d === 0) {
        $('#nuExpiry').value = '';
      } else {
        const dt = new Date();
        dt.setDate(dt.getDate() + d);
        $('#nuExpiry').value = dt.toISOString().slice(0, 10);
      }
      $$('[data-exp]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
    });
  });

  $('#nuBack').addEventListener('click', () => openUserManager());

  $('#nuSave').addEventListener('click', async () => {
    const email = $('#nuEmail').value.trim();
    const password = $('#nuPassword').value;
    const name = $('#nuName').value.trim();
    const role = $('#nuRole').value;
    const expiryVal = $('#nuExpiry').value.trim();

    if (!email || email.length < 3) { toast('نام کاربری را وارد کن (حداقل ۳ کاراکتر)'); return; }
    if (!password || password.length < 6) { toast('رمز باید حداقل ۶ کاراکتر باشه'); return; }
    if (!name) { toast('نام را وارد کن'); return; }

    const btn = $('#nuSave');
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-hourglass"></i> ساخت...';

    try {
      // ساخت کاربر با کلاینت موقت تا session ما خراب نشه
      const tempClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false }
      });

      const { data, error } = await tempClient.auth.signUp({ email, password });
      if (error) throw error;
      if (!data.user) throw new Error('کاربر ساخته نشد');

      const newUserId = data.user.id;

      // ساخت پروفایل
      const { error: profErr } = await sb.from('profiles').insert([{
        id: newUserId,
        full_name: name,
        role: role,
        is_active: true,
        access_expires_at: expiryVal ? new Date(expiryVal + 'T23:59:59').toISOString() : null
      }]);
      if (profErr) throw profErr;

      toast(`<i class="ph ph-check-circle"></i> کاربر «${name}» ساخته شد`, 'success');
      await loadAllUsersList();
    } catch (err) {
      console.error(err);
      let msg = err.message || 'ساخت کاربر ناموفق';
      if (msg.includes('already registered') || msg.includes('already been registered')) {
        msg = 'این ایمیل قبلاً ثبت شده';
      }
      toast('<i class="ph ph-warning"></i> ' + msg, 'error');
      btn.disabled = false;
      btn.innerHTML = '<i class="ph ph-user-plus"></i> ساخت کاربر';
    }
  });
}

// ============================================================
// مدیریت انبارها
// ============================================================
function openWarehouseManager() {
  const html = `
    <div style="margin-bottom:14px">
      <button id="addWhBtn" class="btn-save" style="margin:0"><i class="ph ph-plus"></i> افزودن انبار جدید</button>
    </div>
    <div class="list" id="whManagerList"></div>`;
  openModal('مدیریت انبارها', html);
  renderWarehouseManagerList();
  $('#addWhBtn').addEventListener('click', () => openWarehouseForm(null));
}
function renderWarehouseManagerList() {
  const box = $('#whManagerList');
  if (!box) return;
  if (!state.warehouses.length) {
    box.innerHTML = '<div class="empty-state"><i class="ph ph-warehouse"></i>هنوز انباری نداری</div>';
    return;
  }
  box.innerHTML = state.warehouses.map(w => {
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
    return `<div class="item item-clickable" data-wh-edit="${w.id}">
        <div class="item-row">
          <div class="wh-row-icon ${isInactive ? 'inactive' : ''}"><i class="ph ph-warehouse"></i></div>
          <div style="flex:1;min-width:0;margin-inline-start:10px">
            <div class="item-title">${esc(w.name)} ${pendingBadge} ${isInactive ? '<span class="wh-inactive-badge">غیرفعال</span>' : ''}</div>
            <div class="item-sub">${w.address ? esc(w.address) + ' • ' : ''}${faNum(productCount)} قلم • ${faNumD(totalQty)} واحد</div>
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
              <span class="wh-chip" style="background:rgba(5,150,105,.1);color:var(--success)"><i class="ph ph-coins"></i> ${faNum(totalValue)} ت</span>
              <span class="wh-chip"><i class="ph ph-clock"></i> ${lastActivity}</span>
            </div>
          </div>
          <div class="item-actions-row">
            <button class="btn-icon danger" data-wh-del="${w.id}" title="حذف"><i class="ph ph-trash"></i></button>
          </div>
        </div>
      </div>`;
  }).join('');
  box.onclick = (e) => {
    const delBtn = e.target.closest('[data-wh-del]');
    if (delBtn) { e.stopPropagation(); deleteWarehouse(delBtn.dataset.whDel); return; }
    const item = e.target.closest('[data-wh-edit]');
    if (item) {
      const w = state.warehouses.find(x => x.id === item.dataset.whEdit);
      if (w) openWarehouseForm(w);
    }
  };
}
function openWarehouseForm(warehouse) {
  const isEdit = !!warehouse;
  const w = warehouse || {};
  const html = `
    <div class="form-group"><label>نام انبار *</label>
      <input id="whName" class="form-input" type="text" value="${esc(w.name || '')}" placeholder="مثلاً انبار مرکزی"></div>
    <div class="form-group"><label>آدرس (اختیاری)</label>
      <input id="whAddress" class="form-input" type="text" value="${esc(w.address || '')}" placeholder="آدرس انبار"></div>
    <div class="form-group"><label>وضعیت</label>
      <select id="whActive" class="form-input">
        <option value="true" ${w.is_active !== false ? 'selected' : ''}>✅ فعال</option>
        <option value="false" ${w.is_active === false ? 'selected' : ''}>⛔ غیرفعال</option>
      </select></div>
    <button id="saveWhBtn" class="btn-save"><i class="ph ph-floppy-disk"></i> ${isEdit ? 'ذخیره تغییرات' : 'افزودن انبار'}</button>
    <button id="cancelWhBtn" class="btn-secondary"><i class="ph ph-arrow-right"></i> بازگشت</button>`;
  openModal(isEdit ? 'ویرایش انبار' : 'انبار جدید', html);
  $('#saveWhBtn').addEventListener('click', () => saveWarehouse(isEdit ? w.id : null));
  $('#cancelWhBtn').addEventListener('click', () => openWarehouseManager());
}
async function saveWarehouse(id) {
  const name = $('#whName').value.trim();
  if (!name) { toast('نام انبار را وارد کن'); return; }
  const isEdit = !!id;
  const existing = isEdit ? state.warehouses.find(x => x.id === id) : null;
  const payload = {
    id: id || newId(), name,
    address: $('#whAddress').value.trim(),
    is_active: $('#whActive').value === 'true',
    created_by: existing?.created_by || state.user?.id || null,
    _existing: isEdit
  };
  const res = await pushOp({ type: 'warehouse_upsert', payload });
  if (res.error) { toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || 'ذخیره نشد'), 'error'); return; }
  toast('<i class="ph ph-check-circle"></i> ' + (isEdit ? 'تغییرات ذخیره شد' : 'انبار اضافه شد'), 'success');
  openWarehouseManager();
}
async function deleteWarehouse(id) {
  const w = state.warehouses.find(x => x.id === id);
  if (!w) return;
  const productCount = state.products.filter(p => !p.is_archived && stockInWh(p.id, id) > 0).length;
  const msg = productCount > 0
    ? `«${w.name}» حذف شود؟\n\n⚠️ ${faNum(productCount)} کالا در این انبار موجودی دارن.`
    : `«${w.name}» حذف شود؟`;
  if (!confirm(msg)) return;
  const res = await pushOp({ type: 'warehouse_delete', payload: { id, name: w.name } });
  if (res.error) { toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || 'حذف نشد'), 'error'); return; }
  toast('<i class="ph ph-check-circle"></i> انبار حذف شد', 'success');
  openWarehouseManager();
}

// ═══════════════════════════════════════════════════════════
// مشتریان
// ═══════════════════════════════════════════════════════════
function initCustomerFilters() {
  $('#customerSearch')?.addEventListener('input', (e) => {
    state.customerSearch = e.target.value;
    renderCustomers();
  });
}
function renderCustomers() {
  const box = $('#customersList');
  if (!box) return;
  let filtered = [...state.customers];
  const q = (state.customerSearch || '').trim();
  if (q) {
    filtered = filtered.filter(c =>
      (c.name || '').includes(q) || (c.phone || '').includes(q) ||
      (c.city || '').includes(q) || (c.district || '').includes(q));
  }
  filtered.sort((a, b) => {
    const order = { vip: 0, risk: 1, followup: 2, active: 3, new: 4, inactive: 5 };
    return (order[customerSegment(a)] ?? 9) - (order[customerSegment(b)] ?? 9);
  });
  if (!filtered.length) {
    box.innerHTML = `<div class="empty-state">
      <i class="ph ${q || state.customerTypeFilter !== 'all' ? 'ph-magnifying-glass' : 'ph-users'}"></i>
      ${q || state.customerTypeFilter !== 'all' ? 'چیزی پیدا نشد' : 'هنوز مشتری‌ای ثبت نشده'}
    </div>`;
    return;
  }
  box.innerHTML = filtered.map(c => {
    const seg = customerSegment(c);
    const bal = customerBalance(c.id);
    const pendingBadge = c._pending ? '<span class="item-pending"><i class="ph ph-hourglass"></i></span>' : '';
    const initial = (c.name || '؟').trim().charAt(0);
    return `<div class="item item-clickable" data-cid="${c.id}">
        <div class="item-row">
          <div class="customer-avatar-sm">${esc(initial)}</div>
          <div style="flex:1;min-width:0;margin-inline-start:10px">
            <div class="item-title">
              ${esc(c.name)} ${pendingBadge}
              <span class="cust-badge ${customerSegmentClass(seg)}">${customerSegmentLabel(seg)}</span>
            </div>
            <div class="item-sub" style="margin-top:4px">
              ${c.customer_category ? `<span class="customer-type-chip"><i class="ph ph-tag"></i> ${esc(c.customer_category)}</span>` : ''}
              ${c.phone ? `${c.customer_category ? ' • ' : ''}<i class="ph ph-phone"></i> ${esc(c.phone)}` : ''}
            </div>
          </div>
          <div style="text-align:left;flex-shrink:0">
            ${bal.balance > 0 
              ? `<div class="customer-balance-value" style="font-size:14px">${faNum(bal.balance)}</div>
                 <div class="customer-balance-label">بدهکار</div>` 
              : `<div class="customer-balance-value good" style="font-size:14px">۰</div>
                 <div class="customer-balance-label">بدون بدهی</div>`}
          </div>
        </div>
      </div>`;
  }).join('');
  box.onclick = (e) => {
    const item = e.target.closest('[data-cid]');
    if (item) openCustomerProfile(item.dataset.cid);
  };
}
$('#addCustomerBtn')?.addEventListener('click', () => {
  if (state.partyTab === 'suppliers') {
    openSupplierForm(null);
  } else {
    openCustomerForm(null);
  }
});
// ============================================================
// تأمین‌کنندگان
// ============================================================
function initPartyTabs() {
  $$('#partyTabs .tab-btn').forEach(b => {
    b.addEventListener('click', () => {
      state.partyTab = b.dataset.party;
      $$('#partyTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.party === state.partyTab));
      renderCustomersPage();
    });
  });
  $('#supplierSearch')?.addEventListener('input', (e) => {
    state.supplierSearch = e.target.value;
    renderSuppliers();
  });
}

function renderCustomersPage() {
  const isSuppliers = state.partyTab === 'suppliers';

  // نمایش/مخفی کردن بخش‌ها
  const custFilters = $('#customerTypeFilters');
  const custSearch = $('#customerSearch');
  const custList = $('#customersList');
  const addCustBtn = $('#addCustomerBtn');
  const pageTitle = $('#page-customers .page-title');

  if (custFilters) custFilters.hidden = isSuppliers;
  if (custSearch) custSearch.hidden = isSuppliers;
  if (custList) custList.hidden = isSuppliers;

  // دکمه‌ی افزودن
  if (addCustBtn) {
    if (isSuppliers) {
      addCustBtn.innerHTML = '<i class="ph ph-plus"></i> تأمین‌کننده';
    } else {
      addCustBtn.innerHTML = '<i class="ph ph-plus"></i> مشتری';
    }
  }

  // عنوان صفحه
  if (pageTitle) {
    pageTitle.innerHTML = isSuppliers
      ? '<i class="ph ph-truck"></i> تأمین‌کنندگان'
      : '<i class="ph ph-users"></i> مشتریان';
  }

  // ساخت/نمایش جعبه‌ی تأمین‌کنندگان
  let supplierBox = $('#suppliersList');
  let supplierSearch = $('#supplierSearch');
  if (!supplierBox) {
    // ساخت کانتینر برای تأمین‌کنندگان
    const parent = custList?.parentNode;
    if (parent) {
      supplierSearch = document.createElement('input');
      supplierSearch.id = 'supplierSearch';
      supplierSearch.className = 'search-input';
      supplierSearch.type = 'search';
      supplierSearch.placeholder = 'جستجو در تأمین‌کنندگان...';

      supplierBox = document.createElement('div');
      supplierBox.id = 'suppliersList';
      supplierBox.className = 'list';

      parent.insertBefore(supplierSearch, custList);
      parent.insertBefore(supplierBox, custList);
    }
  }

  if (supplierSearch) supplierSearch.hidden = !isSuppliers;
  if (supplierBox) supplierBox.hidden = !isSuppliers;

  if (isSuppliers) {
    renderSuppliers();
  } else {
    renderCustomers();
  }
}
function openSupplierForm(supplier) {
  const isEdit = !!supplier;
  const s = supplier || {};
  const existingProducts = isEdit ? (state.supplierProducts[s.id] || []) : [];

  const unitOpts = ['عدد', 'کیلوگرم', 'بسته', 'متر', 'لیتر', 'حلقه'];

  const html = `
    <div class="form-group"><label>نام تأمین‌کننده *</label>
      <input id="supName" class="form-input" type="text" value="${esc(s.name || '')}" placeholder="مثلاً پلاستیک کرمانشاه"></div>
    <div class="form-row">
      <div class="form-group"><label>تلفن</label>
        <input id="supPhone" class="form-input" type="tel" maxlength="11" inputmode="numeric" pattern="[0-9]*" value="${esc(s.phone || '')}" placeholder="09..."></div>
      <div class="form-group"><label>شهر</label>
        <input id="supCity" class="form-input" type="text" value="${esc(s.city || '')}"></div>
    </div>
    <div class="form-group"><label>آدرس</label>
      <input id="supAddress" class="form-input" type="text" value="${esc(s.address || '')}"></div>
    <div class="form-row">
      <div class="form-group"><label>کد اقتصادی</label>
        <input id="supEcoCode" class="form-input" type="text" value="${esc(s.economic_code || '')}"></div>
      <div class="form-group"><label>شناسه ملی</label>
        <input id="supNationalId" class="form-input" type="text" value="${esc(s.national_id || '')}"></div>
    </div>

    <div class="stock-section" style="background:rgba(6,182,212,.05);border-color:rgba(6,182,212,.18)">
      <div class="stock-title" style="color:#0891b2"><i class="ph ph-truck"></i> اطلاعات تحویل</div>
      <div class="form-group"><label>نام و نام خانوادگی تحویل‌دهنده</label>
        <input id="supDeliveryPerson" class="form-input" type="text" value="${esc(s.delivery_person || '')}"></div>
      <div class="form-group"><label>نحوه‌ی تحویل</label>
        <select id="supDeliveryMethod" class="form-input">
          <option value="">— انتخاب کن —</option>
          <option value="pickup" ${s.delivery_method === 'pickup' ? 'selected' : ''}>تحویل در محل تأمین‌کننده</option>
          <option value="delivery" ${s.delivery_method === 'delivery' ? 'selected' : ''}>ارسال توسط تأمین‌کننده</option>
          <option value="both" ${s.delivery_method === 'both' ? 'selected' : ''}>تحویل دوطرفه</option>
        </select></div>
      <div class="form-group"><label>هزینه باربری (تومان) *</label>
        <input id="supDeliveryCost" class="form-input" type="text" inputmode="decimal" value="${s.delivery_cost || 0}"></div>
    </div>

    <div class="stock-section">
      <div class="stock-title"><i class="ph ph-package"></i> کالاهای تأمین‌کننده</div>
      <div id="supProductsList"></div>
      <button type="button" id="supAddProductBtn" class="btn-secondary" style="margin-top:8px">
        <i class="ph ph-plus"></i> افزودن کالا
      </button>
    </div>

    <div class="form-group"><label>یادداشت</label>
      <textarea id="supNote" class="form-input" rows="2" style="min-height:70px">${esc(s.note || '')}</textarea></div>

    <div class="form-group"><label>وضعیت</label>
      <select id="supActive" class="form-input">
        <option value="true" ${s.is_active !== false ? 'selected' : ''}>✅ فعال</option>
        <option value="false" ${s.is_active === false ? 'selected' : ''}>⛔ غیرفعال</option>
      </select></div>

    <button id="saveSupplierBtn" class="btn-save">
      <i class="ph ph-floppy-disk"></i> ${isEdit ? 'ذخیره تغییرات' : 'ذخیره تأمین‌کننده'}
    </button>`;

  state.editingSupplierId = isEdit ? s.id : null;
  state.editingSupplierProducts = existingProducts.map(p => ({ ...p }));
  state.editingSupplierUnitOpts = unitOpts;

  openModal(isEdit ? 'ویرایش تأمین‌کننده' : 'تأمین‌کننده جدید', html);

  renderSupplierProductsList();

  $('#supAddProductBtn').addEventListener('click', () => {
    state.editingSupplierProducts.push({
      id: newId(),
      name: '', code: '', category: '', color: '', size: '',
      unit: 'عدد', buy_price: 0, carton_qty: 0, carton_price: 0, note: ''
    });
    renderSupplierProductsList();
  });

  $('#saveSupplierBtn').addEventListener('click', saveSupplier);
}

function renderSupplierProductsList() {
  const box = $('#supProductsList');
  if (!box) return;
  const prods = state.editingSupplierProducts || [];
  const unitOpts = state.editingSupplierUnitOpts || [];

  if (!prods.length) {
    box.innerHTML = '<div class="empty-state" style="padding:20px;font-size:12.5px"><i class="ph ph-package"></i>هنوز کالایی اضافه نشده</div>';
    return;
  }

  box.innerHTML = prods.map((p, idx) => `
    <div class="inv-item" data-sp-idx="${idx}">
      <div class="inv-item-head">
        <div class="inv-item-name" style="color:var(--primary)">
          ${p.name ? esc(p.name) : '— کالای جدید —'}
        </div>
        <button type="button" class="inv-item-del" data-sp-del="${idx}">
          <i class="ph ph-trash"></i>
        </button>
      </div>
      <div class="form-group" style="margin-bottom:8px">
        <label>نام کالا *</label>
        <input class="form-input sp-name" data-idx="${idx}" type="text" value="${esc(p.name || '')}">
      </div>
      <div class="form-row">
        <div class="form-group"><label>کد</label>
          <input class="form-input sp-code" data-idx="${idx}" type="text" value="${esc(p.code || '')}"></div>
        <div class="form-group"><label>واحد</label>
          <select class="form-input sp-unit" data-idx="${idx}">
            ${unitOpts.map(u => `<option value="${u}" ${p.unit === u ? 'selected' : ''}>${u}</option>`).join('')}
          </select></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>دسته‌بندی</label>
          <input class="form-input sp-cat" data-idx="${idx}" type="text" value="${esc(p.category || '')}"></div>
        <div class="form-group"><label>رنگ</label>
          <input class="form-input sp-color" data-idx="${idx}" type="text" value="${esc(p.color || '')}"></div>
      </div>
      <div class="form-group"><label>ابعاد / سایز</label>
        <input class="form-input sp-size" data-idx="${idx}" type="text" value="${esc(p.size || '')}"></div>
      <div class="form-row">
        <div class="form-group"><label>قیمت خرید *</label>
          <input class="form-input sp-buy" data-idx="${idx}" type="text" inputmode="decimal" value="${p.buy_price || 0}"></div>
        <div class="form-group"><label>تعداد در کارتن</label>
          <input class="form-input sp-cqty" data-idx="${idx}" type="text" inputmode="decimal" value="${p.carton_qty || 0}"></div>
      </div>
      <div class="form-group"><label>قیمت هر کارتن *</label>
        <input class="form-input sp-cprice" data-idx="${idx}" type="text" inputmode="decimal" value="${p.carton_price || 0}"></div>
      <div class="form-group"><label>یادداشت</label>
        <input class="form-input sp-note" data-idx="${idx}" type="text" value="${esc(p.note || '')}"></div>
    </div>
  `).join('');

  // بایند input ها
  const update = (field, idx, val, isNum) => {
    state.editingSupplierProducts[idx][field] = isNum ? parseNum(val) : val;
  };
  box.querySelectorAll('.sp-name').forEach(el => el.addEventListener('input', e => update('name', +e.target.dataset.idx, e.target.value)));
  box.querySelectorAll('.sp-code').forEach(el => el.addEventListener('input', e => update('code', +e.target.dataset.idx, e.target.value)));
  box.querySelectorAll('.sp-unit').forEach(el => el.addEventListener('change', e => update('unit', +e.target.dataset.idx, e.target.value)));
  box.querySelectorAll('.sp-cat').forEach(el => el.addEventListener('input', e => update('category', +e.target.dataset.idx, e.target.value)));
  box.querySelectorAll('.sp-color').forEach(el => el.addEventListener('input', e => update('color', +e.target.dataset.idx, e.target.value)));
  box.querySelectorAll('.sp-size').forEach(el => el.addEventListener('input', e => update('size', +e.target.dataset.idx, e.target.value)));
  box.querySelectorAll('.sp-buy').forEach(el => el.addEventListener('input', e => update('buy_price', +e.target.dataset.idx, e.target.value, true)));
  box.querySelectorAll('.sp-cqty').forEach(el => el.addEventListener('input', e => update('carton_qty', +e.target.dataset.idx, e.target.value, true)));
  box.querySelectorAll('.sp-cprice').forEach(el => el.addEventListener('input', e => update('carton_price', +e.target.dataset.idx, e.target.value, true)));
  box.querySelectorAll('.sp-note').forEach(el => el.addEventListener('input', e => update('note', +e.target.dataset.idx, e.target.value)));

  // حذف
  box.querySelectorAll('[data-sp-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.editingSupplierProducts.splice(+btn.dataset.spDel, 1);
      renderSupplierProductsList();
    });
  });
}

async function saveSupplier() {
  const name = $('#supName').value.trim();
  if (!name) { toast('نام تأمین‌کننده را وارد کن'); return; }

  const deliveryCost = parseNum($('#supDeliveryCost').value);
  if (deliveryCost < 0) { toast('هزینه باربری نامعتبر'); return; }

  // اعتبارسنجی کالاها
  const prods = state.editingSupplierProducts || [];
  for (let i = 0; i < prods.length; i++) {
    const p = prods[i];
    if (!p.name || !p.name.trim()) {
      toast(`نام کالای ردیف ${faNum(i + 1)} را وارد کن`);
      return;
    }
    if (!p.buy_price || Number(p.buy_price) <= 0) {
      toast(`قیمت خرید کالای «${p.name}» را وارد کن`);
      return;
    }
    if (!p.carton_price || Number(p.carton_price) <= 0) {
      toast(`قیمت کارتن کالای «${p.name}» را وارد کن`);
      return;
    }
  }

  const btn = $('#saveSupplierBtn');
  const isEdit = !!state.editingSupplierId;
  btn.disabled = true;
  btn.innerHTML = '<i class="ph ph-hourglass"></i> ذخیره...';

  const supplierId = state.editingSupplierId || newId();
  const existing = isEdit ? state.suppliers.find(x => x.id === supplierId) : null;
  const payload = {
    id: supplierId,
    name,
    phone: $('#supPhone').value.trim(),
    city: $('#supCity').value.trim(),
    address: $('#supAddress').value.trim(),
    economic_code: $('#supEcoCode').value.trim(),
    national_id: $('#supNationalId').value.trim(),
    delivery_person: $('#supDeliveryPerson').value.trim(),
    delivery_method: $('#supDeliveryMethod').value || null,
    delivery_cost: deliveryCost,
    note: $('#supNote').value.trim(),
    is_active: $('#supActive').value === 'true',
    created_by: existing?.created_by || state.user?.id || null,
    _existing: isEdit,
    products: prods.map(p => ({ ...p, id: p.id || newId() }))
  };

  const res = await pushOp({ type: 'supplier_upsert', payload });
  if (res.error) {
    toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || 'ذخیره نشد'), 'error');
    btn.disabled = false;
    btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ' + (isEdit ? 'ذخیره تغییرات' : 'ذخیره تأمین‌کننده');
    return;
  }

  state.editingSupplierId = null;
  state.editingSupplierProducts = null;
  closeModal();
  toast('<i class="ph ph-check-circle"></i> ' + (isEdit ? 'تغییرات ذخیره شد' : 'تأمین‌کننده اضافه شد'), 'success');
  renderSuppliers();
}

function renderSuppliers() {
  const box = $('#suppliersList');
  if (!box) return;

  let filtered = [...state.suppliers];
  const q = (state.supplierSearch || '').trim();
  if (q) {
    filtered = filtered.filter(s =>
      (s.name || '').includes(q) ||
      (s.phone || '').includes(q) ||
      (s.city || '').includes(q)
    );
  }

  if (!filtered.length) {
    box.innerHTML = `<div class="empty-state">
      <i class="ph ${q ? 'ph-magnifying-glass' : 'ph-truck'}"></i>
      ${q ? 'چیزی پیدا نشد' : 'هنوز تأمین‌کننده‌ای ثبت نشده'}
    </div>`;
    return;
  }

  box.innerHTML = filtered.map(s => {
    const pendingBadge = s._pending ? '<span class="item-pending"><i class="ph ph-hourglass"></i></span>' : '';
    const initial = (s.name || '؟').trim().charAt(0);
    return `<div class="item item-clickable" data-sid="${s.id}">
        <div class="item-row">
          <div class="customer-avatar-sm" style="background:linear-gradient(135deg,#0891b2,#06b6d4)">${esc(initial)}</div>
          <div style="flex:1;min-width:0;margin-inline-start:10px">
            <div class="item-title">${esc(s.name)} ${pendingBadge}</div>
            <div class="item-sub">
              <span class="customer-type-chip" style="background:rgba(6,182,212,.1);color:#0891b2">
                <i class="ph ph-truck"></i> تأمین‌کننده
              </span>
              ${s.phone ? ` • <i class="ph ph-phone"></i> ${esc(s.phone)}` : ''}
            </div>
          </div>
        </div>
      </div>`;
  }).join('');

  box.onclick = (e) => {
    const item = e.target.closest('[data-sid]');
    if (item) {
      const s = state.suppliers.find(x => x.id === item.dataset.sid);
      if (s) openSupplierForm(s);
    }
  };
}

function openCustomerForm(customer) {
  const isEdit = !!customer;
  const c = customer || {};
  const saleOpts = SALE_TYPES.map(t =>
    `<option value="${t.value}" ${c.sale_type === t.value ? 'selected' : ''}>${t.label}</option>`).join('');
  const dayOpts = `<option value="">— انتخاب کن —</option>` + WEEK_DAYS.map(d =>
    `<option value="${d.value}" ${c.visit_day === d.value ? 'selected' : ''}>${d.label}</option>`).join('');
  const html = `
    <div class="form-group"><label>نام مشتری *</label>
      <input id="cName" class="form-input" type="text" value="${esc(c.name || '')}" placeholder="مثلاً فروشگاه احمدی"></div>
    <div class="form-row">
      <div class="form-group"><label>تلفن</label>
        <input id="cPhone" class="form-input" type="tel" maxlength="11" inputmode="numeric" pattern="[0-9]*" value="${esc(c.phone || '')}" placeholder="09..."></div>
      <div class="form-group"><label>دسته‌بندی</label>
        <input id="cCategory" class="form-input" type="text" value="${esc(c.customer_category || '')}" placeholder="مثلاً فروشگاه"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>نوع فروش</label>
        <select id="cSaleType" class="form-input">${saleOpts}</select></div>
      <div class="form-group"><label>روز ویزیت</label>
        <select id="cVisitDay" class="form-input">${dayOpts}</select></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>شهر</label>
        <input id="cCity" class="form-input" type="text" value="${esc(c.city || '')}"></div>
      <div class="form-group"><label>محله / منطقه</label>
        <input id="cDistrict" class="form-input" type="text" value="${esc(c.district || '')}"></div>
    </div>
    <div class="form-group"><label>آدرس</label>
      <input id="cAddress" class="form-input" type="text" value="${esc(c.address || '')}"></div>
    <div class="form-group">
      <label>موقعیت مکانی</label>
      <div class="location-row">
        <button type="button" id="cGetLocBtn" class="btn-loc">
          <i class="ph ph-crosshair"></i> موقعیت فعلی
        </button>
        <button type="button" id="cPickOnMapBtn" class="btn-loc">
          <i class="ph ph-map-pin"></i> انتخاب از نقشه
        </button>
      </div>
      <div class="location-coords" id="cLocCoords">
        ${c.latitude && c.longitude
          ? `<i class="ph ph-map-pin-fill"></i> ${Number(c.latitude).toFixed(6)}, ${Number(c.longitude).toFixed(6)}`
          : '<span class="loc-empty">موقعیتی ثبت نشده</span>'}
      </div>
      <button type="button" id="cClearLocBtn" class="btn-loc-clear" style="display:${c.latitude && c.longitude ? 'block' : 'none'}">
        <i class="ph ph-x"></i> حذف موقعیت
      </button>
      <input type="hidden" id="cLat" value="${c.latitude || ''}">
      <input type="hidden" id="cLng" value="${c.longitude || ''}">
    </div>
    <div class="form-row">
      <div class="form-group"><label>سقف اعتبار (تومان)</label>
        <input id="cCreditLimit" class="form-input" type="text" inputmode="decimal" value="${c.credit_limit || 0}"></div>
      <div class="form-group"><label>مهلت پرداخت (روز)</label>
        <input id="cCreditDays" class="form-input" type="text" inputmode="numeric" value="${c.credit_days || 7}"></div>
    </div>
    <div class="form-group"><label>وضعیت</label>
      <select id="cActive" class="form-input">
        <option value="true" ${c.is_active !== false ? 'selected' : ''}>✅ فعال</option>
        <option value="false" ${c.is_active === false ? 'selected' : ''}>⚫ غیرفعال</option>
      </select></div>
    <div class="form-group"><label>یادداشت</label>
      <textarea id="cNote" class="form-input" rows="2" style="min-height:70px">${esc(c.note || '')}</textarea></div>
    <button id="saveCustomerBtn" class="btn-save">
      <i class="ph ph-floppy-disk"></i> ${isEdit ? 'ذخیره تغییرات' : 'ذخیره مشتری'}
    </button>`;
  state.editingCustomerId = isEdit ? c.id : null;
  openModal(isEdit ? 'ویرایش مشتری' : 'مشتری جدید', html);
  // ─── موقعیت مکانی ───
  const cLatInput = $('#cLat');
  const cLngInput = $('#cLng');
  const cLocCoords = $('#cLocCoords');
  const cClearLocBtn = $('#cClearLocBtn');

  function setCoords(lat, lng) {
    cLatInput.value = lat;
    cLngInput.value = lng;
    cLocCoords.innerHTML = `<i class="ph ph-map-pin-fill"></i> ${Number(lat).toFixed(6)}, ${Number(lng).toFixed(6)}`;
    if (cClearLocBtn) cClearLocBtn.style.display = 'block';
  }

  function clearCoords() {
    cLatInput.value = '';
    cLngInput.value = '';
    cLocCoords.innerHTML = '<span class="loc-empty">موقعیتی ثبت نشده</span>';
    if (cClearLocBtn) cClearLocBtn.style.display = 'none';
  }

  $('#cGetLocBtn')?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      toast('مرورگر شما از موقعیت‌یابی پشتیبانی نمی‌کند');
      return;
    }
    const btn = $('#cGetLocBtn');
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-hourglass"></i> در حال دریافت...';

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords(pos.coords.latitude, pos.coords.longitude);
        toast('<i class="ph ph-check-circle"></i> موقعیت ثبت شد', 'success');
        btn.disabled = false;
        btn.innerHTML = original;
      },
      (err) => {
        toast('<i class="ph ph-warning"></i> خطا: ' + err.message, 'error');
        btn.disabled = false;
        btn.innerHTML = original;
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

  $('#cPickOnMapBtn')?.addEventListener('click', () => {
    const lat = cLatInput.value ? Number(cLatInput.value) : null;
    const lng = cLngInput.value ? Number(cLngInput.value) : null;
    openMapPicker(lat, lng, (newLat, newLng) => {
      setCoords(newLat, newLng);
      toast('<i class="ph ph-check-circle"></i> موقعیت از نقشه ثبت شد', 'success');
    });
  });

  $('#cClearLocBtn')?.addEventListener('click', () => {
    if (!confirm('موقعیت مکانی حذف شود؟')) return;
    clearCoords();
    toast('موقعیت حذف شد');
  });

  $('#saveCustomerBtn').addEventListener('click', saveCustomer);
}
async function saveCustomer() {
  const name = $('#cName').value.trim();
  if (!name) { toast('نام مشتری را وارد کن'); return; }
  const btn = $('#saveCustomerBtn');
  const isEdit = !!state.editingCustomerId;
  btn.disabled = true;
  btn.innerHTML = '<i class="ph ph-hourglass"></i> ذخیره...';
  const existingId = isEdit ? state.editingCustomerId : null;
  const existing = existingId ? state.customers.find(x => x.id === existingId) : null;
  const customerId = existingId || newId();
  const visitDayVal = $('#cVisitDay').value;
  const payload = {
    id: customerId, name,
    phone: $('#cPhone').value.trim(),
    latitude: $('#cLat')?.value ? Number($('#cLat').value) : null,
    longitude: $('#cLng')?.value ? Number($('#cLng').value) : null,
    customer_category: ($('#cCategory')?.value || '').trim(),
    sale_type: $('#cSaleType').value,
    visit_day: visitDayVal === '' ? null : Number(visitDayVal),
    city: $('#cCity').value.trim(),
    district: $('#cDistrict').value.trim(),
    address: $('#cAddress').value.trim(),
    credit_limit: parseNum($('#cCreditLimit').value),
    credit_days: parseNum($('#cCreditDays').value) || 7,
    is_active: $('#cActive').value === 'true',
    note: $('#cNote').value.trim(),
    created_by: existing?.created_by || state.user?.id || null,
    _existing: !!existingId
  };
  const res = await pushOp({ type: 'customer_upsert', payload });
  if (res.error) {
    toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || 'ذخیره نشد'), 'error');
    btn.disabled = false;
    btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ' + (isEdit ? 'ذخیره تغییرات' : 'ذخیره مشتری');
    return;
  }
  closeModal();
  toast('<i class="ph ph-check-circle"></i> ' + (isEdit ? 'تغییرات ذخیره شد' : 'مشتری اضافه شد'), 'success');
  renderCustomers();
}
window.editCustomer = function(id) {
  const c = state.customers.find(x => x.id === id);
  if (!c) return;
  openCustomerForm(c);
};

function openCustomerProfile(customerId) {
  const c = state.customers.find(x => x.id === customerId);
  if (!c) return;
  const seg = customerSegment(c);
  const bal = customerBalance(c.id);
  const initial = (c.name || '؟').trim().charAt(0);
  const html = `
    <div class="customer-profile-header">
      <div class="customer-avatar-lg">${esc(initial)}</div>
      <div class="customer-header-info">
        <div class="customer-header-name">${esc(c.name)}</div>
        <div class="customer-header-sub">
          <span class="cust-badge ${customerSegmentClass(seg)}">${customerSegmentLabel(seg)}</span>
          ${c.customer_category ? `<span class="customer-type-chip" style="margin-inline-start:6px"><i class="ph ph-tag"></i> ${esc(c.customer_category)}</span>` : ''}
        </div>
      </div>
      <div class="customer-header-balance">
        <div class="customer-balance-value ${bal.balance <= 0 ? 'good' : ''}">
          ${bal.balance > 0 ? faNum(bal.balance) : '۰'}
        </div>
        <div class="customer-balance-label">${bal.balance > 0 ? 'بدهکار' : 'بدون بدهی'}</div>
      </div>
    </div>
    <div class="tab-bar" id="custTabs" style="margin-bottom:14px;overflow-x:auto">
  <button class="tab-btn active" data-ctab="info"><i class="ph ph-user"></i> اطلاعات</button>
  <button class="tab-btn" data-ctab="timeline"><i class="ph ph-clock-counter-clockwise"></i> خط زمانی</button>
  <button class="tab-btn" data-ctab="reminders"><i class="ph ph-bell"></i> یادآورها</button>
  <button class="tab-btn" data-ctab="invoices"><i class="ph ph-receipt"></i> خریدها</button>
  <button class="tab-btn" data-ctab="payments"><i class="ph ph-coins"></i> پرداخت‌ها</button>
  <button class="tab-btn" data-ctab="opening"><i class="ph ph-hourglass"></i> بدهی اول</button>
</div>
    <div id="custTabBody"></div>
<div class="cust-action-btns">
  <button class="btn-invoice" data-start-invoice="${c.id}">
    <i class="ph ph-receipt"></i> صدور فاکتور
  </button>
  <button class="btn-reorder" data-reorder-customer="${c.id}">
    <i class="ph ph-arrow-clockwise"></i> سفارش مجدد
  </button>
  ${c.latitude && c.longitude ? '<button class="btn-location" data-map-view="' + c.id + '"><i class="ph ph-map-pin"></i> موقعیت</button>' : ''}
  <button class="btn-edit" data-edit-customer="${c.id}">
    <i class="ph ph-pencil"></i> ویرایش
  </button>
</div>`;
   openModal('پروفایل مشتری', html);
  $$('#custTabs .tab-btn').forEach(b => {
    b.addEventListener('click', () => {
      $$('#custTabs .tab-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      renderCustomerTab(customerId, b.dataset.ctab);
    });
  });
  renderCustomerTab(customerId, 'info');
}

function renderCustomerTab(customerId, tab) {
  const box = $('#custTabBody');
  if (!box) return;
  const c = state.customers.find(x => x.id === customerId);
  if (!c) return;

    if (tab === 'info') {
    const bal = customerBalance(c.id);
    const creditPercent = c.credit_limit > 0 ? Math.min(100, (bal.balance / c.credit_limit) * 100) : 0;
    let creditClass = 'ok';
    if (creditPercent >= 100) creditClass = 'bad';
    else if (creditPercent >= 70) creditClass = 'warn';

    let html = '';
    html += '<div class="cust-info-row"><span class="cust-info-label"><i class="ph ph-phone"></i> تلفن</span><span class="cust-info-value">' + esc(c.phone || '—') + '</span></div>';
    html += '<div class="cust-info-row"><span class="cust-info-label"><i class="ph ph-map-pin"></i> شهر</span><span class="cust-info-value">' + esc(c.city || '—') + '</span></div>';
    html += '<div class="cust-info-row"><span class="cust-info-label"><i class="ph ph-map-pin-line"></i> محله</span><span class="cust-info-value">' + esc(c.district || '—') + '</span></div>';
    html += '<div class="cust-info-row"><span class="cust-info-label"><i class="ph ph-house"></i> آدرس</span><span class="cust-info-value" style="font-size:12px;max-width:60%">' + esc(c.address || '—') + '</span></div>';
    html += '<div class="cust-info-row"><span class="cust-info-label"><i class="ph ph-storefront"></i> نوع فروش</span><span class="cust-info-value">' + (saleTypeLabel(c.sale_type) || '—') + '</span></div>';
    if (c.customer_category) {
      html += '<div class="cust-info-row"><span class="cust-info-label"><i class="ph ph-tag"></i> دسته‌بندی</span><span class="cust-info-value">' + esc(c.customer_category) + '</span></div>';
    }
    html += '<div class="cust-info-row"><span class="cust-info-label"><i class="ph ph-calendar-check"></i> روز ویزیت</span><span class="cust-info-value">' + visitDayLabel(c.visit_day) + '</span></div>';
    html += '<div class="cust-info-row"><span class="cust-info-label"><i class="ph ph-clock"></i> مهلت پرداخت</span><span class="cust-info-value">' + faNum(c.credit_days || 7) + ' روز</span></div>';
    if (c.credit_limit > 0) {
      html += '<div class="cust-info-row" style="display:block">';
      html += '<div style="display:flex;justify-content:space-between;margin-bottom:4px">';
      html += '<span class="cust-info-label"><i class="ph ph-shield-check"></i> سقف اعتبار</span>';
      html += '<span class="cust-info-value">' + faNum(bal.balance) + ' / ' + faNum(c.credit_limit) + '</span>';
      html += '</div>';
      html += '<div class="credit-bar"><div class="credit-bar-fill ' + creditClass + '" style="width:' + creditPercent + '%"></div></div>';
      html += '</div>';
    }
    if (c.note) {
      html += '<div style="margin-top:12px;padding:10px 12px;background:rgba(79,70,229,.04);border-radius:10px;font-size:12.5px;color:var(--muted-dark)"><i class="ph ph-note"></i> ' + esc(c.note) + '</div>';
    }
    box.innerHTML = html;
  }
else if (tab === 'timeline') {
  box.innerHTML = renderTimelineHtml(customerId, {
    state, esc, faNum, toFa,
    paymentMethodLabel, paymentMethodIcon, paymentTypeLabel,
    customerBalance
  });
}
  else if (tab === 'reminders') {
    renderRemindersTab(customerId, box);
  }
  else if (tab === 'invoices') {
    const invs = state.invoices
      .filter(i => i.customer_id === customerId && i.status === 'issued')
      .sort((a, b) => (b.date_iso || '').localeCompare(a.date_iso || ''));
    if (!invs.length) {
      box.innerHTML = `<div class="empty-state" style="padding:30px"><i class="ph ph-receipt"></i>هنوز فاکتوری ثبت نشده</div>`;
      return;
    }
    box.innerHTML = `<div class="list">${invs.map(inv => {
      const isCredit = inv.payment_type !== 'cash';
      return `<div class="item item-clickable" data-inv="${inv.id}">
          <div class="item-row">
            <div style="flex:1;min-width:0">
              <div class="item-title">فاکتور #${faNum(inv.no)}</div>
              <div class="item-sub"><i class="ph ph-calendar"></i> ${inv.date_fa || toFa(inv.date_iso)} • ${paymentTypeLabel(inv.payment_type)}</div>
            </div>
            <div style="text-align:left;flex-shrink:0">
              <div class="item-price">${faNum(inv.final)} ت</div>
              ${isCredit ? `<div style="font-size:10px;color:var(--danger);font-weight:700">بدهکاری</div>` : ''}
            </div>
          </div>
        </div>`;
    }).join('')}</div>`;
    box.onclick = (e) => {
      const item = e.target.closest('[data-inv]');
      if (item) { closeModal(); setTimeout(() => showInvoice(item.dataset.inv), 200); }
    };
  }
  else if (tab === 'payments') {
    renderPaymentsTab(customerId, box);
  }
  else if (tab === 'opening') {
    renderOpeningBalancesTab(customerId, box);
  }
}

function renderOpeningBalancesTab(customerId, box) {
  const balances = state.openingBalances[customerId] || [];
  const total = balances.reduce((s, b) => s + (Number(b.amount) || 0), 0);
  box.innerHTML = `
    <button class="btn-save" id="addOpeningBtn" style="margin-bottom:14px">
      <i class="ph ph-plus"></i> افزودن بدهی
    </button>
    ${!balances.length
      ? `<div class="empty-state" style="padding:30px"><i class="ph ph-hourglass"></i>بدهی اول دوره‌ای ثبت نشده</div>`
      : `<div class="stock-summary" style="margin-bottom:14px">
          <div class="stock-summary-row total">
            <span>مجموع بدهی اول دوره</span>
            <b style="color:var(--danger)">${faNum(total)} ت</b>
          </div>
        </div>
        <div class="list">${balances.map(b => `
          <div class="item">
            <div class="item-row">
              <div style="flex:1;min-width:0">
                <div class="item-title">${faNum(b.amount)} تومان</div>
                <div class="item-sub"><i class="ph ph-calendar"></i> ${toFa(b.date)} ${b.description ? ' • ' + esc(b.description) : ''}</div>
              </div>
              <button class="btn-icon danger" data-obal-del="${b.id}" data-obal-cust="${customerId}">
                <i class="ph ph-trash"></i>
              </button>
            </div>
          </div>`).join('')}</div>`}`;
  $('#addOpeningBtn').addEventListener('click', () => openOpeningBalanceForm(customerId));
  $$('[data-obal-del]').forEach(btn => {
    btn.addEventListener('click', () => deleteOpeningBalance(btn.dataset.obalDel, btn.dataset.obalCust));
  });
}



function openOpeningBalanceForm(customerId) {
  const c = state.customers.find(x => x.id === customerId);
  if (!c) return;
  const html = `
    <div class="form-group"><label>مبلغ بدهی (تومان) *</label>
      <input id="obalAmount" class="form-input" type="text" inputmode="decimal" placeholder="مثلاً 5000000"></div>
    <div class="form-group"><label>تاریخ</label>
      <input id="obalDate" class="form-input" type="text" value="${todayISO()}" placeholder="YYYY-MM-DD" data-jalali-picker readonly></div>
    <div class="form-group"><label>توضیحات</label>
      <input id="obalDesc" class="form-input" type="text" placeholder="مثلاً فاکتور قدیمی"></div>
    <button id="saveObalBtn" class="btn-save"><i class="ph ph-floppy-disk"></i> ذخیره بدهی</button>`;
  openModal('افزودن بدهی اول دوره', html);
  $('#saveObalBtn').addEventListener('click', async () => {
    const amount = parseNum($('#obalAmount').value);
    if (amount <= 0) { toast('مبلغ را وارد کن'); return; }
    const payload = {
      id: newId(), customer_id: customerId, amount,
      date: $('#obalDate').value.trim() || todayISO(),
      description: $('#obalDesc').value.trim(),
      created_by: state.user?.id || null,
      _customerName: c.name
    };
    const res = await pushOp({ type: 'opening_balance_create', payload });
    if (res.error) { toast('<i class="ph ph-warning"></i> خطا', 'error'); return; }
    toast('<i class="ph ph-check-circle"></i> بدهی اضافه شد', 'success');
    openCustomerProfile(customerId);
    setTimeout(() => {
      $$('#custTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.ctab === 'opening'));
      renderCustomerTab(customerId, 'opening');
    }, 50);
  });
}

async function deleteOpeningBalance(balanceId, customerId) {
  if (!confirm('این بدهی حذف شود؟')) return;
  const c = state.customers.find(x => x.id === customerId);
  const res = await pushOp({
    type: 'opening_balance_delete',
    payload: { id: balanceId, customer_id: customerId, _customerName: c?.name || '—' }
  });
  if (res.error) { toast('<i class="ph ph-warning"></i> خطا', 'error'); return; }
  toast('<i class="ph ph-check-circle"></i> حذف شد', 'success');
  openCustomerProfile(customerId);
  setTimeout(() => {
    $$('#custTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.ctab === 'opening'));
    renderCustomerTab(customerId, 'opening');
  }, 50);
}
// ============================================================
// فاز ۴.۶ — پرداخت‌ها
// ============================================================
const PAYMENT_METHODS = [
  { value: 'cash',     label: 'نقد',    icon: 'ph-money' },
  { value: 'card',     label: 'کارت',   icon: 'ph-credit-card' },
  { value: 'check',    label: 'چک',     icon: 'ph-notepad' },
  { value: 'transfer', label: 'حواله',  icon: 'ph-bank' }
];

function paymentMethodLabel(v) {
  const m = PAYMENT_METHODS.find(x => x.value === v);
  return m ? m.label : '—';
}
function paymentMethodIcon(v) {
  const m = PAYMENT_METHODS.find(x => x.value === v);
  return m ? m.icon : 'ph-coins';
}

function renderPaymentsTab(customerId, box) {
  const c = state.customers.find(x => x.id === customerId);
  if (!c) return;
  const bal = customerBalance(c.id);
  const list = bal.paymentList || [];

  const listHtml = !list.length
    ? `<div class="empty-state" style="padding:30px"><i class="ph ph-coins"></i>هنوز پرداختی ثبت نشده</div>`
    : `<div class="list">${list.map(p => {
        const inv = p.invoice_id ? state.invoices.find(i => i.id === p.invoice_id) : null;
        const isRefund = p.type === 'refund';
        return `<div class="item">
            <div class="item-row">
              <div style="flex:1;min-width:0">
                <div class="item-title" style="color:${isRefund ? 'var(--danger)' : 'var(--success)'}">
                  ${isRefund ? '↩️ ' : ''}${faNum(p.amount)} تومان
                </div>
                <div class="item-sub">
                  <i class="ph ${paymentMethodIcon(p.method)}"></i>
                  ${paymentMethodLabel(p.method)}
                  • <i class="ph ph-calendar"></i> ${toFa(p.date_iso)}
                  ${inv ? ` • فاکتور #${faNum(inv.no)}` : ' • علی‌الحساب'}
                </div>
                ${p.check_no ? `<div class="item-sub">چک: ${esc(p.check_no)}${p.check_bank ? ' • ' + esc(p.check_bank) : ''}${p.check_due_date ? ' • سررسید ' + toFa(p.check_due_date) : ''}</div>` : ''}
                ${p.note ? `<div class="item-sub"><i class="ph ph-note"></i> ${esc(p.note)}</div>` : ''}
              </div>
              <button class="btn-icon danger" data-pay-del="${p.id}" data-pay-cust="${customerId}">
                <i class="ph ph-trash"></i>
              </button>
            </div>
          </div>`;
      }).join('')}</div>`;

  box.innerHTML = `
    <div class="stock-summary" style="margin-bottom:14px">
      <div class="stock-summary-row"><span>بدهی اول دوره</span><b>${faNum(bal.opening)} ت</b></div>
      <div class="stock-summary-row"><span>مجموع فاکتورها</span><b>${faNum(bal.invoices)} ت</b></div>
      <div class="stock-summary-row"><span>پرداخت فاکتوری</span><b style="color:var(--success)">${faNum(bal.invoicePaid || 0)} ت</b></div>
      <div class="stock-summary-row"><span>پرداخت مستقیم</span><b style="color:var(--success)">${faNum(bal.paymentsSum || 0)} ت</b></div>
      <div class="stock-summary-row total"><span>مانده حساب</span>
        <b style="color:${bal.balance > 0 ? 'var(--danger)' : 'var(--success)'}">
          ${faNum(Math.abs(bal.balance))} ${bal.balance > 0 ? 'بدهکار' : 'بستانکار'}
        </b></div>
    </div>
    <button class="btn-save" id="addPaymentBtn" style="margin-bottom:14px">
      <i class="ph ph-plus"></i> ثبت پرداخت جدید
    </button>
    ${listHtml}`;

  $('#addPaymentBtn').addEventListener('click', () => openPaymentForm(customerId));
  $$('[data-pay-del]').forEach(btn => {
    btn.addEventListener('click', () => deletePayment(btn.dataset.payDel, btn.dataset.payCust));
  });
}

function openPaymentForm(customerId) {
  const c = state.customers.find(x => x.id === customerId);
  if (!c) return;

  // فاکتورهای بدهکار این مشتری (فاکتورهایی که paid_amount < final)
  const debitInvoices = state.invoices
    .filter(i => i.customer_id === customerId && i.type === 'sale' && i.status === 'issued')
    .map(i => {
      const pList = state.payments.filter(p => p.invoice_id === i.id && (p.type || 'receive') === 'receive');
      const paidOnInv = pList.reduce((s, p) => s + (Number(p.amount) || 0), 0) + (Number(i.paid_amount) || 0);
      const remain = Math.max(0, (Number(i.final) || 0) - paidOnInv);
      return { inv: i, remain };
    })
    .filter(x => x.remain > 0);

  const methodBtns = PAYMENT_METHODS.map(m =>
    `<button type="button" class="filter-tab" data-pm="${m.value}">${m.label}</button>`).join('');

  const invOpts = debitInvoices.length
    ? `<option value="">— علی‌الحساب (بدون فاکتور) —</option>` +
      debitInvoices.map(x => `<option value="${x.inv.id}">فاکتور #${faNum(x.inv.no)} — مانده ${faNum(x.remain)} ت</option>`).join('')
    : `<option value="">— علی‌الحساب (بدون فاکتور) —</option>`;

  const html = `
    <div class="form-group">
      <label>مبلغ پرداختی (تومان) *</label>
      <input id="payAmount" class="form-input" type="text" inputmode="decimal" placeholder="مثلاً 500000" autofocus>
    </div>

    <div class="form-group">
      <label>بابت فاکتور</label>
      <select id="payInvoice" class="form-input">${invOpts}</select>
      <div class="field-hint" id="payInvHint"></div>
    </div>

    <div class="form-group">
      <label>روش پرداخت</label>
      <div class="filter-tabs" id="payMethods" style="margin-bottom:0">
        ${methodBtns}
      </div>
    </div>

    <div class="form-group">
      <label>تاریخ</label>
      <input id="payDate" class="form-input" type="text" value="${todayISO()}" placeholder="YYYY-MM-DD" data-jalali-picker readonly>
    </div>

    <div id="payCheckFields" style="display:none">
      <div class="form-row">
        <div class="form-group"><label>شماره چک</label>
          <input id="payCheckNo" class="form-input" type="text"></div>
        <div class="form-group"><label>بانک</label>
          <input id="payCheckBank" class="form-input" type="text"></div>
      </div>
      <div class="form-group"><label>تاریخ سررسید چک</label>
        <input id="payCheckDue" class="form-input" type="text" placeholder="YYYY-MM-DD" data-jalali-picker readonly></div>
    </div>

    <div class="form-group">
      <label>یادداشت</label>
      <input id="payNote" class="form-input" type="text" placeholder="اختیاری">
    </div>

    <button id="savePayBtn" class="btn-save">
      <i class="ph ph-floppy-disk"></i> ثبت پرداخت
    </button>
    <button id="cancelPayBtn" class="btn-secondary">
      <i class="ph ph-x"></i> انصراف
    </button>`;

  openModal('ثبت پرداخت', html);

  // روش پرداخت پیش‌فرض: نقد
  let selectedMethod = 'cash';
  $$('#payMethods [data-pm]').forEach(b => {
    if (b.dataset.pm === 'cash') b.classList.add('active');
    b.addEventListener('click', () => {
      $$('#payMethods [data-pm]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      selectedMethod = b.dataset.pm;
      const checkBox = $('#payCheckFields');
      if (checkBox) checkBox.style.display = selectedMethod === 'check' ? 'block' : 'none';
    });
  });

  // نمایش مانده فاکتور انتخاب‌شده
  $('#payInvoice')?.addEventListener('change', (e) => {
    const id = e.target.value;
    const hint = $('#payInvHint');
    if (!id) { hint.textContent = ''; return; }
    const found = debitInvoices.find(x => x.inv.id === id);
    if (found) {
      hint.textContent = `مانده فاکتور #${faNum(found.inv.no)}: ${faNum(found.remain)} تومان`;
      $('#payAmount').value = found.remain;
    }
  });

  $('#cancelPayBtn').addEventListener('click', () => openCustomerProfile(customerId));
  $('#savePayBtn').addEventListener('click', () => savePayment(customerId, selectedMethod));
}

async function savePayment(customerId, method) {
  const c = state.customers.find(x => x.id === customerId);
  if (!c) return;

  const amount = parseNum($('#payAmount').value);
  const invoiceId = $('#payInvoice').value || null;
  const dateVal = $('#payDate').value.trim() || todayISO();
  const note = $('#payNote').value.trim();
  const checkNo = $('#payCheckNo')?.value.trim() || null;
  const checkBank = $('#payCheckBank')?.value.trim() || null;
  const checkDue = $('#payCheckDue')?.value.trim() || null;

  if (amount <= 0) { toast('مبلغ را وارد کن'); return; }
  if (method === 'check' && !checkNo) { toast('شماره چک را وارد کن'); return; }

  const btn = $('#savePayBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="ph ph-hourglass"></i> ثبت...';

  const payload = {
    id: newId(),
    customer_id: customerId,
    invoice_id: invoiceId,
    amount,
    type: 'receive',
    method,
    check_no: method === 'check' ? checkNo : null,
    check_bank: method === 'check' ? checkBank : null,
    check_due_date: method === 'check' ? checkDue : null,
    date_iso: dateVal,
    note,
    created_by: state.user?.id || null,
    _customerName: c.name
  };

  const res = await pushOp({ type: 'payment_create', payload });
  if (res.error) {
    toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || 'ثبت نشد'), 'error');
    btn.disabled = false;
    btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ثبت پرداخت';
    return;
  }

  toast('<i class="ph ph-check-circle"></i> ' + (res.queued ? 'آفلاین — بعداً سینک می‌شه' : 'پرداخت ثبت شد'), 'success');
  openCustomerProfile(customerId);
  setTimeout(() => {
    $$('#custTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.ctab === 'payments'));
    renderCustomerTab(customerId, 'payments');
  }, 50);
}

async function deletePayment(paymentId, customerId) {
  if (!confirm('این پرداخت حذف شود؟')) return;
  const c = state.customers.find(x => x.id === customerId);
  const res = await pushOp({
    type: 'payment_delete',
    payload: { id: paymentId, _customerName: c?.name || '—' }
  });
  if (res.error) { toast('<i class="ph ph-warning"></i> خطا', 'error'); return; }
  toast('<i class="ph ph-check-circle"></i> حذف شد', 'success');
  openCustomerProfile(customerId);
  setTimeout(() => {
    $$('#custTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.ctab === 'payments'));
    renderCustomerTab(customerId, 'payments');
  }, 50);
}
// ═══════════════════════════════════════════════════════════
// فاز ۴.۸.۲ — یادآورها
// ═══════════════════════════════════════════════════════════
function renderRemindersTab(customerId, box) {
  box.innerHTML = renderRemindersTabHtml(customerId, { state, esc, faNum, toFa });
  bindReminderActions(customerId, box);
  $('#addReminderBtn')?.addEventListener('click', () => openReminderForm(customerId, null));
}

function bindReminderActions(customerId, box) {
  box.querySelectorAll('[data-rem-done]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.dataset.remDone;
      const r = state.reminders.find(x => x.id === id);
      if (!r) return;
      if (!confirm(`یادآور «${r.title}» انجام شده؟`)) return;
      const res = await pushOp({ type: 'reminder_done', payload: { id, title: r.title } });
      if (res.error) { toast('<i class="ph ph-warning"></i> خطا', 'error'); return; }
      toast('<i class="ph ph-check-circle"></i> انجام شد', 'success');
      openCustomerProfile(customerId);
      setTimeout(() => {
        $$('#custTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.ctab === 'reminders'));
        renderCustomerTab(customerId, 'reminders');
      }, 50);
    });
  });

  box.querySelectorAll('[data-rem-edit]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const r = state.reminders.find(x => x.id === btn.dataset.remEdit);
      if (r) openReminderForm(customerId, r);
    });
  });

  box.querySelectorAll('[data-rem-del]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.dataset.remDel;
      const r = state.reminders.find(x => x.id === id);
      if (!r) return;
      if (!confirm(`یادآور «${r.title}» حذف شود؟`)) return;
      const res = await pushOp({ type: 'reminder_delete', payload: { id, title: r.title } });
      if (res.error) { toast('<i class="ph ph-warning"></i> خطا', 'error'); return; }
      toast('<i class="ph ph-check-circle"></i> حذف شد', 'success');
      openCustomerProfile(customerId);
      setTimeout(() => {
        $$('#custTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.ctab === 'reminders'));
        renderCustomerTab(customerId, 'reminders');
      }, 50);
    });
  });
}

function openReminderForm(customerId, reminder) {
  const c = state.customers.find(x => x.id === customerId);
  if (!c) return;
  const isEdit = !!reminder;
  const r = reminder || {};
  const today = todayISO();

  const typeOpts = REMINDER_TYPES.map(t =>
    `<option value="${t.value}" ${(r.type || 'followup') === t.value ? 'selected' : ''}>${t.label}</option>`
  ).join('');
  const prioOpts = REMINDER_PRIORITIES.map(p =>
    `<option value="${p.value}" ${(r.priority || 'normal') === p.value ? 'selected' : ''}>${p.label}</option>`
  ).join('');

  const html = `
    <div class="form-group">
      <label>عنوان *</label>
      <input id="remTitle" class="form-input" type="text" value="${esc(r.title || '')}" placeholder="مثلاً: پیگیری بدهی">
    </div>
    <div class="form-row">
      <div class="form-group"><label>نوع</label>
        <select id="remType" class="form-input">${typeOpts}</select></div>
      <div class="form-group"><label>اولویت</label>
        <select id="remPriority" class="form-input">${prioOpts}</select></div>
    </div>
    <div class="form-group">
      <label>تاریخ سررسید *</label>
      <input id="remDueDate" class="form-input" type="text" value="${r.due_date || today}" placeholder="YYYY-MM-DD">
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        <button type="button" class="filter-tab" data-rem-quick="0">امروز</button>
        <button type="button" class="filter-tab" data-rem-quick="1">فردا</button>
        <button type="button" class="filter-tab" data-rem-quick="3">۳ روز</button>
        <button type="button" class="filter-tab" data-rem-quick="7">۱ هفته</button>
        <button type="button" class="filter-tab" data-rem-quick="30">۱ ماه</button>
      </div>
    </div>
    <div class="form-group">
      <label>توضیحات</label>
      <textarea id="remDesc" class="form-input" rows="3" style="min-height:80px">${esc(r.description || '')}</textarea>
    </div>
    <button id="saveRemBtn" class="btn-save">
      <i class="ph ph-floppy-disk"></i> ${isEdit ? 'ذخیره تغییرات' : 'افزودن یادآور'}
    </button>`;

  openModal(isEdit ? 'ویرایش یادآور' : 'یادآور جدید', html);

  $$('[data-rem-quick]').forEach(b => {
    b.addEventListener('click', () => {
      const d = Number(b.dataset.remQuick);
      const dt = new Date();
      dt.setDate(dt.getDate() + d);
      $('#remDueDate').value = dt.toISOString().slice(0, 10);
    });
  });

  $('#saveRemBtn').addEventListener('click', () => saveReminder(customerId, reminder));
}

async function saveReminder(customerId, existing) {
  const title = $('#remTitle').value.trim();
  const type = $('#remType').value;
  const priority = $('#remPriority').value;
  const dueDate = $('#remDueDate').value.trim();
  const description = $('#remDesc').value.trim();

  if (!title) { toast('عنوان را وارد کن'); return; }
  if (!dueDate) { toast('تاریخ سررسید را وارد کن'); return; }

  const btn = $('#saveRemBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="ph ph-hourglass"></i> ذخیره...';

  const isEdit = !!existing;
  const reminderId = isEdit ? existing.id : newId();
  const payload = {
    id: reminderId,
    customer_id: customerId,
    title,
    description,
    due_date: dueDate,
    type,
    priority,
    status: isEdit ? (existing.status || 'pending') : 'pending',
    done_at: isEdit ? (existing.done_at || null) : null,
    created_by: existing?.created_by || state.user?.id || null,
    _existing: isEdit
  };

  const res = await pushOp({ type: 'reminder_upsert', payload });
  if (res.error) {
    toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || ''), 'error');
    btn.disabled = false;
    btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ' + (isEdit ? 'ذخیره تغییرات' : 'افزودن یادآور');
    return;
  }

  toast('<i class="ph ph-check-circle"></i> ' + (isEdit ? 'ذخیره شد' : 'یادآور اضافه شد'), 'success');
  closeModal();
  openCustomerProfile(customerId);
  setTimeout(() => {
    $$('#custTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.ctab === 'reminders'));
    renderCustomerTab(customerId, 'reminders');
  }, 50);
}
// ═══════════════════════════════════════════════════════════
// فاکتورها
// ═══════════════════════════════════════════════════════════
function initInvoiceFilters() {
  // تب‌بار
  $$('#invoiceModeTabs .tab-btn').forEach(b => {
    b.addEventListener('click', () => {
      state.invoiceMode = b.dataset.imode;
      $$('#invoiceModeTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.imode === state.invoiceMode));
      updateInvoiceModeUI();
    });
  });

  // فیلترهای فاکتور
  $$('#invoiceFilters .filter-tab').forEach(b => {
    b.addEventListener('click', () => {
      state.invoiceFilter = b.dataset.ifilter;
      $$('#invoiceFilters .filter-tab').forEach(x => x.classList.toggle('active', x.dataset.ifilter === state.invoiceFilter));
      renderInvoices();
    });
  });

  // فیلترهای پیش‌فاکتور
  $$('#quotationFilters .filter-tab').forEach(b => {
    b.addEventListener('click', () => {
      state.quotationFilter = b.dataset.qfilter;
      $$('#quotationFilters .filter-tab').forEach(x => x.classList.toggle('active', x.dataset.qfilter === state.quotationFilter));
      renderQuotations();
    });
  });

  // جستجو
  $('#invoiceSearch')?.addEventListener('input', (e) => {
    state.invoiceSearch = e.target.value;
    if (state.invoiceMode === 'invoices') renderInvoices();
    else renderQuotations();
  });
}

function updateInvoiceModeUI() {
  const isQ = state.invoiceMode === 'quotations';
  const listInv = $('#invoicesList');
  const listQ = $('#quotationsList');
  const filtInv = $('#invoiceFilters');
  const filtQ = $('#quotationFilters');
  const newInvBtn = $('#newInvoiceBtn');
  const newQBtn = $('#newQuotationBtn');
  const searchInput = $('#invoiceSearch');

  if (listInv) listInv.style.display = isQ ? 'none' : '';
  if (listQ) listQ.style.display = isQ ? '' : 'none';
  if (filtInv) filtInv.style.display = isQ ? 'none' : '';
  if (filtQ) filtQ.style.display = isQ ? '' : 'none';
  if (newInvBtn) newInvBtn.style.display = isQ ? 'none' : '';
  if (newQBtn) newQBtn.style.display = isQ ? '' : 'none';
  if (searchInput) searchInput.placeholder = isQ ? 'جستجو در پیش‌فاکتورها...' : 'جستجو در فاکتورها...';

  if (isQ) renderQuotations();
  else renderInvoices();
}
$('#newQuotationBtn')?.addEventListener('click', () => startNewQuotation());
function renderInvoices() {
  const box = $('#invoicesList');
  if (!box) return;
  let filtered = state.invoices.filter(i => i.status === 'issued');
  if (state.invoiceFilter === 'sale')    filtered = filtered.filter(i => i.type === 'sale');
  if (state.invoiceFilter === 'credit')  filtered = filtered.filter(i => i.payment_type === 'credit' || i.payment_type === 'check' || i.payment_type === 'mixed');
  if (state.invoiceFilter === 'cash')    filtered = filtered.filter(i => i.payment_type === 'cash');
  const q = (state.invoiceSearch || '').trim();
  if (q) {
    filtered = filtered.filter(i => (i.customer_name || '').includes(q) || String(i.no || '').includes(q));
  }
  filtered.sort((a, b) => (b.date_iso || '').localeCompare(a.date_iso || ''));
  if (!filtered.length) {
    box.innerHTML = `<div class="empty-state">
      <i class="ph ${q || state.invoiceFilter !== 'all' ? 'ph-magnifying-glass' : 'ph-receipt'}"></i>
      ${q || state.invoiceFilter !== 'all' ? 'چیزی پیدا نشد' : 'هنوز فاکتوری ثبت نشده'}
    </div>`;
    return;
  }
  box.innerHTML = filtered.map(inv => {
    const items = invoiceItemsOf(inv.id);
    const pendingBadge = inv._pending ? '<span class="item-pending"><i class="ph ph-hourglass"></i></span>' : '';
    return `<div class="invoice-card" data-inv="${inv.id}">
        <div class="invoice-card-head">
          <div>
            <div class="invoice-card-no">#${faNum(inv.no)} ${pendingBadge}</div>
            <div class="invoice-card-customer">${esc(inv.customer_name || '—')}</div>
          </div>
          <div class="invoice-card-amount">
            <div class="invoice-card-price">${faNum(inv.final)}</div>
            <div style="font-size:10px;color:var(--muted);text-align:left">تومان</div>
          </div>
        </div>
        <div class="invoice-card-meta">
          <span class="inv-badge ${inv.type === 'sale' ? 'sale' : 'purchase'}">
            <i class="ph ${inv.type === 'sale' ? 'ph-shopping-bag' : 'ph-truck'}"></i>
            ${inv.type === 'sale' ? 'فروش' : 'خرید'}
          </span>
          <span class="inv-badge ${inv.payment_type}">
            <i class="ph ${paymentTypeIcon(inv.payment_type)}"></i>
            ${paymentTypeLabel(inv.payment_type)}
          </span>
          <span class="inv-badge" style="background:rgba(107,114,128,.1);color:var(--muted-dark)">
            <i class="ph ph-calendar"></i> ${inv.date_fa || toFa(inv.date_iso)}
          </span>
          <span class="inv-badge" style="background:rgba(107,114,128,.1);color:var(--muted-dark)">
            <i class="ph ph-list"></i> ${faNum(items.length)} قلم
          </span>
        </div>
      </div>`;
  }).join('');
  box.onclick = (e) => {
    const card = e.target.closest('[data-inv]');
    if (card) showInvoice(card.dataset.inv);
  };
}
// ═══════════════════════════════════════════════════════════
// پیش‌فاکتور (Quotation)
// ═══════════════════════════════════════════════════════════
function nextQuotationNo() {
  const maxNo = state.quotations.reduce((m, q) => Math.max(m, Number(q.no) || 0), 1000);
  return maxNo + 1;
}

function quotationItemsOf(id) { return state.quotationItems[id] || []; }

function quotationStatusLabel(s) {
  return { draft: 'پیش‌نویس', sent: 'ارسال شده', accepted: 'تأیید شده', rejected: 'رد شده', expired: 'منقضی', converted: 'تبدیل شده' }[s] || s;
}
function quotationStatusClass(s) {
  return { draft: 'draft', sent: 'sent', accepted: 'accepted', rejected: 'rejected', expired: 'expired', converted: 'converted' }[s] || 'draft';
}
function quotationStatusIcon(s) {
  return { draft: 'ph-pencil', sent: 'ph-paper-plane', accepted: 'ph-check-circle', rejected: 'ph-x-circle', expired: 'ph-clock', converted: 'ph-receipt' }[s] || 'ph-pencil';
}

function renderQuotations() {
  const box = $('#quotationsList');
  if (!box) return;

  let filtered = state.quotations.filter(q => q.status !== 'converted');
  if (state.quotationFilter !== 'all') {
    filtered = filtered.filter(q => q.status === state.quotationFilter);
  }
  const s = (state.invoiceSearch || '').trim();
  if (s) {
    filtered = filtered.filter(q =>
      (q.customer_name || '').includes(s) || String(q.no || '').includes(s)
    );
  }
  filtered.sort((a, b) => (b.date_iso || '').localeCompare(a.date_iso || ''));

  if (!filtered.length) {
    box.innerHTML = `<div class="empty-state">
      <i class="ph ${s || state.quotationFilter !== 'all' ? 'ph-magnifying-glass' : 'ph-file-text'}"></i>
      ${s || state.quotationFilter !== 'all' ? 'چیزی پیدا نشد' : 'هنوز پیش‌فاکتوری ثبت نشده'}
    </div>`;
    return;
  }

  box.innerHTML = filtered.map(q => {
    const items = quotationItemsOf(q.id);
    const pendingBadge = q._pending ? '<span class="item-pending"><i class="ph ph-hourglass"></i></span>' : '';
    const statusClass = quotationStatusClass(q.status);
    const statusLabel = quotationStatusLabel(q.status);
    const statusIcon = quotationStatusIcon(q.status);

    // وضعیت انقضا
    let expiryBadge = '';
    if (q.expires_at && q.status !== 'converted') {
      const days = Math.round((new Date(q.expires_at) - new Date()) / 86400000);
      if (days < 0) expiryBadge = `<span class="inv-badge expired">منقضی</span>`;
      else if (days === 0) expiryBadge = `<span class="inv-badge soon">امروز</span>`;
      else if (days <= 3) expiryBadge = `<span class="inv-badge soon">${faNum(days)} روز مانده</span>`;
    }

    return `<div class="invoice-card quotation-card" data-qid="${q.id}">
        <div class="invoice-card-head">
          <div>
            <div class="invoice-card-no">QT-${faNum(q.no)} ${pendingBadge}</div>
            <div class="invoice-card-customer">${esc(q.customer_name || '—')}</div>
          </div>
          <div class="invoice-card-amount">
            <div class="invoice-card-price">${faNum(q.final)}</div>
            <div style="font-size:10px;color:var(--muted);text-align:left">تومان</div>
          </div>
        </div>
        <div class="invoice-card-meta">
          <span class="inv-badge ${statusClass}"><i class="ph ${statusIcon}"></i> ${statusLabel}</span>
          <span class="inv-badge" style="background:rgba(107,114,128,.1);color:var(--muted-dark)">
            <i class="ph ph-calendar"></i> ${q.date_fa || toFa(q.date_iso)}
          </span>
          <span class="inv-badge" style="background:rgba(107,114,128,.1);color:var(--muted-dark)">
            <i class="ph ph-list"></i> ${faNum(items.length)} قلم
          </span>
          ${expiryBadge}
        </div>
      </div>`;
  }).join('');

  box.onclick = (e) => {
    const card = e.target.closest('[data-qid]');
    if (card) showQuotation(card.dataset.qid);
  };
}

// ─── ساخت پیش‌فاکتور جدید ───
function startNewQuotation(preCustomerId = null) {
  state.quotationDraft = {
    customer_id: preCustomerId,
    customer: preCustomerId ? (state.customers.find(x => x.id === preCustomerId)?.name || '') : '',
    items: [],
    discount_amount: 0,
    expires_at: null,
    notes: '',
    status: 'draft'
  };
  openQuotationBuilder();
}

function openQuotationBuilder() {
  const d = state.quotationDraft;
  if (!d) return;

  const html = `
    <div class="inv-section" style="border-inline-start:3px solid #f97316">
      <div class="inv-section-title" style="color:#ea580c"><i class="ph ph-file-text"></i> پیش‌فاکتور</div>
      <div class="form-group">
        <label>مشتری</label>
        <input type="hidden" id="qCustomerId" value="${d.customer_id || ''}">
        <div class="prod-picker">
          <button type="button" id="qCustDisplay" class="prod-picker-display">
            ${d.customer_id ? esc(d.customer) + ' <i class="ph ph-caret-down pp-chevron"></i>' : '<span class="pp-placeholder">انتخاب مشتری</span> <i class="ph ph-caret-down pp-chevron"></i>'}
          </button>
        </div>
      </div>
    </div>

    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-list"></i> اقلام</div>
      <div id="qItems"></div>
      <button type="button" id="qAddItemBtn" class="btn-secondary" style="margin-top:8px">
        <i class="ph ph-plus"></i> افزودن کالا
      </button>
    </div>

    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-coins"></i> جمع</div>
      <div class="inv-totals" style="background:transparent;padding:0">
        <div class="inv-totals-row"><span>جمع کالاها</span><b id="qSum">۰ ت</b></div>
        <div class="inv-totals-row">
          <span>تخفیف کل</span>
          <input id="qDiscount" type="text" inputmode="decimal" value="${d.discount_amount || 0}">
        </div>
        <div class="inv-totals-row final"><span>مبلغ نهایی</span><b id="qFinal">۰ ت</b></div>
      </div>
    </div>

    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-calendar-check"></i> مهلت اعتبار</div>
      <div class="form-group" style="margin-bottom:8px">
        <input id="qExpires" class="form-input" type="text" value="${d.expires_at || ''}" placeholder="YYYY-MM-DD (خالی = بدون انقضا)" data-jalali-picker readonly>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="filter-tab" data-qexp="0">بدون انقضا</button>
        <button type="button" class="filter-tab" data-qexp="3">۳ روز</button>
        <button type="button" class="filter-tab" data-qexp="7">۱ هفته</button>
        <button type="button" class="filter-tab" data-qexp="30">۱ ماه</button>
      </div>
    </div>

    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-note"></i> یادداشت</div>
      <input id="qNotes" class="form-input" type="text" value="${esc(d.notes || '')}" placeholder="اختیاری">
    </div>

    <button id="qSaveBtn" class="btn-save" style="background:linear-gradient(135deg,#f97316,#ea580c)">
      <i class="ph ph-floppy-disk"></i> ذخیره پیش‌فاکتور
    </button>
    <button id="qCancelBtn" class="btn-secondary">
      <i class="ph ph-x"></i> انصراف
    </button>`;

  openModal('پیش‌فاکتور جدید', html);

  $('#qCustDisplay').addEventListener('click', () => {
    openCustomerPicker((cust) => {
      state.quotationDraft.customer_id = cust.id;
      state.quotationDraft.customer = cust.name;
      $('#qCustomerId').value = cust.id;
      $('#qCustDisplay').innerHTML = esc(cust.name) + ' <i class="ph ph-caret-down pp-chevron"></i>';
    });
  });

  $('#qAddItemBtn').addEventListener('click', () => {
    openProductPicker('qNewProduct', (prod) => {
      const existing = state.quotationDraft.items.find(it => it.product_id === prod.id);
      if (existing) { toast('این کالا قبلاً اضافه شده'); return; }
      state.quotationDraft.items.push({
        id: newId(),
        product_id: prod.id,
        product_name: prod.name,
        unit: prod.unit,
        piece_qty: 1,
        piece_price: prod.sale_price || 0,
        discount_amount: 0,
        total_before_discount: 0,
        final_total: 0,
        total: 0
      });
      renderQuotationItems();
      recalcQuotationTotals();
    });
  });

  $('#qDiscount').addEventListener('input', () => {
    state.quotationDraft.discount_amount = parseNum($('#qDiscount').value);
    recalcQuotationTotals();
  });

  $$('[data-qexp]').forEach(b => {
    b.addEventListener('click', () => {
      const days = Number(b.dataset.qexp);
      if (days === 0) { $('#qExpires').value = ''; state.quotationDraft.expires_at = null; }
      else {
        const dt = new Date();
        dt.setDate(dt.getDate() + days);
        const iso = dt.toISOString().slice(0, 10);
        $('#qExpires').value = iso;
        state.quotationDraft.expires_at = iso;
      }
    });
  });

  $('#qExpires').addEventListener('input', (e) => {
    state.quotationDraft.expires_at = e.target.value.trim() || null;
  });

  $('#qNotes').addEventListener('input', (e) => {
    state.quotationDraft.notes = e.target.value;
  });

  $('#qSaveBtn').addEventListener('click', saveQuotation);
  $('#qCancelBtn').addEventListener('click', () => {
    if (state.quotationDraft.items.length && !confirm('پیش‌فاکتور ذخیره نشده. انصراف بدهم؟')) return;
    state.quotationDraft = null;
    closeModal();
  });

  renderQuotationItems();
  recalcQuotationTotals();
}

function renderQuotationItems() {
  const box = $('#qItems');
  if (!box) return;
  const d = state.quotationDraft;
  if (!d.items.length) {
    box.innerHTML = '<div class="empty-state" style="padding:20px;font-size:12.5px"><i class="ph ph-package"></i>هنوز کالایی اضافه نشده</div>';
    return;
  }
  box.innerHTML = d.items.map((it, idx) => `
    <div class="inv-item" data-idx="${idx}">
      <div class="inv-item-head">
        <div class="inv-item-name">${esc(it.product_name)} ${it.unit ? '<span style="font-size:10.5px;color:var(--muted);font-weight:600">(' + esc(it.unit) + ')</span>' : ''}</div>
        <button type="button" class="inv-item-del" data-del="${idx}"><i class="ph ph-trash"></i></button>
      </div>
      <div class="inv-item-fields">
        <div><label>تعداد</label>
          <input type="text" inputmode="decimal" class="qi-qty" data-idx="${idx}" value="${it.piece_qty}"></div>
        <div><label>قیمت</label>
          <input type="text" inputmode="decimal" class="qi-price" data-idx="${idx}" value="${it.piece_price}"></div>
        <div><label>تخفیف</label>
          <input type="text" inputmode="decimal" class="qi-disc" data-idx="${idx}" value="${it.discount_amount}"></div>
      </div>
      <div class="inv-item-total">
        <span>جمع این قلم</span>
        <b>${faNum(it.final_total || 0)} ت</b>
      </div>
    </div>`).join('');

  $$('#qItems .qi-qty').forEach(inp => inp.addEventListener('input', () => {
    d.items[Number(inp.dataset.idx)].piece_qty = parseNum(inp.value);
    recalcQuotationLine(Number(inp.dataset.idx));
  }));
  $$('#qItems .qi-price').forEach(inp => inp.addEventListener('input', () => {
    d.items[Number(inp.dataset.idx)].piece_price = parseNum(inp.value);
    recalcQuotationLine(Number(inp.dataset.idx));
  }));
  $$('#qItems .qi-disc').forEach(inp => inp.addEventListener('input', () => {
    d.items[Number(inp.dataset.idx)].discount_amount = parseNum(inp.value);
    recalcQuotationLine(Number(inp.dataset.idx));
  }));
  $$('#qItems .inv-item-del').forEach(btn => btn.addEventListener('click', () => {
    d.items.splice(Number(btn.dataset.del), 1);
    renderQuotationItems();
    recalcQuotationTotals();
  }));
}

function recalcQuotationLine(idx) {
  const d = state.quotationDraft;
  const it = d.items[idx];
  if (!it) return;
  const before = (Number(it.piece_qty) || 0) * (Number(it.piece_price) || 0);
  const final = Math.max(0, before - (Number(it.discount_amount) || 0));
  it.total_before_discount = before;
  it.final_total = final;
  it.total = final;
  const card = document.querySelector(`#qItems .inv-item[data-idx="${idx}"]`);
  if (card) {
    const tEl = card.querySelector('.inv-item-total b');
    if (tEl) tEl.textContent = faNum(final) + ' ت';
  }
  recalcQuotationTotals();
}

function recalcQuotationTotals() {
  const d = state.quotationDraft;
  if (!d) return;
  const sum = d.items.reduce((s, it) => s + (Number(it.final_total) || 0), 0);
  const discount = Number(d.discount_amount) || 0;
  const final = Math.max(0, sum - discount);
  const sumEl = $('#qSum');
  const finalEl = $('#qFinal');
  if (sumEl) sumEl.textContent = faNum(sum) + ' ت';
  if (finalEl) finalEl.textContent = faNum(final) + ' ت';
}

async function saveQuotation() {
  const d = state.quotationDraft;
  if (!d) return;
  if (!d.customer_id) { toast('مشتری را انتخاب کن'); return; }
  if (!d.items.length) { toast('حداقل یک کالا اضافه کن'); return; }

  const btn = $('#qSaveBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="ph ph-hourglass"></i> ذخیره...';

  const sum = d.items.reduce((s, it) => s + (Number(it.final_total) || 0), 0);
  const discount = Number(d.discount_amount) || 0;
  const final = Math.max(0, sum - discount);
  const quotationId = newId();
  const quotationNo = nextQuotationNo();
  const now = new Date();

  const quotation = {
    id: quotationId,
    no: quotationNo,
    customer_id: d.customer_id,
    customer_name: d.customer,
    sum, discount, final,
    status: d.status || 'draft',
    expires_at: d.expires_at,
    notes: d.notes,
    created_by: state.user?.id || null,
    date_fa: now.toLocaleDateString('fa-IR'),
    date_iso: todayISO()
  };

  const items = d.items.map(it => ({
    id: it.id, quotation_id: quotationId,
    product_id: it.product_id, product_name: it.product_name,
    unit: it.unit, qty: Number(it.piece_qty) || 0,
    piece_price: Number(it.piece_price) || 0,
    discount_amount: Number(it.discount_amount) || 0,
    total_before_discount: Number(it.total_before_discount) || 0,
    final_total: Number(it.final_total) || 0
  }));

  const res = await pushOp({
    type: 'quotation_upsert',
    payload: { quotation, items }
  });

  if (res.error) {
    toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || 'ذخیره نشد'), 'error');
    btn.disabled = false;
    btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ذخیره پیش‌فاکتور';
    return;
  }

  state.quotationDraft = null;
  closeModal();
  toast('<i class="ph ph-check-circle"></i> پیش‌فاکتور QT-' + faNum(quotationNo) + ' ثبت شد', 'success');
  setTimeout(() => showQuotation(quotationId), 300);
}

// ─── نمایش پیش‌فاکتور ───
function showQuotation(qId) {
  const q = state.quotations.find(x => x.id === qId);
  if (!q) { toast('پیش‌فاکتور پیدا نشد'); return; }
  const items = quotationItemsOf(q.id);
  const cust = state.customers.find(c => c.id === q.customer_id);

  const rows = items.map((it, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${esc(it.product_name)}</td>
      <td>${faNumD(it.qty)} ${esc(it.unit || '')}</td>
      <td>${faNum(it.piece_price)}</td>
      <td>${it.discount_amount > 0 ? faNum(it.discount_amount) : '—'}</td>
      <td>${faNum(it.final_total)}</td>
    </tr>`).join('');

  const viewHtml = `
    <div class="invoice-view quotation-view" id="pdfContent">
      <div class="quotation-badge-top">پیش‌فاکتور</div>
      <div class="invoice-view-header">
        <img src="icons/logo.png" alt="دیارگستر" class="logo-img">
        <h2>دیار گستر</h2>
        <div class="shop-meta">
          توزیع و پخش نایلون دیار گستر<br>
          آدرس: دهگلان بلوار بعثت کوچه هاوین ۵<br>
          شماره تماس: ۰۹۱۸۳۸۱۸۰۴۱
        </div>
      </div>
      <div class="invoice-view-meta">
        <span><b>شماره:</b> QT-${faNum(q.no)}</span>
        <span><b>تاریخ:</b> ${esc(q.date_fa || toFa(q.date_iso))}</span>
      </div>
      <div class="invoice-view-meta">
        <span><b>مشتری:</b> ${esc(q.customer_name || '—')}</span>
        <span>${q.expires_at ? '<b>اعتبار تا:</b> ' + toFa(q.expires_at) : ''}</span>
      </div>
      ${cust?.phone ? `<div class="invoice-view-meta"><span><b>تلفن:</b> ${esc(cust.phone)}</span><span></span></div>` : ''}
      <table class="invoice-view-table">
        <thead><tr><th>#</th><th>کالا</th><th>تعداد</th><th>قیمت</th><th>تخفیف</th><th>جمع</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="invoice-view-totals">
        <div><span>جمع کل</span><b>${faNum(q.sum)} ت</b></div>
        ${q.discount > 0 ? `<div><span>تخفیف</span><b>${faNum(q.discount)} ت</b></div>` : ''}
        <div class="final"><span>مبلغ نهایی</span><b>${faNum(q.final)} ت</b></div>
      </div>
      ${q.notes ? `<div style="margin-top:12px;padding:8px 12px;background:#fff7ed;border-radius:8px;font-size:11.5px"><b>یادداشت:</b> ${esc(q.notes)}</div>` : ''}
      <div class="invoice-view-sign">
        <div>امضاء فروشنده</div>
        <div>امضاء خریدار</div>
      </div>
    </div>`;

  const actionHtml = `
    <div class="invoice-actions">
      <button class="primary-btn" id="qPrintBtn" style="background:linear-gradient(135deg,#f97316,#ea580c)"><i class="ph ph-printer"></i> چاپ</button>
      <button class="success-btn" id="qConvertBtn"><i class="ph ph-receipt"></i> تبدیل به فاکتور</button>
      <button class="ghost-btn" id="qEditBtn"><i class="ph ph-pencil"></i> ویرایش</button>
      <button class="ghost-btn" id="qStatusBtn"><i class="ph ph-flag"></i> تغییر وضعیت</button>
      <button class="danger-btn" id="qDeleteBtn"><i class="ph ph-trash"></i> حذف</button>
    </div>`;

  openModal('QT-' + faNum(q.no), viewHtml + actionHtml);

  $('#qPrintBtn').addEventListener('click', () => {
    const src = document.getElementById('pdfContent');
    const printArea = document.getElementById('printArea');
    if (!src || !printArea) return;
    printArea.innerHTML = '';
    const clone = src.cloneNode(true);
    clone.removeAttribute('id');
    printArea.appendChild(clone);
    printArea.style.display = 'block';
    setTimeout(() => {
      window.print();
      setTimeout(() => { printArea.style.display = ''; printArea.innerHTML = ''; }, 800);
    }, 300);
  });

  $('#qEditBtn').addEventListener('click', () => {
    closeModal();
    setTimeout(() => {
      state.quotationDraft = {
        editing_id: q.id,
        customer_id: q.customer_id,
        customer: q.customer_name,
        items: JSON.parse(JSON.stringify(items)),
        discount_amount: q.discount,
        expires_at: q.expires_at,
        notes: q.notes,
        status: q.status
      };
      openQuotationBuilder();
    }, 200);
  });

  $('#qStatusBtn').addEventListener('click', () => {
    const statuses = ['draft', 'sent', 'accepted', 'rejected'];
    const current = q.status || 'draft';
    const next = statuses[(statuses.indexOf(current) + 1) % statuses.length];
    if (!confirm(`وضعیت به «${quotationStatusLabel(next)}» تغییر کنه؟`)) return;
    pushOp({
      type: 'quotation_upsert',
      payload: {
        quotation: { ...q, status: next, _existing: true },
        items: null
      }
    }).then(r => {
      if (r.error) { toast('خطا', 'error'); return; }
      toast('وضعیت تغییر کرد', 'success');
      closeModal();
      renderQuotations();
    });
  });

  $('#qConvertBtn').addEventListener('click', () => {
    if (!confirm('این پیش‌فاکتور به فاکتور تبدیل شود؟\n\nموجودی انبار کم می‌شود و بدهی مشتری ثبت می‌شود.')) return;
    convertQuotation(qId);
  });

  $('#qDeleteBtn').addEventListener('click', async () => {
    if (!confirm(`پیش‌فاکتور QT-${faNum(q.no)} حذف شود؟`)) return;
    const res = await pushOp({
      type: 'quotation_delete',
      payload: { id: q.id, customer: q.customer_name }
    });
    if (res.error) { toast('<i class="ph ph-warning"></i> خطا', 'error'); return; }
    toast('<i class="ph ph-check-circle"></i> حذف شد', 'success');
    closeModal();
    renderQuotations();
  });
}

// ─── تبدیل پیش‌فاکتور به فاکتور ───
function convertQuotation(qId) {
  const q = state.quotations.find(x => x.id === qId);
  if (!q) return;
  const items = quotationItemsOf(q.id);

  // فاکتور جدید بساز با پیش‌فاکتور
  const warehouseId = state.warehouses[0]?.id || null;
  state.invDraft = {
    type: 'sale',
    customer_id: q.customer_id,
    customer: q.customer_name,
    warehouse_id: warehouseId,
    items: items.map(it => ({
      id: newId(),
      product_id: it.product_id,
      product_name: it.product_name,
      unit: it.unit,
      piece_qty: it.qty,
      piece_price: it.piece_price,
      discount_amount: it.discount_amount,
      total_before_discount: it.total_before_discount,
      final_total: it.final_total,
      total: it.final_total
    })),
    discount_amount: q.discount || 0,
    tax: 0,
    payment_type: 'cash',
    paid_amount: 0,
    notes: 'تبدیل از QT-' + q.no,
    due_date: null,
    _from_quotation: q.id
  };

  closeModal();
  setTimeout(() => openInvoiceBuilder(), 250);
  toast('<i class="ph ph-info"></i> فرم فاکتور با اقلام پیش‌فاکتور آماده شد', 'success');
}

function startQuickInvoice() {
  const html = `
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
  `;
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

function startNewInvoice(preCustomerId = null) {
  state.invDraft = {
    type: 'sale',
    customer_id: preCustomerId,
    customer: preCustomerId ? (state.customers.find(x => x.id === preCustomerId)?.name || '') : '',
    warehouse_id: state.warehouses[0]?.id || null,
    items: [],
    discount_amount: 0,
    tax: 0,
    payment_type: 'cash',
    paid_amount: 0,
    notes: '',
    due_date: null
  };
  openInvoiceBuilder();
}
$('#newInvoiceBtn')?.addEventListener('click', () => startNewInvoice());
$('#quickInvoiceBtn')?.addEventListener('click', () => startQuickInvoice());
window.__quickInvoiceStep2 = true;

function openInvoiceBuilder() {
  const d = state.invDraft;
  if (!d) return;
  const whOpts = state.warehouses.map(w =>
    `<option value="${w.id}" ${d.warehouse_id === w.id ? 'selected' : ''}>${esc(w.name)}</option>`).join('');
  const html = `
    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-user"></i> مشتری</div>
      ${d._isQuick
        ? `<div style="padding:12px;background:rgba(251,191,36,.08);border-radius:12px;border:1.5px solid rgba(251,191,36,.3)">
            <div style="font-size:11.5px;color:#92400e;font-weight:800;margin-bottom:4px">⚡ مشتری یکبار مصرف</div>
            <div style="font-weight:800;font-size:14px">${esc(d._quickCustomer.name)}</div>
            ${d._quickCustomer.phone ? '<div style="font-size:12px;color:var(--muted);margin-top:2px">📞 ' + esc(d._quickCustomer.phone) + '</div>' : ''}
            ${d._quickCustomer.city ? '<div style="font-size:12px;color:var(--muted)">🏙️ ' + esc(d._quickCustomer.city) + '</div>' : ''}
          </div>`
        : `<input type="hidden" id="invCustomerId" value="${d.customer_id || ''}">
          <div class="prod-picker">
            <button type="button" id="invCustDisplay" class="prod-picker-display">
              ${d.customer_id ? esc(d.customer) + ' <i class="ph ph-caret-down pp-chevron"></i>' : '<span class="pp-placeholder">انتخاب مشتری</span> <i class="ph ph-caret-down pp-chevron"></i>'}
            </button>
          </div>`}
    </div>
    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-warehouse"></i> انبار</div>
      <select id="invWarehouse" class="form-input">${whOpts}</select>
    </div>
    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-list"></i> اقلام فاکتور</div>
      <div id="invItems"></div>
      <button type="button" id="invAddItemBtn" class="btn-secondary" style="margin-top:8px">
        <i class="ph ph-plus"></i> افزودن کالا
      </button>
    </div>
    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-coins"></i> جمع فاکتور</div>
      <div class="inv-totals" style="background:transparent;padding:0">
        <div class="inv-totals-row"><span>جمع کالاها</span><b id="invSum">۰ ت</b></div>
        <div class="inv-totals-row">
          <span>تخفیف کل فاکتور</span>
          <input id="invDiscount" type="text" inputmode="decimal" value="${d.discount_amount || 0}">
        </div>
        <div class="inv-totals-row final"><span>مبلغ نهایی</span><b id="invFinal">۰ ت</b></div>
      </div>
    </div>
    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-money"></i> نحوه پرداخت</div>
      <div class="payment-type-switch" id="invPaymentTypes">
        ${PAYMENT_TYPES.map(p => `
          <button type="button" data-pt="${p.value}" class="${d.payment_type === p.value ? 'active' : ''}">
            <i class="ph ${p.icon}"></i>
            ${p.label}
          </button>`).join('')}
      </div>
      <div id="invPaymentDetails"></div>
    </div>
    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-note"></i> یادداشت</div>
      <input id="invNotes" class="form-input" type="text" value="${esc(d.notes || '')}" placeholder="اختیاری">
    </div>
    <button id="invSaveBtn" class="btn-save">
      <i class="ph ph-floppy-disk"></i> ذخیره فاکتور
    </button>
    <button id="invCancelBtn" class="btn-secondary">
      <i class="ph ph-x"></i> انصراف
    </button>`;
  openModal('فاکتور جدید', html);

  if (!d._isQuick) {
    $('#invCustDisplay')?.addEventListener('click', () => {
      openCustomerPicker((cust) => {
        state.invDraft.customer_id = cust.id;
        state.invDraft.customer = cust.name;
        $('#invCustomerId').value = cust.id;
        $('#invCustDisplay').innerHTML = `${esc(cust.name)} <i class="ph ph-caret-down pp-chevron"></i>`;
      });
    });
  }
  $('#invWarehouse').addEventListener('change', (e) => {
    state.invDraft.warehouse_id = e.target.value;
  });
  $('#invAddItemBtn').addEventListener('click', () => openAddItemToInvoice());
  $('#invDiscount').addEventListener('input', () => {
    state.invDraft.discount_amount = parseNum($('#invDiscount').value);
    recalcInvoiceTotals();
  });
  $$('#invPaymentTypes button').forEach(b => {
    b.addEventListener('click', () => {
      $$('#invPaymentTypes button').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      state.invDraft.payment_type = b.dataset.pt;
      renderPaymentDetails();
      recalcInvoiceTotals();
    });
  });
  $('#invNotes').addEventListener('input', (e) => {
    state.invDraft.notes = e.target.value;
  });
  $('#invSaveBtn').addEventListener('click', saveInvoice);
  $('#invCancelBtn').addEventListener('click', () => {
    if (state.invDraft.items.length && !confirm('فاکتور ذخیره نشده. انصراف بدهم؟')) return;
    state.invDraft = null;
    closeModal();
  });
  renderInvoiceItems();
  renderPaymentDetails();
  recalcInvoiceTotals();
}

function openAddItemToInvoice() {
  openProductPicker('invNewProduct', (prod) => {
    const existing = state.invDraft.items.find(it => it.product_id === prod.id);
    if (existing) { toast('این کالا قبلاً اضافه شده'); return; }
    state.invDraft.items.push({
      id: newId(),
      product_id: prod.id,
      product_name: prod.name,
      unit: prod.unit,
      piece_qty: 1,
      piece_price: prod.sale_price || 0,
      discount_amount: 0,
      total_before_discount: 0,
      final_total: 0,
      total: 0
    });
    renderInvoiceItems();
    recalcInvoiceTotals();
  });
}

function renderInvoiceItems() {
  const box = $('#invItems');
  if (!box) return;
  const d = state.invDraft;
  if (!d.items.length) {
    box.innerHTML = '<div class="empty-state" style="padding:20px;font-size:12.5px"><i class="ph ph-package"></i>هنوز کالایی اضافه نشده</div>';
    return;
  }
  box.innerHTML = d.items.map((it, idx) => {
    return `<div class="inv-item" data-idx="${idx}">
        <div class="inv-item-head">
          <div class="inv-item-name">${esc(it.product_name)} ${it.unit ? '<span style="font-size:10.5px;color:var(--muted);font-weight:600">(' + esc(it.unit) + ')</span>' : ''}</div>
          <button type="button" class="inv-item-del" data-del="${idx}"><i class="ph ph-trash"></i></button>
        </div>
        <div class="inv-item-fields">
          <div><label>تعداد</label>
            <input type="text" inputmode="decimal" class="ii-qty" data-idx="${idx}" value="${it.piece_qty}"></div>
          <div><label>قیمت</label>
            <input type="text" inputmode="decimal" class="ii-price" data-idx="${idx}" value="${it.piece_price}"></div>
          <div><label>تخفیف (تومان)</label>
            <input type="text" inputmode="decimal" class="ii-disc" data-idx="${idx}" value="${it.discount_amount}"></div>
        </div>
        <div class="inv-item-total">
          <span>جمع این قلم</span>
          <b>${faNum(it.final_total || 0)} ت</b>
        </div>
      </div>`;
  }).join('');
  $$('#invItems .ii-qty').forEach(inp => {
    inp.addEventListener('input', () => {
      const idx = Number(inp.dataset.idx);
      d.items[idx].piece_qty = parseNum(inp.value);
      recalcItemLine(idx);
    });
  });
  $$('#invItems .ii-price').forEach(inp => {
    inp.addEventListener('input', () => {
      const idx = Number(inp.dataset.idx);
      d.items[idx].piece_price = parseNum(inp.value);
      recalcItemLine(idx);
    });
  });
  $$('#invItems .ii-disc').forEach(inp => {
    inp.addEventListener('input', () => {
      const idx = Number(inp.dataset.idx);
      d.items[idx].discount_amount = parseNum(inp.value);
      recalcItemLine(idx);
    });
  });
  $$('#invItems .inv-item-del').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.del);
      d.items.splice(idx, 1);
      renderInvoiceItems();
      recalcInvoiceTotals();
    });
  });
}

function recalcItemLine(idx) {
  const d = state.invDraft;
  const it = d.items[idx];
  if (!it) return;
  const qty = Number(it.piece_qty) || 0;
  const price = Number(it.piece_price) || 0;
  const disc = Number(it.discount_amount) || 0;
  const before = qty * price;
  const final = Math.max(0, before - disc);
  it.total_before_discount = before;
  it.final_total = final;
  it.total = final;
  const card = $(`#invItems .inv-item[data-idx="${idx}"]`);
  if (card) {
    const tEl = card.querySelector('.inv-item-total b');
    if (tEl) tEl.textContent = faNum(final) + ' ت';
  }
  recalcInvoiceTotals();
}

function recalcInvoiceTotals() {
  const d = state.invDraft;
  if (!d) return;
  const sum = d.items.reduce((s, it) => s + (Number(it.final_total) || 0), 0);
  const discount = Number(d.discount_amount) || 0;
  const final = Math.max(0, sum - discount);
  const sumEl = $('#invSum');
  const finalEl = $('#invFinal');
  if (sumEl) sumEl.textContent = faNum(sum) + ' ت';
  if (finalEl) finalEl.textContent = faNum(final) + ' ت';
}

function renderPaymentDetails() {
  const box = $('#invPaymentDetails');
  if (!box) return;
  const d = state.invDraft;
  const final = Math.max(0, d.items.reduce((s, it) => s + (Number(it.final_total) || 0), 0) - (Number(d.discount_amount) || 0));
  if (d.payment_type === 'cash') {
    box.innerHTML = `<div style="padding:10px 12px;background:rgba(5,150,105,.06);border-radius:10px;font-size:12.5px;color:var(--success);font-weight:700;display:flex;gap:6px;align-items:center"><i class="ph ph-check-circle"></i> پرداخت کامل نقد</div>`;
    d.paid_amount = final;
  }
  else if (d.payment_type === 'credit') {
    box.innerHTML = `
      <div class="form-group" style="margin-top:10px">
        <label>مهلت پرداخت</label>
        <select id="invDueDays" class="form-input">
          <option value="3">۳ روز</option>
          <option value="7" selected>۱ هفته</option>
          <option value="14">۲ هفته</option>
          <option value="30">۱ ماه</option>
        </select>
      </div>
      <div style="padding:10px 12px;background:rgba(220,38,38,.06);border-radius:10px;font-size:12.5px;color:var(--danger);font-weight:700;display:flex;gap:6px;align-items:center;margin-top:8px"><i class="ph ph-hourglass"></i> بدهکاری — پرداخت نمی‌شه</div>`;
    d.paid_amount = 0;
    setTimeout(() => {
      const sel = $('#invDueDays');
      if (sel) sel.addEventListener('change', () => {
        const days = Number(sel.value) || 7;
        const dt = new Date();
        dt.setDate(dt.getDate() + days);
        d.due_date = dt.toISOString().slice(0, 10);
      });
      const dt = new Date();
      dt.setDate(dt.getDate() + 7);
      d.due_date = dt.toISOString().slice(0, 10);
    }, 10);
  }
  else if (d.payment_type === 'check') {
    box.innerHTML = `
      <div class="form-group" style="margin-top:10px"><label>شماره چک</label>
        <input id="invCheckNo" class="form-input" type="text" placeholder="مثلاً ۱۲۳۴۵۶"></div>
      <div class="form-group"><label>تاریخ سررسید</label>
        <input id="invCheckDate" class="form-input" type="text" placeholder="YYYY-MM-DD" data-jalali-picker readonly></div>
      <div style="padding:10px 12px;background:rgba(217,119,6,.06);border-radius:10px;font-size:12.5px;color:var(--warn);font-weight:700;display:flex;gap:6px;align-items:center"><i class="ph ph-note"></i> چک — پرداخت با چک</div>`;
    d.paid_amount = 0;
    setTimeout(() => {
      const inp = $('#invCheckDate');
      if (inp) {
        const dt = new Date();
        dt.setDate(dt.getDate() + 30);
        inp.value = dt.toISOString().slice(0, 10);
        d.due_date = inp.value;
        inp.addEventListener('input', () => { d.due_date = inp.value; });
      }
    }, 10);
  }
  else if (d.payment_type === 'mixed') {
    box.innerHTML = `
      <div class="form-group" style="margin-top:10px"><label>مبلغ پرداختی (نقد)</label>
        <input id="invMixedPaid" class="form-input" type="text" inputmode="decimal" value="0"></div>
      <div class="form-group"><label>مهلت باقی‌مانده</label>
        <select id="invMixedDue" class="form-input">
          <option value="7" selected>۱ هفته</option>
          <option value="14">۲ هفته</option>
          <option value="30">۱ ماه</option>
        </select></div>
      <div id="invMixedRemain" style="padding:10px 12px;background:rgba(139,92,246,.06);border-radius:10px;font-size:12.5px;color:#6d28d9;font-weight:700;display:flex;gap:6px;align-items:center;margin-top:8px"><i class="ph ph-split-horizontal"></i> مانده: ${faNum(final)} ت</div>`;
    d.paid_amount = 0;
    setTimeout(() => {
      const inp = $('#invMixedPaid');
      const rem = $('#invMixedRemain');
      const upd = () => {
        const paid = parseNum(inp.value);
        d.paid_amount = paid;
        rem.innerHTML = `<i class="ph ph-split-horizontal"></i> مانده: ${faNum(Math.max(0, final - paid))} ت`;
      };
      inp.addEventListener('input', upd);
      const dueSel = $('#invMixedDue');
      dueSel.addEventListener('change', () => {
        const dt = new Date();
        dt.setDate(dt.getDate() + (Number(dueSel.value) || 7));
        d.due_date = dt.toISOString().slice(0, 10);
      });
      const dt = new Date();
      dt.setDate(dt.getDate() + 7);
      d.due_date = dt.toISOString().slice(0, 10);
    }, 10);
  }
}

async function saveInvoice() {
  const d = state.invDraft;
  if (!d) return;
  if (!d._isQuick && !d.customer_id) { toast('مشتری را انتخاب کن'); return; }
  if (d._isQuick && !d._quickCustomer) { toast('اطلاعات مشتری سریع ناقص است'); return; }
  if (!d.warehouse_id) { toast('انبار را انتخاب کن'); return; }
  if (!d.items.length) { toast('حداقل یک کالا اضافه کن'); return; }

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
  }

  for (const it of d.items) {
    const p = state.products.find(x => x.id === it.product_id);
    if (!p) continue;
    const current = stockInWh(it.product_id, d.warehouse_id);
    if (d.type === 'sale' && (Number(it.piece_qty) || 0) > current) {
      toast(`<i class="ph ph-warning"></i> موجودی «${p.name}» کافی نیست — موجودی: ${smartQty(current, p.unit)}`, 'error');
      return;
    }
  }

  if (d.type === 'sale' && d.payment_type !== 'cash') {
    const cust = state.customers.find(x => x.id === d.customer_id);
    if (cust && cust.credit_limit > 0) {
      const bal = customerBalance(cust.id);
      const sum = d.items.reduce((s, it) => s + (Number(it.final_total) || 0), 0);
      const final = Math.max(0, sum - (Number(d.discount_amount) || 0));
      if (bal.balance + final > cust.credit_limit) {
        const ok = confirm(
          `⚠️ این مشتری از سقف اعتبار عبور می‌کنه.\n\n` +
          `بدهی فعلی: ${faNum(bal.balance)} ت\n` +
          `سقف: ${faNum(cust.credit_limit)} ت\n` +
          `این فاکتور: ${faNum(final)} ت\n\n` +
          `باز ثبت کنم؟`
        );
        if (!ok) return;
      }
    }
  }

  const btn = $('#invSaveBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="ph ph-hourglass"></i> ذخیره...';

  const sum = d.items.reduce((s, it) => s + (Number(it.final_total) || 0), 0);
  const discount = Number(d.discount_amount) || 0;
  const final = Math.max(0, sum - discount);
  const invoiceId = newId();
  const invoiceNo = nextInvoiceNo();
  const now = new Date();
  const dateFa = now.toLocaleDateString('fa-IR');

  const invoice = {
    id: invoiceId, no: invoiceNo, type: d.type,
    customer_id: d.customer_id,
    customer_name: d.customer,
    warehouse_id: d.warehouse_id,
    date_fa: dateFa, date_iso: todayISO(),
    sum, discount, tax: 0, final,
    paid_amount: Number(d.paid_amount) || 0,
    payment_type: d.payment_type,
    cash_discount_amount: 0,
    due_date: d.due_date,
    status: 'issued',
    note: d.notes,
    created_by: state.user?.id || null
  };

  const items = d.items.map(it => ({
    id: it.id, invoice_id: invoiceId,
    product_id: it.product_id,
    product_name: it.product_name,
    unit: it.unit,
    qty: Number(it.piece_qty) || 0,
    carton_qty: 0, carton_price: 0,
    piece_qty: Number(it.piece_qty) || 0,
    piece_price: Number(it.piece_price) || 0,
    price: Number(it.piece_price) || 0,
    total: Number(it.final_total) || 0,
    discount_percent: 0,
    discount_amount: Number(it.discount_amount) || 0,
    total_before_discount: Number(it.total_before_discount) || 0,
    final_total: Number(it.final_total) || 0
  }));

  const stockOps = items.map(it => ({
    product_id: it.product_id,
    warehouse_id: d.warehouse_id,
    delta: d.type === 'sale' ? -it.qty : it.qty
  }));

  const res = await pushOp({
    type: 'invoice_upsert',
    payload: { invoice, items },
    stockOps
  });
  // اگه از پیش‌فاکتور اومده، وضعیتش رو converted کن
  if (d._from_quotation) {
    const srcQ = state.quotations.find(x => x.id === d._from_quotation);
    if (srcQ) {
      await pushOp({
        type: 'quotation_upsert',
        payload: {
          quotation: {
            ...srcQ,
            status: 'converted',
            converted_invoice_id: invoiceId,
            converted_at: new Date().toISOString(),
            _existing: true
          },
          items: null
        }
      });
    }
  }

  if (res.error) {
    toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || 'ذخیره نشد'), 'error');
    btn.disabled = false;
    btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ذخیره فاکتور';
    return;
  }
  // اگه از پیش‌فاکتور اومده، وضعیتش رو converted کن
state.invDraft = null;
  closeModal();
  toast('<i class="ph ph-check-circle"></i> ' + (res.queued ? 'آفلاین — بعداً سینک می‌شه' : `فاکتور #${faNum(invoiceNo)} ثبت شد`), 'success');
  setTimeout(() => showInvoice(invoiceId), 300);
}

function showInvoice(invoiceId) {
  const inv = state.invoices.find(x => x.id === invoiceId);
  if (!inv) { toast('فاکتور پیدا نشد'); return; }
  const items = invoiceItemsOf(inv.id);
  const cust = state.customers.find(c => c.id === inv.customer_id);
  const wh = state.warehouses.find(w => w.id === inv.warehouse_id);

  const rows = items.map((it, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${esc(it.product_name)}</td>
      <td>${faNumD(it.qty)} ${esc(it.unit || '')}</td>
      <td>${faNum(it.piece_price || it.price || 0)}</td>
      <td>${it.discount_amount > 0 ? faNum(it.discount_amount) : '—'}</td>
      <td>${faNum(it.final_total || it.total || 0)}</td>
    </tr>`).join('');

      const qrText = `INV-${inv.no}-${inv.final}`;


  // ✅ محاسبه بدهی مشتری برای چاپ
  let debtHtml = '';
  if (inv.type === 'sale' && inv.customer_id) {
    const bal = customerBalance(inv.customer_id);
    const prevDebt = bal.balance - (Number(inv.final) || 0);
    const totalDebt = bal.balance;
    if (prevDebt > 0 || totalDebt > 0) {
      debtHtml = `
        <div style="margin-top:14px;padding:10px 12px;background:rgba(79,70,229,.06);border-radius:8px;border:1px solid rgba(79,70,229,.15);font-size:11.5px;direction:rtl;text-align:right">
          <div style="font-weight:800;margin-bottom:6px;color:#1e293b"><i class="ph ph-chart-bar"></i> وضعیت حساب مشتری</div>
          <div style="display:flex;justify-content:space-between;margin-bottom:3px"><span>بدهی قبلی:</span><b>${faNum(Math.max(0, prevDebt))} تومان</b></div>
          <div style="display:flex;justify-content:space-between;margin-bottom:3px"><span>مبلغ این فاکتور:</span><b>${faNum(inv.final)} تومان</b></div>
          <div style="display:flex;justify-content:space-between;padding-top:6px;border-top:1px dashed rgba(79,70,229,.2);margin-top:6px"><span style="font-weight:800">بدهی کل:</span><b style="font-size:13px;color:#dc2626">${faNum(Math.max(0, totalDebt))} تومان</b></div>
        </div>`;
    }
  }

  const viewHtml = `
      <div class="invoice-view-header">
        <img src="icons/logo.png" alt="دیارگستر" class="logo-img">
        <h2>دیار گستر</h2>
        <div class="shop-meta">
          توزیع و پخش نایلون دیار گستر<br>
          آدرس: دهگلان بلوار بعثت کوچه هاوین ۵<br>
          شماره تماس: ۰۹۱۸۳۸۱۸۰۴۱
        </div>
      </div>
      <div class="invoice-view-meta">
        <span><b>شماره:</b> ${faNum(inv.no)}</span>
        <span><b>تاریخ:</b> ${esc(inv.date_fa || toFa(inv.date_iso))}</span>
      </div>
      <div class="invoice-view-meta">
        <span><b>مشتری:</b> ${esc(inv.customer_name || '—')}</span>
        <span><b>انبار:</b> ${esc(wh?.name || '—')}</span>
      </div>
      ${cust?.phone ? `<div class="invoice-view-meta"><span><b>تلفن:</b> ${esc(cust.phone)}</span><span></span></div>` : ''}
      <table class="invoice-view-table">
        <thead><tr><th>#</th><th>کالا</th><th>تعداد</th><th>قیمت</th><th>تخفیف</th><th>جمع</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="invoice-view-totals">
        <div><span>جمع کل</span><b>${faNum(inv.sum)} ت</b></div>
        ${inv.discount > 0 ? `<div><span>تخفیف</span><b>${faNum(inv.discount)} ت</b></div>` : ''}
        <div class="final"><span>مبلغ نهایی</span><b>${faNum(inv.final)} ت</b></div>
      </div>
      ${inv.payment_type !== 'cash' ? `
        <div style="margin-top:12px;padding:8px 12px;background:#fef3c7;border-radius:8px;font-size:11.5px;text-align:center">
          <b>نوع:</b> ${paymentTypeLabel(inv.payment_type)}
          ${inv.paid_amount > 0 ? ` • پرداخت: ${faNum(inv.paid_amount)} ت • مانده: ${faNum(inv.final - inv.paid_amount)} ت` : ''}
          ${inv.due_date ? ` • سررسید: ${toFa(inv.due_date)}` : ''}
        </div>` : `
        <div style="margin-top:12px;padding:8px 12px;background:#dcfce7;border-radius:8px;font-size:11.5px;text-align:center">
          <b>✅ پرداخت نقد کامل</b>
        </div>`}
      <div class="invoice-view-qr" id="qrHolder"></div>
      ${debtHtml}
      <div class="invoice-view-sign">
        <div>امضاء فروشنده</div>
        <div>امضاء خریدار</div>
      </div>
    </div>`;

  const actionHtml = `
    <div class="invoice-actions">
      <button class="primary-btn" id="invPrintBtn"><i class="ph ph-printer"></i> چاپ</button>
      <button class="success-btn" id="invPdfBtn"><i class="ph ph-file-pdf"></i> PDF</button>
      <button class="ghost-btn" id="invShareBtn"><i class="ph ph-share-network"></i> اشتراک</button>
      <button class="ghost-btn" id="invWhatsappBtn"><i class="ph ph-whatsapp-logo"></i> واتساپ</button>
      <button class="danger-btn" id="invDeleteBtn"><i class="ph ph-trash"></i> حذف فاکتور</button>
    </div>`;

  openModal(`فاکتور #${faNum(inv.no)}`, viewHtml + actionHtml);

  setTimeout(() => {
    const holder = document.getElementById('qrHolder');
    if (holder && window.QRCode) {
      holder.innerHTML = '';
      try {
        new QRCode(holder, { text: qrText, width: 100, height: 100, colorDark: '#0f0d2e' });
      } catch (e) { console.warn(e); }
    }
  }, 50);

  $('#invPrintBtn').addEventListener('click', () => printInvoiceIframe(inv));
  $('#invPdfBtn').addEventListener('click', async () => {
    const btn = $('#invPdfBtn');
    const originalHTML = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-hourglass"></i> آماده‌سازی...';
    try {
      const blob = await generateInvoicePdfBlob(inv);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${inv.no}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast('<i class="ph ph-check-circle"></i> PDF ذخیره شد', 'success');
    } catch (e) {
      console.error(e);
      toast('<i class="ph ph-warning"></i> خطا: ' + (e.message || 'ناموفق'), 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalHTML;
    }
  });

      $('#invShareBtn').addEventListener('click', async () => {
    const btn = $('#invShareBtn');
    const originalHTML = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-hourglass"></i> آماده‌سازی...';
    try {
      const blob = await generateInvoicePdfBlob(inv);
      const file = new File([blob], `invoice-${inv.no}.pdf`, { type: 'application/pdf' });
      const text = `فاکتور #${faNum(inv.no)}\nمشتری: ${inv.customer_name || '—'}\nمبلغ: ${faNum(inv.final)} تومان`;
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `فاکتور #${faNum(inv.no)}`, text });
        toast('<i class="ph ph-check-circle"></i> ارسال شد', 'success');
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${inv.no}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        toast('<i class="ph ph-info"></i> PDF ذخیره شد', 'success');
      }
    } catch (e) {
      console.error(e);
      if (e.name !== 'AbortError') toast('<i class="ph ph-warning"></i> خطا: ' + (e.message || 'ناموفق'), 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalHTML;
    }
  });

    $('#invWhatsappBtn').addEventListener('click', async () => {
    const btn = $('#invWhatsappBtn');
    const originalHTML = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-hourglass"></i> آماده‌سازی...';
    try {
      const blob = await generateInvoicePdfBlob(inv);
      const file = new File([blob], `invoice-${inv.no}.pdf`, { type: 'application/pdf' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `فاکتور #${faNum(inv.no)}` });
        toast('<i class="ph ph-check-circle"></i> ارسال شد', 'success');
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${inv.no}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        const phone = cust?.phone || '';
        const text = `فاکتور #${faNum(inv.no)}\nتاریخ: ${inv.date_fa}\nمبلغ: ${faNum(inv.final)} تومان${inv.due_date ? '\nسررسید: ' + toFa(inv.due_date) : ''}\nدیار گستر`;
        window.open(phone ? `https://wa.me/${phone.replace(/^0/, '98')}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
        toast('<i class="ph ph-info"></i> PDF ذخیره شد', 'success');
      }
    } catch (e) {
      console.error(e);
      if (e.name !== 'AbortError') toast('<i class="ph ph-warning"></i> خطا: ' + (e.message || 'ناموفق'), 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalHTML;
    }
  });

  $('#invDeleteBtn').addEventListener('click', async () => {
    if (!confirm(`فاکتور #${faNum(inv.no)} حذف شود؟\n\nموجودی کالاها به انبار برمی‌گرده.`)) return;
    const its = invoiceItemsOf(inv.id);
    const stockOps = its.map(it => ({
      product_id: it.product_id,
      warehouse_id: inv.warehouse_id,
      delta: inv.type === 'sale' ? it.qty : -it.qty
    }));
    const res = await pushOp({
      type: 'invoice_delete',
      payload: { id: inv.id, customer: inv.customer_name },
      stockOps
    });
    if (res.error) { toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || 'حذف نشد'), 'error'); return; }
    toast('<i class="ph ph-check-circle"></i> فاکتور حذف شد', 'success');
    closeModal();
    renderInvoices();
    renderProducts();
  });
}

// ============================================================
// کش
// ============================================================
async function applyCache(c) {
  if (!c) return false;
  state.products         = c.products || [];
  state.warehouses       = c.warehouses || [];
  state.stockMap         = c.stockMap || {};
  state.transactions     = c.transactions || [];
  state.transfers        = c.transfers || [];
  state.profilesMap      = c.profilesMap || {};
  state.customers        = c.customers || [];
  state.suppliers        = c.suppliers || [];
  state.supplierProducts = c.supplierProducts || {};
  state.invoices         = c.invoices || [];
  state.invoiceItems     = c.invoiceItems || {};
  state.payments         = c.payments || [];
  state.reminders        = c.reminders || [];
  state.notes            = c.notes || [];
  state.quotations       = c.quotations || [];
  state.quotationItems   = c.quotationItems || {};
  state.lastSyncAt       = c.savedAt || null;
  state.loaded           = true;
  state.cacheLoaded      = true;
  return true;
}
async function saveToCache() {
  await saveCache({
    products: state.products,
    warehouses: state.warehouses,
    stockMap: state.stockMap,
    transactions: state.transactions,
    transfers: state.transfers,
    profilesMap: state.profilesMap,
    customers: state.customers,
    suppliers: state.suppliers,
    supplierProducts: state.supplierProducts,
    openingBalances: state.openingBalances,
    invoices: state.invoices,
    invoiceItems: state.invoiceItems,
    payments: state.payments,
    reminders: state.reminders,
    notes: state.notes,
    quotations: state.quotations,
    quotationItems: state.quotationItems
  });
}
function renderAll() {
  renderDashboard(); renderProducts(); renderCustomers(); renderInvoices();
  if ($('#page-inout')?.classList.contains('active')) renderInOutPage();
}

// ============================================================
// loaders
// ============================================================
async function loadProfile(userId) {
  // ۱. اول از کش محلی بخون
  const cachedProfile = localStorage.getItem('anbar_profile_' + userId);
  if (cachedProfile) {
    try {
      console.log('[profile] بارگذاری از کش محلی');
      return JSON.parse(cachedProfile);
    } catch (e) {
      console.warn('[profile] خطا در خواندن کش:', e);
    }
  }

  // ۲. اگه آفلاین هستیم، به سرور درخواست نده
  if (!state.online) {
    console.log('[profile] آفلاین هستیم — پروفایل کش نیست');
    return null;
  }

  // ۳. اگه آنلاین هستیم، از سرور بگیر
  try {
    const { data, error } = await sb
      .from('profiles')
      .select('id, full_name, role, is_active, access_expires_at')
      .eq('id', userId)
      .single();

    if (error) {
      const isNetErr = error && error.message &&
        /failed to fetch|networkerror|load failed|timeout|aborted|connection/i.test(error.message);
      if (isNetErr) {
        state.online = false;
        updateNetBadge();
        updateOfflineBanner();
        console.log('[profile] خطای شبکه — برگشت به کش');
      }
      return cachedProfile ? JSON.parse(cachedProfile) : null;
    }

    // ذخیره در کش
    if (data) {
      try { localStorage.setItem('anbar_profile_' + userId, JSON.stringify(data)); } catch(e) {}
    }
    return data;

  } catch (err) {
    console.error('[profile] خطا در دریافت از سرور:', err);
    return cachedProfile ? JSON.parse(cachedProfile) : null;
  }
}
async function loadProfilesMap() {
  try {
    const { data, error } = await sb.from('profiles').select('id, full_name');
    if (error) throw error;
    state.profilesMap = {};
    (data || []).forEach(p => { state.profilesMap[p.id] = p.full_name || '—'; });
  } catch (err) {}
}
async function loadWarehouses() {
  try {
    const { data, error } = await sb.from('warehouses').select('*').is('deleted_at', null).order('created_at');
    if (error) throw error;
    state.warehouses = data || [];
  } catch (err) {}
}
// ── loadProducts (فیکس‌شده: کالاهای pending حفظ می‌شن) ──
async function loadProducts() {
  try {
    const { data, error } = await sb.from('products').select('*').is('deleted_at', null).order('created_at', { ascending: false });
    if (error) throw error;
    const serverProducts = data || [];
    // کالاهای pending که هنوز سینک نشدن رو حفظ کن
    const pendingProducts = state.products.filter(
      p => p._pending && !serverProducts.some(sp => sp.id === p.id)
    );
    state.products = [...pendingProducts, ...serverProducts];
  } catch (err) {
    console.warn('loadProducts error:', err);
  }
}
async function loadStockMap() {
  try {
    const { data, error } = await sb.from('product_stocks').select('product_id, warehouse_id, quantity');
    if (error) throw error;
    state.stockMap = {};
    (data || []).forEach(s => {
      if (!state.stockMap[s.product_id]) state.stockMap[s.product_id] = {};
      state.stockMap[s.product_id][s.warehouse_id] = Number(s.quantity) || 0;
    });
  } catch (err) {}
}
async function loadHistory() {
  try {
    const [trx, trf] = await Promise.all([
      sb.from('transactions').select('*').order('created_at', { ascending: false }).limit(100),
      sb.from('transfers').select('*').order('created_at', { ascending: false }).limit(100)
    ]);
    state.transactions = trx.data || [];
    state.transfers = trf.data || [];
  } catch (err) {}
}
async function loadCustomers() {
  try {
    const { data, error } = await sb.from('customers').select('*').is('deleted_at', null).order('created_at', { ascending: false });
    if (error) throw error;
    state.customers = data || [];
  } catch (err) {}
}
async function loadOpeningBalances() {
  try {
    const { data, error } = await sb.from('customer_opening_balances').select('*').order('date', { ascending: false });
    if (error) throw error;
    state.openingBalances = {};
    (data || []).forEach(b => {
      if (!state.openingBalances[b.customer_id]) state.openingBalances[b.customer_id] = [];
      state.openingBalances[b.customer_id].push(b);
    });
  } catch (err) {}
}
async function loadSuppliers() {
  try {
    const { data, error } = await sb.from('suppliers').select('*').is('deleted_at', null).order('created_at', { ascending: false });
    if (error) throw error;
    state.suppliers = data || [];

    const { data: prods, error: pErr } = await sb.from('supplier_products').select('*').is('deleted_at', null);
    if (pErr) throw pErr;
    state.supplierProducts = {};
    (prods || []).forEach(p => {
      if (!state.supplierProducts[p.supplier_id]) state.supplierProducts[p.supplier_id] = [];
      state.supplierProducts[p.supplier_id].push(p);
    });
  } catch (err) {}
}
async function loadInvoices() {
  try {
    const { data, error } = await sb.from('invoices').select('*').order('created_at', { ascending: false }).limit(200);
    if (error) throw error;
    state.invoices = data || [];
  } catch (err) {}
}

async function loadQuotations() {
  try {
    const { data, error } = await sb.from('quotations').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    state.quotations = data || [];
  } catch (err) { console.warn('loadQuotations:', err); }
}

async function loadQuotationItems() {
  try {
    const { data, error } = await sb.from('quotation_items').select('*');
    if (error) throw error;
    state.quotationItems = {};
    (data || []).forEach(it => {
      if (!state.quotationItems[it.quotation_id]) state.quotationItems[it.quotation_id] = [];
      state.quotationItems[it.quotation_id].push(it);
    });
  } catch (err) { console.warn('loadQuotationItems:', err); }
}
async function loadInvoiceItems() {
  try {
    const { data, error } = await sb.from('invoice_items').select('*');
    if (error) throw error;
    state.invoiceItems = {};
    (data || []).forEach(it => {
      if (!state.invoiceItems[it.invoice_id]) state.invoiceItems[it.invoice_id] = [];
      state.invoiceItems[it.invoice_id].push(it);
    });
  } catch (err) {}
}

// ⬇ جدید: فاز ۴.۶
async function loadPayments() {
  try {
    const { data, error } = await sb.from('payments')
      .select('*')
      .order('date_iso', { ascending: false })
      .limit(500);
    if (error) throw error;
    state.payments = data || [];
  } catch (err) {
    console.warn('loadPayments error:', err);
  }
}
async function loadAll() {
  if (!state.online) return;
  await Promise.all([
    loadWarehouses(),
    loadProducts(),
    loadStockMap(),
    loadHistory(),
    loadCustomers(),
    loadOpeningBalances(),
    loadSuppliers(),
    loadInvoices(),
    loadInvoiceItems(),
    loadPayments(),
    loadProfilesMap(),
    loadQuotations(),
    loadQuotationItems(),
  ]);
  state.loaded = true;
  await saveToCache();
}
async function loadReminders() {
  try {
    const { data, error } = await sb.from('reminders')
      .select('*')
      .is('deleted_at', null)
      .order('due_date', { ascending: true });
    if (error) throw error;
    const serverRem = data || [];
    const pendingRem = state.reminders.filter(
      r => r._pending && !serverRem.some(sr => sr.id === r.id)
    );
    state.reminders = [...pendingRem, ...serverRem];
  } catch (err) {
    console.warn('loadReminders error:', err);
  }
}
async function loadNotes() {
  try {
    const { data, error } = await sb.from('notes')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    const serverNotes = data || [];
    const pendingNotes = state.notes.filter(
      n => n._pending && !serverNotes.some(sn => sn.id === n.id)
    );
    state.notes = [...pendingNotes, ...serverNotes];
  } catch (err) {
    console.warn('loadNotes error:', err);
  }
}
// ============================================================
// لاگین
// ============================================================
$('#loginForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#loginEmail').value.trim();
  const password = $('#loginPassword').value;
  const errBox = $('#loginError');
  const btn = $('#loginBtn');
  errBox.hidden = true;
  btn.disabled = true;
  btn.innerHTML = '<i class="ph ph-hourglass"></i> در حال ورود...';
  try {
    // چک آنلاین حذف شد — api.js خودش آفلاین رو مدیریت می‌کنه
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    state.user = data.user;
    
    // ✅ اگه ورود آفلاین بود، مستقیم از کش استفاده کن
    if (data._offline) {
      state.online = false;
      updateNetBadge(); updateOfflineBanner();
      const cachedProfileRaw = localStorage.getItem('anbar_profile_' + data.user.id);
      let cachedProfile = null;
      if (cachedProfileRaw) {
        try { cachedProfile = JSON.parse(cachedProfileRaw); } catch(e) {}
      }
      state.profile = cachedProfile || {
        id: data.user.id,
        full_name: data.user.full_name || 'کاربر',
        role: data.user.role || 'user',
        is_active: 1,
        access_expires_at: null
      };
    } else {
      state.profile = await loadProfile(data.user.id);
      if (!state.profile) throw new Error('پروفایل کاربری پیدا نشد.');
    }
    
    try { localStorage.setItem('anbar_last_user_id', data.user.id); } catch(e) {}
    try { localStorage.setItem('anbar_profile_' + data.user.id, JSON.stringify(state.profile)); } catch(e) {}
    toast('<i class="ph ph-hand-waving"></i> خوش آمدی ' + (state.profile.full_name || ''), 'success');
    showApp();
    if (state.online) {
      flushPending().then(() => loadAll()).catch(() => loadAll());
    }
  } catch (err) {
    errBox.textContent = translateAuthError(err.message || String(err));
    errBox.hidden = false;
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="ph ph-sign-in"></i> ورود';
  }
});
function translateAuthError(msg) {
  if (msg.includes('Invalid login credentials')) return 'ایمیل یا رمز عبور اشتباه است';
  if (msg.includes('Email not confirmed'))       return 'ایمیل شما تأیید نشده';
  if (msg.includes('too many requests'))         return 'تلاش زیاد — چند دقیقه صبر کن';
  if (msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('Load failed') || msg.includes('timeout') || msg.includes('aborted')) {
  return 'اتصال به سرور برقرار نشد. دوباره تلاش کن.';
}
  return 'خطا: ' + msg;
}

// ============================================================
// داشبورد
// ============================================================
function renderTodayTasks() {
  const box = document.getElementById('dashTodayTasks');
  if (!box) return;

  const today = todayISO();
  const tasks = [];

  // ─── ۱. یادآورهای امروز و عقب‌افتاده (تماس‌ها) ───
  const todayReminders = (state.reminders || []).filter(function(r) {
    if (r.status === 'done') return false;
    if (!r.due_date) return false;
    return r.due_date <= today;
  }).sort(function(a, b) {
    return (a.due_date || '').localeCompare(b.due_date || '');
  }).slice(0, 4);

  todayReminders.forEach(function(r) {
    const c = state.customers.find(function(x) { return x.id === r.customer_id; });
    const overdue = r.due_date < today;
    const isCall = r.type === 'call' || r.type === 'followup';
    tasks.push({
      icon: isCall ? 'ph-phone-call' : 'ph-bell',
      color: overdue ? 'var(--danger)' : 'var(--warn)',
      title: (isCall ? '📞 ' : '🔔 ') + (r.title || 'یادآور'),
      sub: (c ? c.name + ' • ' : '') + (overdue ? 'عقب‌افتاده' : 'امروز'),
      action: function() {
        if (c && c.phone) {
          // اگه شماره داره، پیشنهاد تماس
          if (confirm('تماس با ' + c.name + '؟\nشماره: ' + c.phone)) {
            window.location.href = 'tel:' + c.phone;
          }
        } else if (c) {
          openCustomerProfile(c.id);
        } else {
          toast('<i class="ph ph-bell"></i> ' + (r.title || ''));
        }
      }
    });
  });

  // ─── ۲. مشتریان ویزیت امروز (تماس‌ها) ───
  const jsDay = new Date().getDay();
  const todayWeekDay = (jsDay + 1) % 7;

  const visitCustomers = (state.customers || []).filter(function(c) {
    if (c.is_active === false) return false;
    return Number(c.visit_day) === todayWeekDay;
  }).slice(0, 3);

  visitCustomers.forEach(function(c) {
    const parts = [];
    if (c.phone) parts.push('📞 ' + c.phone);
    if (c.city) parts.push(c.city);
    tasks.push({
      icon: 'ph-phone',
      color: 'var(--accent)',
      title: '📍 ' + c.name,
      sub: 'ویزیت امروز' + (parts.length ? ' • ' + parts.join(' • ') : ''),
      action: function() {
        if (c.phone) {
          if (confirm('تماس با ' + c.name + '؟\nشماره: ' + c.phone)) {
            window.location.href = 'tel:' + c.phone;
          }
        } else {
          openCustomerProfile(c.id);
        }
      }
    });
  });

  // ─── ۳. فاکتورهای سررسید (پیگیری مالی) ───
  const dueInvoices = (state.invoices || []).filter(function(inv) {
    if (inv.type !== 'sale') return false;
    if (inv.status !== 'issued') return false;
    if (!inv.due_date) return false;
    const paid = Number(inv.paid_amount) || 0;
    const final = Number(inv.final) || 0;
    if (paid >= final) return false;
    return inv.due_date <= today;
  }).sort(function(a, b) {
    return (a.due_date || '').localeCompare(b.due_date || '');
  }).slice(0, 3);

  dueInvoices.forEach(function(inv) {
    const overdue = inv.due_date < today;
    const remain = (Number(inv.final) || 0) - (Number(inv.paid_amount) || 0);
    const cust = state.customers.find(function(c) { return c.id === inv.customer_id; });
    tasks.push({
      icon: 'ph-receipt',
      color: overdue ? 'var(--danger)' : 'var(--primary)',
      title: '💰 فاکتور #' + faNum(inv.no),
      sub: (inv.customer_name || '—') + ' • مانده: ' + faNum(remain) + ' ت',
      action: function() {
        // اگه مشتری شماره داره، پیشنهاد تماس بده
        if (cust && cust.phone) {
          if (confirm('پیگیری با تماس؟\n' + cust.name + ' — ' + cust.phone)) {
            window.location.href = 'tel:' + cust.phone;
            return;
          }
        }
        showInvoice(inv.id);
      }
    });
  });

  // ─── ۴. کارهای یادداشت (فقط دسته task با تاریخ ≤ امروز) ───
  const taskNotes = (state.notes || []).filter(function(n) {
    if (n.deleted_at) return false;
    if (n.category !== 'task') return false;
    if (!n.due_date) return false;
    return n.due_date <= today;
  }).sort(function(a, b) {
    return (a.due_date || '').localeCompare(b.due_date || '');
  }).slice(0, 4);

  taskNotes.forEach(function(n) {
    const overdue = n.due_date < today;
    tasks.push({
      icon: 'ph-check-square',
      color: overdue ? 'var(--danger)' : 'var(--success)',
      title: (overdue ? '⚠️ ' : '✅ ') + (n.title || 'کار'),
      sub: (overdue ? 'عقب‌افتاده از ' : 'برای ') + toFa(n.due_date) + (n.content ? ' • ' + n.content.slice(0, 40) : ''),
      action: function() {
        openNotesScreen('task');
      }
    });
  });

  // ─── ۵. یادداشت‌های پین‌شده (غیر task) ───
  const pinnedNotes = (state.notes || []).filter(function(n) {
    if (n.deleted_at) return false;
    if (n.category === 'task') return false;
    if (n.category === 'idea') return false;
    return n.is_pinned === 1 || n.is_pinned === true;
  }).slice(0, 3);

  const catColorMap = {
    general: '#6b7280',
    customer: '#3b82f6',
    product: '#8b5cf6'
  };
  const catIconMap = {
    general: 'ph-note',
    customer: 'ph-user',
    product: 'ph-package'
  };

  pinnedNotes.forEach(function(n) {
    const catIcon = catIconMap[n.category] || 'ph-note';
    const catColor = catColorMap[n.category] || 'var(--primary)';
    tasks.push({
      icon: catIcon,
      color: catColor,
      title: '📌 ' + (n.title || 'یادداشت'),
      sub: (n.content || '').slice(0, 60) + ((n.content || '').length > 60 ? '...' : ''),
      action: function() {
        openNotesScreen(n.category);
      }
    });
  });

  // ─── رندر ───
  if (!tasks.length) {
    box.innerHTML = '<div class="empty-state" style="padding:24px;font-size:13px"><i class="ph ph-check-circle" style="color:var(--success);font-size:36px"></i> امروز کار خاصی نداری</div>';
    return;
  }

  box.innerHTML = tasks.map(function(t, i) {
    return '<div class="item item-clickable" data-task-idx="' + i + '">' +
      '<div class="item-row">' +
      '<div style="width:40px;height:40px;border-radius:12px;background:' + t.color + '20;color:' + t.color + ';display:flex;align-items:center;justify-content:center;flex-shrink:0">' +
      '<i class="ph ' + t.icon + '" style="font-size:18px"></i>' +
      '</div>' +
      '<div style="flex:1;min-width:0;margin-inline-start:10px">' +
      '<div class="item-title" style="font-size:14px">' + esc(t.title) + '</div>' +
      '<div class="item-sub">' + esc(t.sub) + '</div>' +
      '</div>' +
      '<i class="ph ph-caret-left" style="color:var(--muted);font-size:16px;flex-shrink:0"></i>' +
      '</div></div>';
  }).join('');

  box.querySelectorAll('[data-task-idx]').forEach(function(el) {
    el.addEventListener('click', function() {
      const idx = Number(el.dataset.taskIdx);
      if (tasks[idx] && tasks[idx].action) tasks[idx].action();
    });
  });
}

function renderDashboard() {
  if (!state.loaded) return;
  const activeProducts = state.products.filter(p => !p.is_archived);
  const totalProducts = activeProducts.length;
  const totalValue = activeProducts.reduce((sum, p) => sum + totalStockOf(p.id) * (Number(p.buy_price) || 0), 0);
  const lowStock = activeProducts.filter(p => totalStockOf(p.id) <= (Number(p.min_stock) || 0));
  const el1 = $('#dashStatProducts'), el2 = $('#dashStatValue'), el3 = $('#dashStatLow'), el4 = $('#dashStatWarehouses');
  if (el1) el1.textContent = faNum(totalProducts);
  if (el2) el2.textContent = faNum(totalValue) + ' ت';
  if (el3) el3.textContent = faNum(lowStock.length);
  if (el4) el4.textContent = faNum(state.warehouses.length);
  const box = $('#dashWarehouses');
  if (box) {
    if (!state.warehouses.length) {
      box.innerHTML = '<div class="empty-state"><i class="ph ph-warehouse"></i>هنوز انباری تعریف نشده</div>';
    } else {
      box.innerHTML = state.warehouses.map(w => {
        const productCount = activeProducts.filter(p => stockInWh(p.id, w.id) > 0).length;
        const value = activeProducts.reduce((sum, p) => sum + stockInWh(p.id, w.id) * (Number(p.buy_price) || 0), 0);
        return `<div class="wh-card" data-wh="${w.id}">
            <div class="wh-card-icon"><i class="ph ph-warehouse"></i></div>
            <div class="wh-card-body">
              <div class="wh-card-name">${esc(w.name)}</div>
              <div class="wh-card-sub">${faNum(productCount)} قلم کالا</div>
            </div>
            <div class="wh-card-value">
              <div class="wh-card-price">${faNum(value)}</div>
              <div class="wh-card-unit">تومان</div>
            </div>
          </div>`;
      }).join('');
      $$('#dashWarehouses .wh-card').forEach(el => {
        el.addEventListener('click', () => {
          state.ioTab = 'stock';
          state.stockTabWh = el.dataset.wh;
          $$('#ioTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.iotab === 'stock'));
          nav('inout');
        });
      });
    }
  }
  const lowBox = $('#dashLowStock');
  if (lowBox) {
    if (!lowStock.length) {
      lowBox.innerHTML = '<div class="empty-state" style="padding:20px;font-size:13px"><i class="ph ph-check-circle" style="color:var(--success);font-size:20px;display:inline-block;margin:0 4px 0 0;vertical-align:-3px"></i> همه‌چیز مناسبه</div>';
    } else {
      lowBox.innerHTML = lowStock.slice(0, 5).map(p => `
        <div class="low-item">
          <div><div class="low-name">${esc(p.name)}</div>
            <div class="low-sub">حداقل: ${smartQty(p.min_stock, p.unit)}</div></div>
          <div class="low-qty">${smartQtyNum(totalStockOf(p.id), p.unit)}</div>
        </div>`).join('');
    }
  }
  bindDashboardCards();
  renderTodayTasks();
}
function bindDashboardCards() {
  $$('#page-dashboard .stat-clickable').forEach(card => {
    const fresh = card.cloneNode(true);
    card.parentNode.replaceChild(fresh, card);
    fresh.addEventListener('click', () => handleStatClick(fresh.dataset.stat));
  });
}
function handleStatClick(stat) {
  if (stat === 'products') { nav('products'); return; }
  if (stat === 'value' || stat === 'warehouses') {
    state.ioTab = 'stock';
    state.stockTabWh = state.warehouses[0]?.id || null;
    $$('#ioTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.iotab === 'stock'));
    nav('inout'); return;
  }
  if (stat === 'low') { showLowStockModal(); return; }
}
function showLowStockModal() {
  const activeProducts = state.products.filter(p => !p.is_archived);
  const low = activeProducts.filter(p => totalStockOf(p.id) <= (Number(p.min_stock) || 0));
  let html = '';
  if (!low.length) {
    html = `<div class="empty-state"><i class="ph ph-check-circle" style="color:var(--success)"></i>همه‌چیز مناسبه</div>`;
  } else {
    html = `<div style="font-size:13px;color:var(--muted);margin-bottom:12px"><i class="ph ph-warning"></i> ${faNum(low.length)} کالا به حداقل موجودی رسیده</div>
      <div class="list">${low.map(p => `
        <div class="low-item">
          <div><div class="low-name">${esc(p.name)}${p.color ? ' (' + esc(p.color) + ')' : ''}</div>
            <div class="low-sub">حداقل: ${smartQty(p.min_stock, p.unit)}</div></div>
          <div class="low-qty">${smartQtyNum(totalStockOf(p.id), p.unit)}</div>
        </div>`).join('')}</div>`;
  }
  openModal('کالاهای کم‌موجود', html);
}

// ============================================================
// تب‌ها
// ============================================================
function initProductTabs() {
  $$('#productTabs .tab-btn').forEach(b => {
    b.addEventListener('click', () => {
      state.productTab = b.dataset.ptab;
      $$('#productTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.ptab === state.productTab));
      renderProducts();
    });
  });
}
function initIoTabs() {
  $$('#ioTabs .tab-btn').forEach(b => {
    b.addEventListener('click', () => {
      state.ioTab = b.dataset.iotab;
      $$('#ioTabs .tab-btn').forEach(x => x.classList.toggle('active', x.dataset.iotab === state.ioTab));
      renderInOutPage();
    });
  });
}
function initHistoryFilters() {
  $$('.filter-tab').forEach(b => {
    if (b.dataset.ctype || b.dataset.ifilter) return;
    b.addEventListener('click', () => {
      state.historyRange = b.dataset.range;
      $$('.filter-tab').forEach(x => { if (!x.dataset.ctype && !x.dataset.ifilter) x.classList.toggle('active', x.dataset.range === state.historyRange); });
      renderHistory();
    });
  });
  $('#historySearch')?.addEventListener('input', (e) => {
    state.historySearch = e.target.value;
    renderHistory();
  });
}

// ============================================================
// کالاها
// ============================================================
function renderProducts() {
  const box = $('#productsList');
  if (!box) return;
  const isArchived = state.productTab === 'archived';
  let filtered = state.products.filter(p => isArchived ? !!p.is_archived : !p.is_archived);
  const q = (state.searchQuery || '').trim();
  if (q) {
    filtered = filtered.filter(p =>
      (p.name || '').includes(q) || (p.code || '').includes(q) ||
      (p.category || '').includes(q) || (p.color || '').includes(q));
  }
  if (!filtered.length) {
    box.innerHTML = `<div class="empty-state">
      <i class="ph ${q ? 'ph-magnifying-glass' : (isArchived ? 'ph-archive' : 'ph-package')}"></i>
      ${q ? 'چیزی پیدا نشد' : (isArchived ? 'آرشیو خالیه' : 'هنوز کالایی ثبت نشده')}
    </div>`;
    return;
  }
  box.innerHTML = filtered.map(p => {
    const creator = p.created_by ? (state.profilesMap[p.created_by] || 'نامشخص') : '—';
    const price = Number(p.sale_price) || Number(p.buy_price) || 0;
    const total = totalStockOf(p.id);
    const minStock = Number(p.min_stock) || 0;
    const stockClass = total <= 0 ? 'bad' : (total <= minStock ? 'warn' : 'ok');
    const pendingBadge = p._pending ? '<span class="item-pending"><i class="ph ph-hourglass"></i> سینک نشده</span>' : '';
    const whBreakdown = state.warehouses.map(w => {
      const q = stockInWh(p.id, w.id);
      if (q <= 0) return null;
      return `<span class="wh-chip">${esc(w.name)}: <b>${smartQtyNum(q, p.unit)}</b></span>`;
    }).filter(Boolean).join('');
    let cartonInfo = '';
    if (p.carton_qty > 0) {
      cartonInfo = `<div class="carton-info"><i class="ph ph-box-arrow-down"></i> کارتن: ${faNum(p.carton_qty)} ${esc(p.unit || '')}${p.carton_price > 0 ? ' • ' + faNum(p.carton_price) + ' ت' : ''}</div>`;
    }
    let actionButtons = '';
    if (isArchived) {
      actionButtons = `<button class="btn-icon restore" data-restore="${p.id}" title="بازگردانی"><i class="ph ph-arrow-counter-clockwise"></i></button>`;
    } else {
      actionButtons = `<button class="btn-icon cardex" data-cardex="${p.id}" title="کاردکس"><i class="ph ph-clipboard-text"></i></button>
        <button class="btn-icon archive" data-archive="${p.id}" title="آرشیو"><i class="ph ph-archive"></i></button>
        <button class="btn-icon danger" data-del="${p.id}" title="حذف"><i class="ph ph-trash"></i></button>`;
    }
    return `<div class="item" data-pid="${p.id}">
        <div class="item-row">
          <div style="flex:1;min-width:0" class="item-clickable-inner" data-edit="${p.id}">
            <div class="item-title">
              ${esc(p.name)}${p.color ? ' (' + esc(p.color) + ')' : ''}
              ${pendingBadge}
              ${isArchived ? '<span class="stock-badge" style="background:rgba(217,119,6,.14);color:#d97706"><i class="ph ph-archive"></i> آرشیو</span>' : ''}
            </div>
            <div class="item-sub">
              ${p.category ? esc(p.category) : '—'}
              ${p.size ? ' • ' + esc(p.size) : ''}
              ${p.code ? ' • کد: ' + esc(p.code) : ''}
            </div>
            <div class="item-meta">
              <span><i class="ph ph-user"></i> ${esc(creator)}</span>
              <span class="stock-badge ${stockClass}">کل: ${smartQty(total, p.unit)}</span>
            </div>
            ${cartonInfo}
            ${whBreakdown ? `<div class="wh-breakdown">${whBreakdown}</div>` : ''}
          </div>
          <div class="item-actions">
            <div style="text-align:left"><div class="item-price">${faNum(price)} ت</div></div>
            <div class="item-actions-row">${actionButtons}</div>
          </div>
        </div>
      </div>`;
  }).join('');
}
$('#productSearch')?.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  renderProducts();
});
$('#productsList')?.addEventListener('click', (e) => {
  const delBtn     = e.target.closest('[data-del]');
  const archiveBtn = e.target.closest('[data-archive]');
  const restoreBtn = e.target.closest('[data-restore]');
  const cardexBtn  = e.target.closest('[data-cardex]');
  if (delBtn)     { e.stopPropagation(); deleteProduct(delBtn.dataset.del); return; }
  if (archiveBtn) { e.stopPropagation(); archiveProduct(archiveBtn.dataset.archive); return; }
  if (restoreBtn) { e.stopPropagation(); restoreProduct(restoreBtn.dataset.restore); return; }
  if (cardexBtn)  { e.stopPropagation(); openCardex(cardexBtn.dataset.cardex); return; }
  const editEl = e.target.closest('[data-edit]');
  if (editEl) {
    const p = state.products.find(x => x.id === editEl.dataset.edit);
    if (p) openProductForm(p);
  }
});

$('#addProductBtn')?.addEventListener('click', () => openProductForm(null));

function openProductForm(product) {
  const isEdit = !!product;
  const p = product || {};
  const stockSection = state.warehouses.length
    ? state.warehouses.map(w => {
        const q = stockInWh(p.id, w.id);
        const hint = (q >= 1000 && p.unit === 'کیلوگرم') ? `≈ ${faNumD(q/1000)} تن` : '';
        return `<div class="stock-row">
            <label class="stock-label"><i class="ph ph-warehouse"></i> ${esc(w.name)}</label>
            <input class="form-input stock-input" type="text" inputmode="decimal" data-wh="${w.id}" value="${q}" placeholder="0">
          </div>
          <div class="stock-ton-hint" data-hint-wh="${w.id}" ${hint ? '' : 'style="display:none"'}>${hint}</div>`;
      }).join('')
    : '<div class="empty-warn"><i class="ph ph-warning"></i> هنوز انباری تعریف نشده</div>';
  const html = `
    <div class="form-group"><label>نام کالا *</label>
      <input id="pName" class="form-input" type="text" value="${esc(p.name || '')}" placeholder="مثلاً نایلکس سایز یک"></div>
    <div class="form-row">
      <div class="form-group"><label>کد</label>
        <input id="pCode" class="form-input" type="text" value="${esc(p.code || '')}"></div>
      <div class="form-group"><label>واحد</label>
        <select id="pUnit" class="form-input">
          ${['عدد','کیلوگرم','بسته','متر','لیتر','حلقه'].map(u =>
            `<option value="${u}" ${p.unit === u ? 'selected' : ''}>${u}</option>`).join('')}
        </select></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>دسته‌بندی</label>
        <input id="pCategory" class="form-input" type="text" value="${esc(p.category || '')}"></div>
      <div class="form-group"><label>رنگ</label>
        <input id="pColor" class="form-input" type="text" value="${esc(p.color || '')}"></div>
    </div>
    <div class="form-group"><label>ابعاد / سایز</label>
      <input id="pSize" class="form-input" type="text" value="${esc(p.size || '')}"></div>
    <div class="form-row">
      <div class="form-group"><label>قیمت خرید</label>
        <input id="pBuyPrice" class="form-input" type="text" inputmode="decimal" value="${p.buy_price || 0}"></div>
      <div class="form-group"><label>قیمت فروش</label>
        <input id="pSalePrice" class="form-input" type="text" inputmode="decimal" value="${p.sale_price || 0}"></div>
    </div>
    <div class="form-group"><label>حداقل موجودی</label>
      <input id="pMinStock" class="form-input" type="text" inputmode="decimal" value="${p.min_stock || 0}">
      <div class="field-hint" id="minStockHint"></div></div>
    <div class="stock-section" style="background:rgba(139,92,246,.04);border-color:rgba(139,92,246,.18)">
      <div class="stock-title" style="color:#6d28d9"><i class="ph ph-box-arrow-down"></i> کارتن (اختیاری)</div>
      <div class="form-row">
        <div class="form-group" style="margin-bottom:0"><label>تعداد در کارتن</label>
          <input id="pCartonQty" class="form-input" type="text" inputmode="decimal" value="${p.carton_qty || 0}"></div>
        <div class="form-group" style="margin-bottom:0"><label>قیمت هر کارتن</label>
          <input id="pCartonPrice" class="form-input" type="text" inputmode="decimal" value="${p.carton_price || 0}"></div>
      </div>
    </div>
    <div class="stock-section">
      <div class="stock-title"><i class="ph ph-warehouse"></i> موجودی در هر انبار</div>
      ${stockSection}
    </div>
    <button id="saveProductBtn" class="btn-save">
      <i class="ph ph-floppy-disk"></i> ${isEdit ? 'ذخیره تغییرات' : 'ذخیره کالا'}
    </button>`;
  state.editingProductId = isEdit ? p.id : null;
  openModal(isEdit ? 'ویرایش کالا' : 'کالای جدید', html);
  $('#saveProductBtn').addEventListener('click', saveProduct);
  const unitSelect = $('#pUnit');
  const updateAllHints = () => {
    const unit = unitSelect.value;
    $$('.stock-input').forEach(inp => {
      const wh = inp.dataset.wh;
      const hint = $(`.stock-ton-hint[data-hint-wh="${wh}"]`);
      const v = parseNum(inp.value);
      if (hint) {
        if (unit === 'کیلوگرم' && Math.abs(v) >= 1000) { hint.textContent = `≈ ${faNumD(v/1000)} تن`; hint.style.display = 'block'; }
        else hint.style.display = 'none';
      }
    });
    const minHint = $('#minStockHint');
    const minV = parseNum($('#pMinStock').value);
    if (minHint) minHint.textContent = (unit === 'کیلوگرم' && Math.abs(minV) >= 1000) ? `≈ ${faNumD(minV/1000)} تن` : '';
  };
  unitSelect.addEventListener('change', updateAllHints);
  $$('.stock-input').forEach(inp => {
    inp.addEventListener('input', () => {
      const wh = inp.dataset.wh;
      const hint = $(`.stock-ton-hint[data-hint-wh="${wh}"]`);
      const v = parseNum(inp.value);
      if (hint) {
        if (unitSelect.value === 'کیلوگرم' && Math.abs(v) >= 1000) { hint.textContent = `≈ ${faNumD(v/1000)} تن`; hint.style.display = 'block'; }
        else hint.style.display = 'none';
      }
    });
  });
  $('#pMinStock').addEventListener('input', updateAllHints);
  updateAllHints();
}
async function saveProduct() {
  const name = $('#pName').value.trim();
  if (!name) { toast('نام کالا را وارد کن'); return; }
  const btn = $('#saveProductBtn');
  const isEdit = !!state.editingProductId;
  btn.disabled = true;
  btn.innerHTML = '<i class="ph ph-hourglass"></i> ذخیره...';
  const stocks = [];
  $$('.stock-input').forEach(inp => {
    stocks.push({ warehouse_id: inp.dataset.wh, quantity: parseNum(inp.value) });
  });
  const existingId = isEdit ? state.editingProductId : null;
  const existing = existingId ? state.products.find(x => x.id === existingId) : null;
  const productId = existingId || newId();
  const productData = {
    id: productId, name,
    code: $('#pCode').value.trim(),
    unit: $('#pUnit').value,
    category: $('#pCategory').value.trim(),
    color: $('#pColor').value.trim(),
    size: $('#pSize').value.trim(),
    buy_price: parseNum($('#pBuyPrice').value),
    sale_price: parseNum($('#pSalePrice').value),
    min_stock: parseNum($('#pMinStock').value),
    carton_qty: parseNum($('#pCartonQty').value),
    carton_price: parseNum($('#pCartonPrice').value),
    is_archived: existing ? !!existing.is_archived : false,
    created_by: existing?.created_by || state.user?.id || null,
    _existing: !!existingId
  };
  const res = await pushOp({ type: 'product_upsert', payload: productData, stocks });
  if (res.error) {
    toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || 'ذخیره نشد'), 'error');
    btn.disabled = false;
    btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ' + (isEdit ? 'ذخیره تغییرات' : 'ذخیره کالا');
    return;
  }
  closeModal();
  toast('<i class="ph ph-check-circle"></i> ' + (isEdit ? 'تغییرات ذخیره شد' : 'کالا ثبت شد'), 'success');
  renderProducts(); renderDashboard();
}
async function deleteProduct(id) {
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  if (!confirm(`«${p.name}» برای همیشه حذف شود؟`)) return;
  const res = await pushOp({ type: 'product_delete', payload: { id, name: p.name } });
  if (res.error) { toast('<i class="ph ph-warning"></i> خطا', 'error'); return; }
  toast('<i class="ph ph-check-circle"></i> کالا حذف شد', 'success');
}
async function archiveProduct(id) {
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  if (!confirm(`«${p.name}» به آرشیو بره؟`)) return;
  const res = await pushOp({ type: 'product_archive', payload: { id, is_archived: true, name: p.name } });
  if (res.error) { toast('<i class="ph ph-warning"></i> خطا', 'error'); return; }
  toast('<i class="ph ph-check-circle"></i> به آرشیو منتقل شد', 'success');
}
async function restoreProduct(id) {
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  const res = await pushOp({ type: 'product_archive', payload: { id, is_archived: false, name: p.name } });
  if (res.error) { toast('<i class="ph ph-warning"></i> خطا', 'error'); return; }
  toast('<i class="ph ph-check-circle"></i> بازگردانی شد', 'success');
}

// ═══ کاردکس ═══
function openCardex(productId) {
  const p = state.products.find(x => x.id === productId);
  if (!p) return;
  const trxList = state.transactions.filter(t => t.product_id === productId).map(t => ({
    kind: 'trx', date_iso: t.date_iso, created_at: t.created_at, type: t.type,
    qty: t.type === 'in' ? Number(t.qty) : -Number(t.qty),
    warehouse_id: t.warehouse_id, reason: t.reason, note: t.note, user_id: t.created_by
  }));
  const trfList = state.transfers.filter(t => t.product_id === productId).flatMap(t => [
    { kind: 'trf-out', date_iso: t.date_iso, created_at: t.created_at, type: 'out', qty: -Number(t.qty), warehouse_id: t.from_warehouse_id, other_wh: t.to_warehouse_id, note: t.note, user_id: t.created_by },
    { kind: 'trf-in', date_iso: t.date_iso, created_at: t.created_at, type: 'in', qty: Number(t.qty), warehouse_id: t.to_warehouse_id, other_wh: t.from_warehouse_id, note: t.note, user_id: t.created_by }
  ]);
  const all = [...trxList, ...trfList].sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
  let running = 0;
  const rows = all.map(it => { running += it.qty; return { ...it, balance: running }; });
  const totalIn = all.filter(x => x.qty > 0).reduce((s, x) => s + x.qty, 0);
  const totalOut = all.filter(x => x.qty < 0).reduce((s, x) => s + Math.abs(x.qty), 0);
  const currentStock = totalStockOf(productId);
  const summaryHtml = `<div class="cardex-summary">
      <div class="stock-summary-row"><span>موجودی فعلی</span><b>${smartQty(currentStock, p.unit)}</b></div>
      <div class="stock-summary-row"><span>مجموع ورود</span><b style="color:var(--success)">${smartQty(totalIn, p.unit)}</b></div>
      <div class="stock-summary-row"><span>مجموع خروج</span><b style="color:var(--danger)">${smartQty(totalOut, p.unit)}</b></div>
      <div class="stock-summary-row"><span>تعداد رکورد</span><b>${faNum(rows.length)}</b></div>
    </div>`;
  let listHtml = '';
  if (!rows.length) {
    listHtml = '<div class="empty-state"><i class="ph ph-clipboard-text"></i>برای این کالا تراکنشی ثبت نشده</div>';
  } else {
    const reversed = [...rows].reverse();
    listHtml = `<div class="cardex-list">${reversed.map(r => {
        const w = state.warehouses.find(x => x.id === r.warehouse_id);
        const wOther = r.other_wh ? state.warehouses.find(x => x.id === r.other_wh) : null;
        const user = r.user_id ? (state.profilesMap[r.user_id] || '—') : '—';
        let cardClass, iconClass, typeLabel;
        if (r.kind === 'trx') {
          const isIn = r.type === 'in';
          cardClass = isIn ? 'in' : 'out';
          iconClass = isIn ? 'ph-arrow-down' : 'ph-arrow-up';
          typeLabel = isIn ? 'ورود' : 'خروج';
        } else if (r.kind === 'trf-out') { cardClass = 'tr'; iconClass = 'ph-arrows-left-right'; typeLabel = 'انتقال (خروج)'; }
        else { cardClass = 'tr'; iconClass = 'ph-arrows-left-right'; typeLabel = 'انتقال (ورود)'; }
        const rsnIcon = r.reason ? reasonIcon(r.reason) : null;
        const rsnLbl = r.reason ? reasonLabel(r.reason) : null;
        let warehouseTxt = esc(w?.name || '—');
        if (r.kind === 'trf-out' && wOther) warehouseTxt = `${esc(w?.name || '—')} ← ${esc(wOther.name)}`;
        else if (r.kind === 'trf-in' && wOther) warehouseTxt = `${esc(wOther.name)} ← ${esc(w?.name || '—')}`;
        const absQty = Math.abs(r.qty);
        const qtyDisplay = (p.unit === 'کیلوگرم' && absQty >= 1000) ? faNumD(absQty / 1000) + ' تن' : faNumD(absQty) + ' ' + esc(p.unit || '');
        return `<div class="cardex-card ${cardClass}">
            <div class="cardex-card-icon"><i class="ph ${iconClass}"></i></div>
            <div class="cardex-card-body">
              <div class="cardex-card-type">${typeLabel}
                ${rsnLbl ? `<span class="cardex-card-reason">• <i class="ph ${rsnIcon}"></i> ${esc(rsnLbl)}</span>` : ''}</div>
              <div class="cardex-card-meta">
                <i class="ph ph-calendar"></i> ${toFa(r.date_iso)}<br>
                <i class="ph ph-warehouse"></i> ${warehouseTxt}<br>
                <i class="ph ph-user"></i> ${esc(user)}
                ${r.note ? `<br><i class="ph ph-note"></i> ${esc(r.note)}` : ''}
              </div>
            </div>
            <div class="cardex-card-amount">
              <div class="cardex-card-qty">${r.qty > 0 ? '+' : '-'}${qtyDisplay}</div>
              <div class="cardex-card-balance">مانده: ${(p.unit === 'کیلوگرم' && Math.abs(r.balance) >= 1000) ? faNumD(r.balance / 1000) + ' تن' : faNumD(r.balance)}</div>
            </div>
          </div>`;
      }).join('')}</div>`;
  }
  openModal(`کاردکس: ${p.name}`, summaryHtml + listHtml);
}

// ============================================================
// ورود/خروج/انتقال
// ============================================================
function renderInOutPage() {
  const panel = $('#ioPanel');
  if (!panel) return;
  if (state.ioTab === 'stock') { renderStockTab(); renderHistory(); return; }
  if (!state.products.length) {
    panel.innerHTML = '<div class="io-panel"><div class="empty-state"><i class="ph ph-package"></i>ابتدا کالا اضافه کن</div></div>';
    renderHistory(); return;
  }
  if (!state.warehouses.length) {
    panel.innerHTML = '<div class="io-panel"><div class="empty-state"><i class="ph ph-warehouse"></i>ابتدا انبار تعریف کن</div></div>';
    renderHistory(); return;
  }
  if (state.ioTab === 'inout') { panel.innerHTML = renderInOutForm(); bindInOutForm(); }
  else if (state.ioTab === 'transfer') { panel.innerHTML = renderTransferForm(); bindTransferForm(); }
  renderHistory();
}
function renderStockTab() {
  const panel = $('#ioPanel');
  if (!panel) return;
  if (!state.warehouses.length) {
    panel.innerHTML = '<div class="io-panel"><div class="empty-state"><i class="ph ph-warehouse"></i>ابتدا انبار تعریف کن</div></div>';
    return;
  }
  if (!state.stockTabWh || !state.warehouses.find(w => w.id === state.stockTabWh)) {
    state.stockTabWh = state.warehouses[0].id;
  }
  const q = (state.stockTabSearch || '').trim();
  const productsInWh = state.products
    .filter(p => !p.is_archived && stockInWh(p.id, state.stockTabWh) > 0)
    .filter(p => !q || (p.name || '').includes(q) || (p.code || '').includes(q) || (p.category || '').includes(q));
  const totalValue = productsInWh.reduce((s, p) => s + stockInWh(p.id, state.stockTabWh) * (Number(p.buy_price) || 0), 0);
  const kgTotal = productsInWh.reduce((s, p) => s + (p.unit === 'کیلوگرم' ? stockInWh(p.id, state.stockTabWh) : 0), 0);
  const otherTotal = productsInWh.reduce((s, p) => s + (p.unit !== 'کیلوگرم' ? stockInWh(p.id, state.stockTabWh) : 0), 0);
  panel.innerHTML = `
    <div class="wh-selector">${state.warehouses.map(w => `
      <button class="wh-select-btn ${w.id === state.stockTabWh ? 'active' : ''}" data-wh="${w.id}">
        <i class="ph ph-warehouse"></i> ${esc(w.name)}
      </button>`).join('')}</div>
    <div class="io-panel">
      <div class="stock-summary">
        <div class="stock-summary-row"><span>تعداد اقلام</span><b>${faNum(productsInWh.length)}</b></div>
        ${kgTotal > 0 ? `<div class="stock-summary-row"><span>مجموع کیلوگرمی</span><b>${smartQty(kgTotal, 'کیلوگرم')}</b></div>` : ''}
        ${otherTotal > 0 ? `<div class="stock-summary-row"><span>سایر واحدها</span><b>${faNumD(otherTotal)}</b></div>` : ''}
        <div class="stock-summary-row total"><span>ارزش موجودی</span><b>${faNum(totalValue)} تومان</b></div>
      </div>
      <input id="stockSearch" class="search-input" type="search" placeholder="جستجو..." value="${esc(state.stockTabSearch)}">
      <div class="list">${!productsInWh.length
        ? `<div class="empty-state">${q ? '<i class="ph ph-magnifying-glass"></i>چیزی پیدا نشد' : '<i class="ph ph-package"></i>این انبار خالیه'}</div>`
        : productsInWh.map(p => `<div class="item"><div class="item-row">
            <div style="flex:1;min-width:0">
              <div class="item-title">${esc(p.name)}${p.color ? ' (' + esc(p.color) + ')' : ''}</div>
              <div class="item-sub">${p.category ? esc(p.category) : '—'}</div>
            </div>
            <div style="text-align:left;flex-shrink:0">
              <div class="item-price">${smartQty(stockInWh(p.id, state.stockTabWh), p.unit)}</div>
              <div class="item-sub">${faNum(stockInWh(p.id, state.stockTabWh) * (Number(p.buy_price) || 0))} ت</div>
            </div>
          </div></div>`).join('')}</div>
    </div>`;
  $$('.wh-select-btn').forEach(b => {
    b.addEventListener('click', () => {
      state.stockTabWh = b.dataset.wh;
      state.stockTabSearch = '';
      renderStockTab();
    });
  });
  $('#stockSearch')?.addEventListener('input', (e) => {
    state.stockTabSearch = e.target.value;
    renderStockTab();
  });
}
function renderInOutForm() {
  const whOpts = state.warehouses.map(w => `<option value="${w.id}">${esc(w.name)}</option>`).join('');
  const isIn = state.ioType === 'in';
  const reasons = isIn ? REASONS_IN : REASONS_OUT;
  return `<div class="io-panel">
      <div class="type-switch">
        <button type="button" class="${isIn ? 'active-in' : ''}" data-type="in"><i class="ph ph-arrow-down"></i> ورود</button>
        <button type="button" class="${!isIn ? 'active-out' : ''}" data-type="out"><i class="ph ph-arrow-up"></i> خروج</button>
      </div>
      <div class="form-group"><label>کالا *</label>
        <input type="hidden" id="ioProduct" value="">
        <div class="prod-picker">
          <button type="button" id="ioProdDisplay" class="prod-picker-display">
            <span class="pp-placeholder">برای انتخاب کلیک کن</span>
            <i class="ph ph-caret-down pp-chevron"></i>
          </button>
        </div>
      </div>
      <div id="ioStockInfo" class="selected-stock-info" style="display:none"></div>
      <div class="form-group"><label>انبار</label>
        <select id="ioWarehouse" class="form-input">${whOpts}</select></div>
      <div class="form-group"><label>دلیل *</label>
        <select id="ioReason" class="form-input">
          ${reasons.map(r => `<option value="${r.value}">${r.label}</option>`).join('')}
        </select></div>
      <div class="form-group"><label>مقدار *</label>
        <input id="ioQty" class="form-input" type="text" inputmode="decimal" placeholder="مثلاً 2500">
        <div class="field-hint" id="ioQtyHint"></div></div>
      <div class="form-group"><label>یادداشت (اختیاری)</label>
        <input id="ioNote" class="form-input" type="text"></div>
      <button id="ioSubmit" class="btn-save"
              style="background:${isIn ? 'linear-gradient(135deg,#34d399,#059669)' : 'linear-gradient(135deg,#f87171,#dc2626)'}">
        <i class="ph ${isIn ? 'ph-arrow-down' : 'ph-arrow-up'}"></i> ${isIn ? 'ثبت ورود' : 'ثبت خروج'}
      </button>
    </div>`;
}
function bindInOutForm() {
  $$('.type-switch button').forEach(b => {
    b.addEventListener('click', () => { state.ioType = b.dataset.type; renderInOutPage(); });
  });
  const display = $('#ioProdDisplay'), hidden = $('#ioProduct'), stockInfo = $('#ioStockInfo');
  display.addEventListener('click', () => {
    openProductPicker('ioProduct', (prod) => {
      hidden.value = prod.id;
      display.innerHTML = `${esc(prod.name)}${prod.color ? ' (' + esc(prod.color) + ')' : ''} <i class="ph ph-caret-down pp-chevron"></i>`;
      const whId = $('#ioWarehouse').value;
      const inThisWh = stockInWh(prod.id, whId);
      stockInfo.style.display = 'flex';
      stockInfo.innerHTML = `<span>موجودی در این انبار:</span><b>${smartQty(inThisWh, prod.unit)}</b>`;
    });
  });
  $('#ioWarehouse').addEventListener('change', () => {
    if (hidden.value) {
      const prod = state.products.find(x => x.id === hidden.value);
      if (prod) {
        const inThisWh = stockInWh(prod.id, $('#ioWarehouse').value);
        stockInfo.innerHTML = `<span>موجودی در این انبار:</span><b>${smartQty(inThisWh, prod.unit)}</b>`;
      }
    }
  });
  const qtyInput = $('#ioQty'), hint = $('#ioQtyHint');
  qtyInput?.addEventListener('input', () => {
    const v = parseNum(qtyInput.value);
    const p = state.products.find(x => x.id === hidden.value);
    hint.textContent = (p?.unit === 'کیلوگرم' && Math.abs(v) >= 1000) ? `≈ ${faNumD(v/1000)} تن` : '';
  });
  $('#ioSubmit').addEventListener('click', submitInOut);
}
async function submitInOut() {
  const productId = $('#ioProduct').value;
  const warehouseId = $('#ioWarehouse').value;
  const qty = parseNum($('#ioQty').value);
  const reason = $('#ioReason').value;
  const note = $('#ioNote').value.trim();
  const type = state.ioType;
  if (!productId) { toast('کالا را انتخاب کن'); return; }
  if (!warehouseId) { toast('انبار را انتخاب کن'); return; }
  if (!reason) { toast('دلیل را انتخاب کن'); return; }
  if (qty <= 0) { toast('مقدار باید بزرگ‌تر از صفر باشه'); return; }
  const product = state.products.find(p => p.id === productId);
  const current = stockInWh(productId, warehouseId);
  if (type === 'out' && qty > current) {
    toast(`<i class="ph ph-warning"></i> موجودی کافی نیست — موجودی: ${smartQty(current, product?.unit)}`, 'error'); return;
  }
  const btn = $('#ioSubmit');
  btn.disabled = true;
  btn.innerHTML = '<i class="ph ph-hourglass"></i> ثبت...';
  const res = await pushOp({
    type: 'transaction_create',
    payload: { id: newId(), product_id: productId, warehouse_id: warehouseId, qty, type, reason, note, date_iso: todayISO(), created_by: state.user?.id || null },
    stockOp: { product_id: productId, warehouse_id: warehouseId, delta: type === 'in' ? qty : -qty }
  });
  btn.disabled = false;
  btn.innerHTML = `<i class="ph ${type === 'in' ? 'ph-arrow-down' : 'ph-arrow-up'}"></i> ${type === 'in' ? 'ثبت ورود' : 'ثبت خروج'}`;
  if (res.error) { toast('<i class="ph ph-warning"></i> خطا', 'error'); return; }
  toast('<i class="ph ph-check-circle"></i> ' + (res.queued ? 'آفلاین' : 'ثبت شد'), 'success');
  $('#ioQty').value = ''; $('#ioNote').value = ''; $('#ioProduct').value = '';
  $('#ioProdDisplay').innerHTML = '<span class="pp-placeholder">برای انتخاب کلیک کن</span> <i class="ph ph-caret-down pp-chevron"></i>';
  $('#ioStockInfo').style.display = 'none'; $('#ioQtyHint').textContent = '';
}
function renderTransferForm() {
  const whOpts = state.warehouses.map(w => `<option value="${w.id}">${esc(w.name)}</option>`).join('');
  return `<div class="io-panel">
      <div class="form-group"><label>کالا *</label>
        <input type="hidden" id="trProduct" value="">
        <div class="prod-picker">
          <button type="button" id="trProdDisplay" class="prod-picker-display">
            <span class="pp-placeholder">برای انتخاب کلیک کن</span>
            <i class="ph ph-caret-down pp-chevron"></i>
          </button>
        </div></div>
      <div id="trStockInfo" class="selected-stock-info" style="display:none"></div>
      <div class="form-row">
        <div class="form-group"><label>از انبار</label>
          <select id="trFrom" class="form-input">${whOpts}</select></div>
        <div class="form-group"><label>به انبار</label>
          <select id="trTo" class="form-input">${whOpts}</select></div>
      </div>
      <div class="form-group"><label>مقدار</label>
        <input id="trQty" class="form-input" type="text" inputmode="decimal" placeholder="مثلاً 2000">
        <div class="field-hint" id="trQtyHint"></div></div>
      <div class="form-group"><label>یادداشت</label>
        <input id="trNote" class="form-input" type="text"></div>
      <button id="trSubmit" class="btn-save" style="background:linear-gradient(135deg,#fbbf24,#d97706)">
        <i class="ph ph-arrows-left-right"></i> ثبت انتقال
      </button>
    </div>`;
}
function bindTransferForm() {
  if (state.warehouses.length >= 2) {
    $('#trFrom').value = state.warehouses[0].id;
    $('#trTo').value = state.warehouses[1].id;
  }
  const display = $('#trProdDisplay'), hidden = $('#trProduct'), stockInfo = $('#trStockInfo');
  display.addEventListener('click', () => {
    openProductPicker('trProduct', (prod) => {
      hidden.value = prod.id;
      display.innerHTML = `${esc(prod.name)}${prod.color ? ' (' + esc(prod.color) + ')' : ''} <i class="ph ph-caret-down pp-chevron"></i>`;
      const fromId = $('#trFrom').value;
      const inFrom = stockInWh(prod.id, fromId);
      stockInfo.style.display = 'flex';
      stockInfo.innerHTML = `<span>موجودی در انبار مبدأ:</span><b>${smartQty(inFrom, prod.unit)}</b>`;
    });
  });
  $('#trFrom').addEventListener('change', () => {
    if (hidden.value) {
      const prod = state.products.find(x => x.id === hidden.value);
      if (prod) {
        const inFrom = stockInWh(prod.id, $('#trFrom').value);
        stockInfo.innerHTML = `<span>موجودی در انبار مبدأ:</span><b>${smartQty(inFrom, prod.unit)}</b>`;
      }
    }
  });
  const qtyInput = $('#trQty'), hint = $('#trQtyHint');
  qtyInput?.addEventListener('input', () => {
    const v = parseNum(qtyInput.value);
    const p = state.products.find(x => x.id === hidden.value);
    hint.textContent = (p?.unit === 'کیلوگرم' && Math.abs(v) >= 1000) ? `≈ ${faNumD(v/1000)} تن` : '';
  });
  $('#trSubmit').addEventListener('click', submitTransfer);
}
async function submitTransfer() {
  const productId = $('#trProduct').value;
  const fromId = $('#trFrom').value;
  const toId = $('#trTo').value;
  const qty = parseNum($('#trQty').value);
  const note = $('#trNote').value.trim();
  if (!productId) { toast('کالا را انتخاب کن'); return; }
  if (!fromId || !toId) { toast('همه فیلدها را پر کن'); return; }
  if (fromId === toId) { toast('انبار مبدأ و مقصد یکیه'); return; }
  if (qty <= 0) { toast('مقدار باید بزرگ‌تر از صفر باشه'); return; }
  const product = state.products.find(p => p.id === productId);
  const fromStock = stockInWh(productId, fromId);
  if (qty > fromStock) {
    toast(`<i class="ph ph-warning"></i> موجودی کافی نیست — موجودی: ${smartQty(fromStock, product?.unit)}`, 'error'); return;
  }
  const btn = $('#trSubmit');
  btn.disabled = true;
  btn.innerHTML = '<i class="ph ph-hourglass"></i> انتقال...';
  const res = await pushOp({
    type: 'transfer_create',
    payload: { id: newId(), product_id: productId, from_warehouse_id: fromId, to_warehouse_id: toId, qty, note, date_iso: todayISO(), created_by: state.user?.id || null },
    stockOp: { product_id: productId, from_warehouse_id: fromId, to_warehouse_id: toId, qty }
  });
  btn.disabled = false;
  btn.innerHTML = '<i class="ph ph-arrows-left-right"></i> ثبت انتقال';
  if (res.error) { toast('<i class="ph ph-warning"></i> خطا', 'error'); return; }
  toast('<i class="ph ph-check-circle"></i> ' + (res.queued ? 'آفلاین' : 'انتقال ثبت شد'), 'success');
  $('#trQty').value = ''; $('#trNote').value = ''; $('#trProduct').value = '';
  $('#trProdDisplay').innerHTML = '<span class="pp-placeholder">برای انتخاب کلیک کن</span> <i class="ph ph-caret-down pp-chevron"></i>';
  $('#trStockInfo').style.display = 'none'; $('#trQtyHint').textContent = '';
}

// ============================================================
// تاریخچه
// ============================================================
function inRange(dateISO) {
  if (state.historyRange === 'all') return true;
  if (!dateISO) return false;
  const today = todayISO();
  if (state.historyRange === 'today') return dateISO === today;
  const d = new Date(dateISO).getTime();
  const now = new Date(today).getTime();
  const days = Math.floor((now - d) / 86400000);
  if (state.historyRange === 'week')  return days >= 0 && days <= 7;
  if (state.historyRange === 'month') return days >= 0 && days <= 30;
  return true;
}
function renderHistory() {
  const box = $('#ioHistory');
  if (!box) return;
  const q = (state.historySearch || '').trim().toLowerCase();
  const items = [
    ...state.transactions.map(t => ({ kind: 'trx', ...t })),
    ...state.transfers.map(t => ({ kind: 'trf', ...t }))
  ]
    .filter(it => inRange(it.date_iso))
    .filter(it => {
      if (!q) return true;
      const p = state.products.find(x => x.id === it.product_id);
      const w1 = state.warehouses.find(x => x.id === (it.warehouse_id || it.from_warehouse_id));
      const w2 = state.warehouses.find(x => x.id === (it.to_warehouse_id));
      return [p?.name, w1?.name, w2?.name, it.note, it.reason ? reasonLabel(it.reason) : '']
        .join(' ').toLowerCase().includes(q);
    })
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .slice(0, 40);
  if (!items.length) {
    box.innerHTML = '<div class="empty-state"><i class="ph ph-clipboard-text"></i>چیزی پیدا نشد</div>';
    return;
  }
  box.innerHTML = items.map(it => {
    const p = state.products.find(x => x.id === it.product_id);
    const creator = it.created_by ? (state.profilesMap[it.created_by] || '—') : '—';
    const unit = p?.unit || '';
    const pendingTag = it._pending ? '<span class="item-pending"><i class="ph ph-hourglass"></i></span>' : '';
    let qtyDisplay;
    if (unit === 'کیلوگرم' && Math.abs(it.qty) >= 1000) {
      qtyDisplay = faNumD(it.qty / 1000) + '<br><span style="font-size:10px">تن</span>';
    } else {
      qtyDisplay = faNumD(it.qty) + '<br><span style="font-size:10px">' + esc(unit) + '</span>';
    }
    if (it.kind === 'trx') {
      const isIn = it.type === 'in';
      const w = state.warehouses.find(x => x.id === it.warehouse_id);
      const rsnIcon = it.reason ? reasonIcon(it.reason) : 'ph-dots-three';
      const rsnLbl = it.reason ? reasonLabel(it.reason) : '—';
      return `<div class="io-history-item">
          <div class="io-icon ${isIn ? 'in' : 'out'}"><i class="ph ${isIn ? 'ph-arrow-down' : 'ph-arrow-up'}"></i></div>
          <div class="io-body">
            <div class="io-title">${esc(p?.name || '—')} ${pendingTag}</div>
            <div class="io-sub">
              <b><i class="ph ${rsnIcon}"></i> ${esc(rsnLbl)}</b><br>
              <i class="ph ph-warehouse"></i> ${esc(w?.name || '—')} • ${toFa(it.date_iso)}<br>
              <i class="ph ph-user"></i> ${esc(creator)}
            </div>
          </div>
          <div class="io-qty ${isIn ? 'in' : 'out'}">${isIn ? '+' : '-'}${qtyDisplay}</div>
        </div>`;
    } else {
      const from = state.warehouses.find(x => x.id === it.from_warehouse_id);
      const to   = state.warehouses.find(x => x.id === it.to_warehouse_id);
      return `<div class="io-history-item">
          <div class="io-icon tr"><i class="ph ph-arrows-left-right"></i></div>
          <div class="io-body">
            <div class="io-title">${esc(p?.name || '—')} ${pendingTag}</div>
            <div class="io-sub">
              <i class="ph ph-warehouse"></i> ${esc(from?.name || '—')} ← ${esc(to?.name || '—')} • ${toFa(it.date_iso)}<br>
              <i class="ph ph-user"></i> ${esc(creator)}
            </div>
          </div>
          <div class="io-qty tr">${qtyDisplay}</div>
        </div>`;
    }
  }).join('');
}

// ============================================================
// دکمه کاربر / آنلاین
// ============================================================
$('#userBtn')?.addEventListener('click', () => openProfile());
$('#globalSearchBtn')?.addEventListener('click', openGlobalSearch);
// (دکمه یادداشت حذف شد — از فضای کاری استفاده کن)
function openNotesScreen() {
  openNotesModal({
    state,
    openModal,
    closeModal,
    toast,
    pushOp
  });
}

window.addEventListener('online', async () => {
  // چک کن که واقعاً آنلاین هستیم
  const reallyOnline = await checkRealConnection();
  if (!reallyOnline) return;
  
  state.online = true; updateNetBadge(); updateOfflineBanner();
  toast('<i class="ph ph-wifi-high"></i> اینترنت وصل شد', 'success');
  flushPending().then(() => loadAll()).catch(() => loadAll());
});
window.addEventListener('offline', () => {
  state.online = false; updateNetBadge(); updateOfflineBanner();
  toast('<i class="ph ph-wifi-slash"></i> اینترنت قطع شد', 'error');
});
document.addEventListener('click', (e) => {
  if (e.target.id === 'syncNowBtn' || e.target.closest('#syncNowBtn')) {
    const btn = $('#syncNowBtn');
    if (!state.online) { toast('اینترنت وصل نیست', 'error'); return; }
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-hourglass"></i> سینک...';
    flushPending().finally(() => {
      btn.disabled = false;
      btn.innerHTML = '<i class="ph ph-arrows-clockwise"></i> سینک الان';
    });
  }
});
// ============================================================
// جستجوی سراسری
// ============================================================
function openGlobalSearch() {
  const html = `
    <input id="gsInput" class="search-input" type="search" 
           placeholder="🔍 جستجو در کالاها، مشتریان، فاکتورها..." 
           autocomplete="off" style="margin-bottom:12px">
    <div id="gsResults"></div>`;
  openModal('جستجوی سراسری', html);

  const input = $('#gsInput');
  const results = $('#gsResults');

  const search = (q) => {
    const qq = q.trim().toLowerCase();
    let prods, custs, invs;

    if (!qq) {
      prods = state.products.filter(p => !p.is_archived).slice(0, 5);
      custs = state.customers.slice(0, 5);
      invs  = state.invoices.filter(i => i.status === 'issued').slice(0, 5);
    } else {
      prods = state.products.filter(p => !p.is_archived && (
        (p.name || '').toLowerCase().includes(qq) ||
        (p.code || '').toLowerCase().includes(qq) ||
        (p.category || '').toLowerCase().includes(qq) ||
        (p.color || '').toLowerCase().includes(qq)
      )).slice(0, 5);

      custs = state.customers.filter(c =>
        (c.name || '').toLowerCase().includes(qq) ||
        (c.phone || '').includes(qq) ||
        (c.city || '').toLowerCase().includes(qq)
      ).slice(0, 5);

      invs = state.invoices.filter(i => i.status === 'issued' && (
        String(i.no || '').includes(qq) ||
        (i.customer_name || '').toLowerCase().includes(qq)
      )).slice(0, 5);
    }

    let out = '';

    if (!prods.length && !custs.length && !invs.length) {
      out = '<div class="empty-state" style="padding:30px"><i class="ph ph-magnifying-glass"></i>چیزی پیدا نشد</div>';
    } else {
      if (prods.length) {
        out += `<div class="gs-group">
          <div class="gs-group-title"><i class="ph ph-package"></i> کالاها</div>
          ${prods.map(p => `
            <div class="gs-item" data-type="product" data-id="${p.id}">
              <div class="gs-icon"><i class="ph ph-package"></i></div>
              <div class="gs-body">
                <div class="gs-title">${esc(p.name)}${p.color ? ' (' + esc(p.color) + ')' : ''}</div>
                <div class="gs-sub">${esc(p.category || '—')}${p.code ? ' • ' + esc(p.code) : ''} • موجودی: ${faNumD(totalStockOf(p.id))} ${esc(p.unit || '')}</div>
              </div>
            </div>`).join('')}
        </div>`;
      }

      if (custs.length) {
        out += `<div class="gs-group">
          <div class="gs-group-title"><i class="ph ph-users"></i> مشتریان</div>
          ${custs.map(c => `
            <div class="gs-item" data-type="customer" data-id="${c.id}">
              <div class="gs-icon"><i class="ph ph-user"></i></div>
              <div class="gs-body">
                <div class="gs-title">${esc(c.name)}</div>
                <div class="gs-sub">${esc(c.phone || '—')}${c.city ? ' • ' + esc(c.city) : ''}</div>
              </div>
            </div>`).join('')}
        </div>`;
      }

      if (invs.length) {
        out += `<div class="gs-group">
          <div class="gs-group-title"><i class="ph ph-receipt"></i> فاکتورها</div>
          ${invs.map(i => `
            <div class="gs-item" data-type="invoice" data-id="${i.id}">
              <div class="gs-icon"><i class="ph ph-receipt"></i></div>
              <div class="gs-body">
                <div class="gs-title">فاکتور #${faNum(i.no)}</div>
                <div class="gs-sub">${esc(i.customer_name || '—')} • ${i.date_fa || toFa(i.date_iso)} • ${faNum(i.final)} ت</div>
              </div>
            </div>`).join('')}
        </div>`;
      }
    }

    results.innerHTML = out;

    results.querySelectorAll('.gs-item').forEach(el => {
      el.addEventListener('click', () => {
        const type = el.dataset.type;
        const id = el.dataset.id;
        closeModal();

        if (type === 'product') {
          setTimeout(() => {
            const p = state.products.find(x => x.id === id);
            if (p) openProductForm(p);
          }, 200);
        } else if (type === 'customer') {
          setTimeout(() => {
            if (typeof openCustomerProfile === 'function') openCustomerProfile(id);
          }, 200);
        } else if (type === 'invoice') {
          setTimeout(() => {
            if (typeof showInvoice === 'function') showInvoice(id);
          }, 200);
        }
      });
    });
  };

  input.addEventListener('input', (e) => search(e.target.value));
  search('');
  setTimeout(() => input.focus(), 100);
}

// ============================================================
// boot
// ============================================================
async function checkRealConnection() {
  if (!navigator.onLine) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch('/api/health', {
      method: 'GET',
      signal: controller.signal,
      cache: 'no-store'
    });
    clearTimeout(timer);
    return res.ok;
  } catch (e) {
    return false;
  }
}

async function boot() {
  // چک آنلاین واقعی
  state.online = await checkRealConnection();
  updateNetBadge();
  updateOfflineBanner();
  initIoTabs();
  initProductTabs();
  initHistoryFilters();
  initCustomerFilters();
  initPartyTabs();
  initInvoiceFilters();
  schedulePeriodicFlush();
  scheduleOnlineCheck();

  $$('.nav-item').forEach(b => {
    b.addEventListener('click', () => nav(b.dataset.page));
  });

  try {
    const c = await loadCache();
    if (c) await applyCache(c);
  } catch (e) {}

  const lastUserId = localStorage.getItem('anbar_last_user_id');
  const cachedProfileRaw = lastUserId ? localStorage.getItem('anbar_profile_' + lastUserId) : null;

  if (lastUserId && cachedProfileRaw) {
    try {
      const prof = JSON.parse(cachedProfileRaw);
      state.user = { id: lastUserId };
      state.profile = prof;

      if (prof.access_expires_at && new Date(prof.access_expires_at) < new Date()) {
        setTimeout(() => toast('<i class="ph ph-warning"></i> دسترسی شما منقضی شده', 'error'), 2000);
      }

      showApp();

      if (state.online) {
        (async () => {
          try {
            const res = await Promise.race([
              sb.auth.getSession(),
              new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000))
            ]);
            const sess = res && res.data && res.data.session;
            if (sess && sess.user) {
              state.user = sess.user;
              const fresh = await loadProfile(sess.user.id).catch(() => null);
              if (fresh) {
                state.profile = fresh;
                try { localStorage.setItem('anbar_profile_' + sess.user.id, JSON.stringify(fresh)); } catch(e) {}
              }
              flushPending().then(() => loadAll()).catch(() => {});
            } else if (state.online) {
              // فقط اگه واقعاً آنلاین هستیم و نشست نامعتبره، پاک کن
              try { localStorage.removeItem('anbar_profile_' + lastUserId); } catch(e) {}
              try { localStorage.removeItem('anbar_last_user_id'); } catch(e) {}
              showLogin();
            }
          } catch (e) {}
        })();
      }
      return;
    } catch (e) {}
  }

  let session = null;
  if (state.online) {
    try {
      const res = await Promise.race([
        sb.auth.getSession(),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000))
      ]);
      session = (res && res.data && res.data.session) || null;
    } catch (e) {}
  }

  if (session && session.user) {
    state.user = session.user;
    state.profile = await loadProfile(session.user.id).catch(() => null);
    if (state.profile) {
      try { localStorage.setItem('anbar_last_user_id', session.user.id); } catch(e) {}
      try { localStorage.setItem('anbar_profile_' + session.user.id, JSON.stringify(state.profile)); } catch(e) {}
      showApp();
      flushPending().then(() => loadAll()).catch(() => loadAll());
      return;
    }
    if (!state.online) { showLogin(); return; }
    try { await sb.auth.signOut(); } catch(e) {}
  }

  showLogin();
}

sb.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') {
    state.user = null;
    state.profile = null;
    splashHidden = true;
    showLogin();
  }
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./service-worker.js', { updateViaCache: 'none' });
      navigator.serviceWorker.addEventListener('message', (e) => {
        if (e.data && e.data.type === 'CONTENT_UPDATED') window.location.reload();
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) reg.update().catch(() => {});
      });
    } catch (err) {}
  });
}

document.addEventListener('click', function(e) {
  if (e.target.id === 'modalClose') {
    document.getElementById('modal').classList.remove('open');
    return;
  }
  if (e.target.id === 'modal') {
    document.getElementById('modal').classList.remove('open');
  }
}, true);

document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    const m = document.getElementById('modal');
    if (m) m.classList.remove('open');
  }
});

// ═══════════════════════════════════════
// فضای کاری — کلیک روی کارت‌ها
// ═══════════════════════════════════════
window.__workspaceClickBound = true;
document.addEventListener('click', (e) => {
  const tile = e.target.closest('[data-ws]');
  if (!tile) return;
  const action = tile.dataset.ws;
  if (action === 'notes') {
    openNotesScreen(tile.dataset.noteCat || null);
  } else if (action === 'warehouses') {
    openWarehouseManager();
  } else if (action === 'settings') {
    openSettings();
  }
});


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
  ).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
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
  const html = `
    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-storefront"></i> اطلاعات کسب‌وکار</div>
      <div class="form-group">
        <label>نام فروشگاه</label>
        <input id="setShopName" class="form-input" type="text" value="${esc(appSettings.shopName)}">
      </div>
      <div class="form-group">
        <label>آدرس</label>
        <input id="setAddress" class="form-input" type="text" value="${esc(appSettings.address)}">
      </div>
      <div class="form-group">
        <label>تلفن</label>
        <input id="setPhone" class="form-input" type="tel" value="${esc(appSettings.phone)}">
      </div>
    </div>

    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-percent"></i> تنظیمات مالی</div>
      <div class="form-group">
        <label>نرخ مالیات پیش‌فرض (٪)</label>
        <input id="setTaxRate" class="form-input" type="text" inputmode="decimal" value="${appSettings.taxRate}">
      </div>
    </div>

    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-chart-line-up"></i> تنظیمات CRM</div>
      <div class="form-group">
        <label>آستانه VIP (تومان)</label>
        <input id="setVipThreshold" class="form-input" type="text" inputmode="decimal" value="${appSettings.vipThreshold}">
      </div>
      <div class="form-group">
        <label>روزهای عدم فعالیت (برای غیرفعال)</label>
        <input id="setInactiveDays" class="form-input" type="text" inputmode="numeric" value="${appSettings.inactiveDays}">
      </div>
      <div class="form-group">
        <label>روزهای هشدار سررسید</label>
        <input id="setDueWarnDays" class="form-input" type="text" inputmode="numeric" value="${appSettings.dueWarnDays}">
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

    ${isOwner ? `
    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-users-three"></i> مدیریت</div>
      <button id="userManagerBtn2" class="btn-wh-manager" style="background:linear-gradient(135deg,#d97706,#b45309)">
        <i class="ph ph-users-three"></i> مدیریت کاربران
      </button>
    </div>
    ` : ''}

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
        <div style="font-size:11px;color:var(--muted);margin-top:8px;padding-top:8px;border-top:1px dashed rgba(79,70,229,.1)">
          <i class="ph ph-database"></i> پایگاه‌داده: Cloudflare D1<br>
          <i class="ph ph-cloud"></i> میزبانی: Cloudflare Workers<br>
          <i class="ph ph-calendar"></i> آخرین بروزرسانی: ۱۴۰۵/۷/۱۰
        </div>
      </div>
    </div>
  `;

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

loadSettings();

// ═══════════════════════════════════════════════════════════
// گزارش‌ها (فاز ۵)
// ═══════════════════════════════════════════════════════════
window.__reportsInjected = true;

let __reportDateFilter = 'all';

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
  const html = `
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
  `;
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
  const sales = __getFilteredInvoices();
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
  
  const html = `
    <div class="stats-grid" style="margin-bottom:16px">
      <div class="stat-card">
        <span class="stat-label"><i class="ph ph-shopping-bag"></i> درآمد کل</span>
        <b>${faNum(revenue)}</b>
      </div>
      <div class="stat-card">
        <span class="stat-label"><i class="ph ph-coins"></i> بهای تمام‌شده</span>
        <b>${faNum(cost)}</b>
      </div>
      <div class="stat-card">
        <span class="stat-label"><i class="ph ph-trend-up"></i> سود کل</span>
        <b style="color:${profit >= 0 ? 'var(--success)' : 'var(--danger)'}">${faNum(profit)}</b>
      </div>
      <div class="stat-card">
        <span class="stat-label"><i class="ph ph-percent"></i> حاشیه سود</span>
        <b>${faNum(margin)}٪</b>
      </div>
    </div>
    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-receipt"></i> جزئیات</div>
      <div style="font-size:13px;line-height:2;color:var(--muted-dark)">
        <div><b>تعداد فاکتور فروش:</b> ${faNum(sales.length)}</div>
        <div><b>میانگین هر فاکتور:</b> ${sales.length ? faNum(revenue / sales.length) : 0} ت</div>
      </div>
    </div>
  `;
  openModal('گزارش سود و زیان', __getReportFilterBar() + html + 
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
  }).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'profit-report-' + todayISO() + '.csv';
  a.click();
  setTimeout(function() { URL.revokeObjectURL(url); }, 2000);
  toast('<i class="ph ph-check-circle"></i> CSV دانلود شد');
}

// ─── گزارش مقایسه ماهانه ───
function showMonthlyReport() {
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
    return `
      <div style="padding:12px 0;border-bottom:1px dashed rgba(79,70,229,.14)">
        <div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:4px">
          <span>${displayName}</span>
          <span style="color:${profit >= 0 ? 'var(--success)' : 'var(--danger)'}">${faNum(profit)} ت</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted)">
          <span>درآمد: ${faNum(d.revenue)}</span>
          <span>هزینه: ${faNum(d.cost)}</span>
          <span>${faNum(d.count)} فاکتور</span>
        </div>
      </div>
    `;
  }).join('');
  
  let compareHtml = '';
  if (keys.length >= 2) {
    const cur = months[keys[0]], prev = months[keys[1]];
    const diff = cur.revenue - prev.revenue;
    const pct = prev.revenue > 0 ? (diff / prev.revenue * 100) : 0;
    const arrow = diff > 0 ? '▲' : diff < 0 ? '▼' : '—';
    const color = diff > 0 ? 'var(--success)' : diff < 0 ? 'var(--danger)' : 'var(--muted)';
    compareHtml = `
      <div class="stat-card" style="margin-bottom:16px">
        <span class="stat-label">تغییر نسبت به ماه قبل</span>
        <b style="color:${color}">${arrow} ${faNum(Math.abs(pct))}٪</b>
      </div>
    `;
  }
  
  openModal('مقایسه ماهانه', compareHtml + '<div class="settings-section">' + rowsHtml + '</div>');
}

// ─── گزارش کالاهای راکد ───
function showIdleReport() {
  const days = 30;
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
  const listHtml = idle.map(p => `
    <div class="item" style="margin-bottom:8px">
      <div class="item-row">
        <div style="flex:1;min-width:0">
          <div class="item-title">${esc(p.name)}</div>
          <div class="item-sub">موجودی: ${smartQty(totalStockOf(p.id), p.unit)} • ${faNum(p.sale_price)} ت</div>
        </div>
        <div class="stock-badge warn">${faNum(totalStockOf(p.id) * (Number(p.buy_price) || 0))} ت</div>
      </div>
    </div>
  `).join('');
  
  openModal('کالاهای راکد', `
    <div class="stats-grid" style="margin-bottom:16px">
      <div class="stat-card">
        <span class="stat-label">تعداد</span>
        <b>${faNum(idle.length)}</b>
      </div>
      <div class="stat-card">
        <span class="stat-label">ارزش راکد</span>
        <b>${faNum(totalValue)}</b>
      </div>
    </div>
    <div style="font-size:12px;color:var(--muted);margin-bottom:10px">
      کالاهایی که در ${faNum(days)} روز اخیر فروش نداشتن:
    </div>
    ${listHtml}
  `);
}

// ─── گزارش مشتریان غیرفعال ───
function showInactiveReport() {
  const days = 90;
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
    return `
      <div class="item" style="margin-bottom:8px">
        <div class="item-row">
          <div style="flex:1;min-width:0">
            <div class="item-title">${esc(c.name)}</div>
            <div class="item-sub">آخرین خرید: ${toFa(last)} (${faNum(daysAgo)} روز پیش)</div>
          </div>
          <div class="stock-badge bad">غیرفعال</div>
        </div>
      </div>
    `;
  }).join('');
  
  openModal('مشتریان غیرفعال', `
    <div class="settings-section">
      <div style="font-size:12px;color:var(--muted);margin-bottom:10px">
        مشتریانی که بیش از ${faNum(days)} روز خریدی نداشتن:
      </div>
      ${listHtml}
    </div>
  `);
}

// ─── کلیک روی تایل گزارش‌ها ───
document.addEventListener('click', (e) => {
  const tile = e.target.closest('[data-ws="reports"]');
  if (tile) {
    openReportsMenu();
  }
});


// ═══════════════════════════════════════════════════════════
// قابلیت‌های پیشرفته (فاز ۸)
// ═══════════════════════════════════════════════════════════
window.__advancedInjected = true;

// ─── ۱. اسکن بارکد ───
let barcodeReader = null;

function openBarcodeScanner(onResult) {
  const html = `
    <div id="barcodeReader" style="width:100%;height:400px;position:relative;background:#000;border-radius:16px;overflow:hidden"></div>
    <div style="text-align:center;margin-top:12px;color:var(--muted);font-size:12px">
      دوربین را به سمت بارکد بگیرید
    </div>
    <button id="closeBarcode" class="btn-secondary" style="margin-top:12px">بستن</button>
  `;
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
            toast(`<i class="ph ph-check-circle"></i> کالا پیدا شد: ${product.name}`, 'success');
            if (onResult) onResult(product, code);
          } else {
            toast(`<i class="ph ph-info"></i> کالا با بارکد ${code} پیدا نشد`, 'error');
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
      `${outOfStock.length} کالا موجودی صفر دارند`,
      { tag: 'out-of-stock', requireInteraction: true }
    );
  }
  
  if (lowStock.length > 0) {
    sendLocalNotification(
      '🔔 کمبود موجودی',
      `${lowStock.length} کالا به حداقل موجودی رسیده‌اند`,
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
  const html = layout.map((item, idx) => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px dashed rgba(79,70,229,.14)">
      <div style="display:flex;align-items:center;gap:10px">
        <i class="ph ${item.icon || 'ph-square'}" style="font-size:20px;color:var(--primary)"></i>
        <span style="font-weight:700">${item.label}</span>
      </div>
      <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
        <input type="checkbox" data-dash-idx="${idx}" ${item.enabled ? 'checked' : ''} style="width:20px;height:20px">
      </label>
    </div>
  `).join('');
  
  openModal('تنظیمات داشبورد', html + `
    <button id="saveDashLayout" class="btn-save" style="margin-top:16px">
      <i class="ph ph-floppy-disk"></i> ذخیره
    </button>
  `);
  
  document.getElementById('saveDashLayout').addEventListener('click', () => {
    const newLayout = layout.map((item, idx) => {
      const cb = document.querySelector(`[data-dash-idx="${idx}"]`);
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
  
  const listHtml = suggestions.map(s => `
    <div class="item" style="margin-bottom:8px;border-inline-start:3px solid ${s.daysUntilEmpty <= 3 ? 'var(--danger)' : 'var(--warn)'}">
      <div class="item-row">
        <div style="flex:1;min-width:0">
          <div class="item-title">${esc(s.product.name)}</div>
          <div class="item-sub">
            موجودی: ${smartQty(s.current, s.product.unit)} • 
            حداقل: ${faNum(s.min)} • 
            فروش روزانه: ${faNumD(s.dailyRate)}
          </div>
          <div class="item-sub" style="color:${s.daysUntilEmpty <= 3 ? 'var(--danger)' : 'var(--warn)'};font-weight:700">
            ${s.daysUntilEmpty <= 0 ? '❌ تمام شده!' : `⏰ ${faNum(s.daysUntilEmpty)} روز تا اتمام`}
          </div>
        </div>
        <div style="text-align:center;flex-shrink:0">
          <div style="font-size:11px;color:var(--muted)">پیشنهاد سفارش</div>
          <div style="font-size:16px;font-weight:800;color:var(--primary)">${faNum(s.suggestedQty)}</div>
        </div>
      </div>
    </div>
  `).join('');
  
  openModal('سفارش‌گذاری خودکار', `
    <div style="font-size:13px;color:var(--muted);margin-bottom:12px">
      <i class="ph ph-info"></i> ${faNum(suggestions.length)} کالا نیاز به سفارش دارند
    </div>
    ${listHtml}
  `);
}

// ─── ۶. CRM پیشرفته (یادداشت‌های مدیر) ───
function openManagerNotes(customerId) {
  const c = state.customers.find(x => x.id === customerId);
  if (!c) return;
  
  const notes = c.manager_notes || '';
  const html = `
    <div class="form-group">
      <label>یادداشت‌های مدیر</label>
      <textarea id="managerNotes" class="form-input" rows="6" style="min-height:140px" placeholder="یادداشت خصوصی درباره این مشتری...">${esc(notes)}</textarea>
    </div>
    <button id="saveManagerNotes" class="btn-save">
      <i class="ph ph-floppy-disk"></i> ذخیره یادداشت
    </button>
  `;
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
  
  const listHtml = customers.slice(0, 20).map(item => `
    <div class="item" style="margin-bottom:8px">
      <div class="item-row">
        <div style="flex:1;min-width:0">
          <div class="item-title">${esc(item.customer.name)}</div>
          <div class="item-sub">${faNum(item.points)} امتیاز</div>
        </div>
        <div style="text-align:center">
          <span style="font-weight:800;color:${item.tier.color}">${item.tier.name}</span>
          ${item.tier.discount > 0 ? `<div style="font-size:10px;color:var(--muted)">${faNum(item.tier.discount)}٪ تخفیف</div>` : ''}
        </div>
      </div>
    </div>
  `).join('');
  
  openModal('برنامه وفاداری', `
    <div class="settings-section" style="margin-bottom:12px">
      <div style="font-size:12px;color:var(--muted);line-height:1.8">
        <div><b>نحوه امتیازدهی:</b> هر ۱۰۰,۰۰۰ تومان خرید = ۱ امتیاز</div>
        <div><b>🥉 برنزی (۵۰+):</b> ۳٪ تخفیف</div>
        <div><b>🥈 نقره‌ای (۱۰۰+):</b> ۵٪ تخفیف</div>
        <div><b>🥇 طلایی (۲۰۰+):</b> ۷٪ تخفیف</div>
        <div><b>💎 الماس (۵۰۰+):</b> ۱۰٪ تخفیف</div>
      </div>
    </div>
    ${listHtml}
  `);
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
    return `
      <div style="display:flex;flex-direction:column;align-items:center;flex:1">
        <div style="font-size:10px;color:var(--muted);margin-bottom:4px">${faNum(profit)}</div>
        <div style="width:100%;height:${height}px;background:linear-gradient(180deg,var(--primary),var(--accent));border-radius:6px 6px 0 0;min-height:5px"></div>
        <div style="font-size:10px;color:var(--muted);margin-top:4px;white-space:nowrap">${monthName.substring(0, 4)}</div>
      </div>
    `;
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
  
  const topHtml = topProducts.map((p, i) => `
    <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed rgba(79,70,229,.1)">
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-weight:800;color:var(--muted)">${i + 1}.</span>
        <span style="font-weight:700">${esc(p.name)}</span>
      </div>
      <div style="font-weight:800;color:var(--primary)">${faNum(p.total)} ت</div>
    </div>
  `).join('');
  
  openModal('تحلیل پیشرفته', `
    <div class="settings-section">
      <div class="settings-title"><i class="ph ph-chart-bar"></i> فروش ۶ ماه اخیر</div>
      <div style="display:flex;align-items:flex-end;gap:6px;height:200px;padding:10px 0">
        ${barsHtml}
      </div>
    </div>
    <div class="settings-section" style="margin-top:12px">
      <div class="settings-title"><i class="ph ph-trophy"></i> پرفروش‌ترین کالاها</div>
      ${topHtml || '<div class="empty-state" style="padding:20px">داده‌ای موجود نیست</div>'}
    </div>
  `);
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
    return `
      <div class="settings-section" style="margin-bottom:12px">
        <div class="settings-title" style="color:${s.color}">
          <i class="ph ${s.icon}"></i> ${s.label} (${faNum(items.length)})
        </div>
        ${items.map(item => `
          <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px dashed rgba(79,70,229,.08)">
            <span>${esc(item.p.name)}</span>
            <span style="font-size:12px;color:var(--muted)">موجودی: ${faNum(item.stock)}</span>
          </div>
        `).join('')}
      </div>
    `;
  }).join('');
  
  openModal('چرخه عمر کالا', html || '<div class="empty-state">کالایی موجود نیست</div>');
}

// ─── ۱۰. منوی پیشرفته ───
function openAdvancedMenu() {
  const html = `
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
  `;
  openModal('ابزارها', html);
  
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



// ═══════════════════════════════════════════════════════════
// فاز ۵ — گزارش تغییرات، مدیریت فروش، ورود بیومتریک، پشتیبان
// ═══════════════════════════════════════════════════════════
window.__phase5Final = true;

// ─────────── ۵.۱ گزارش تغییرات (Audit Log) ───────────
const AUDIT_KEY = 'anbar_audit_v1';

function auditLog(eventName, details) {
  try {
    const entry = {
      id: newId(),
      ts: new Date().toISOString(),
      user: (state.user && state.user.id) || 'ناشناس',
      event: eventName,
      details: details || {}
    };
    const logs = JSON.parse(localStorage.getItem(AUDIT_KEY) || '[]');
    logs.push(entry);
    if (logs.length > 500) logs.splice(0, logs.length - 500);
    localStorage.setItem(AUDIT_KEY, JSON.stringify(logs));
  } catch(e) { console.warn('audit error:', e); }
}

let __auditSearch = '';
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

  const listHtml = reversed.slice(0, 200).map(function(log) {
    const d = new Date(log.ts);
    const timeStr = d.toLocaleDateString('fa-IR') + ' - ' + d.toLocaleTimeString('fa-IR');
    const detailStr = log.details && Object.keys(log.details).length > 0
      ? '<div class="item-sub" style="font-size:10.5px;color:var(--muted)">' +
        esc(JSON.stringify(log.details)).slice(0, 90) + '</div>'
      : '';
    return '<div class="item" style="margin-bottom:6px;padding:10px 12px">' +
      '<div class="item-row">' +
      '<div style="flex:1;min-width:0">' +
      '<div class="item-title" style="font-size:13px">' + esc(log.event) + '</div>' +
      '<div class="item-sub" style="font-size:11px">' + timeStr + '</div>' +
      detailStr +
      '</div></div></div>';
  }).join('');

  openModal('گزارش تغییرات',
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
  }

  const clr = document.getElementById('clearAuditBtn');
  if (clr) clr.addEventListener('click', function() {
    if (!confirm('همه گزارش‌ها پاک شوند؟')) return;
    localStorage.setItem(AUDIT_KEY, '[]');
    closeModal();
    toast('پاک شد');
  });
}

// ─────────── ۵.۲ مدیریت فروش (CRM) ───────────
const OPP_KEY = 'anbar_opportunities_v1';

const CRM_STAGES = [
  { value: 'lead',        label: 'سرنخ',      color: '#6b7280', prob: 10 },
  { value: 'qualified',   label: 'واجد شرایط', color: '#3b82f6', prob: 30 },
  { value: 'proposal',    label: 'پیشنهاد',    color: '#8b5cf6', prob: 50 },
  { value: 'negotiation', label: 'مذاکره',     color: '#f59e0b', prob: 70 },
  { value: 'won',         label: 'برنده',      color: '#059669', prob: 100 },
  { value: 'lost',        label: 'باخت',       color: '#dc2626', prob: 0 }
];

function getStageInfo(v) {
  return CRM_STAGES.find(function(s) { return s.value === v; }) || CRM_STAGES[0];
}

function getOpps() {
  try { return JSON.parse(localStorage.getItem(OPP_KEY) || '[]'); }
  catch(e) { return []; }
}

function saveOpps(list) {
  localStorage.setItem(OPP_KEY, JSON.stringify(list));
}

function showCRMDashboard() {
  const opps = getOpps();
  const active = opps.filter(function(o) { return o.stage !== 'won' && o.stage !== 'lost'; });
  const won = opps.filter(function(o) { return o.stage === 'won'; });
  const lost = opps.filter(function(o) { return o.stage === 'lost'; });

  const totalValue = active.reduce(function(s, o) { return s + (Number(o.amount) || 0); }, 0);
  const weighted = active.reduce(function(s, o) {
    return s + (Number(o.amount) || 0) * getStageInfo(o.stage).prob / 100;
  }, 0);
  const winRate = (won.length + lost.length) > 0
    ? Math.round(won.length / (won.length + lost.length) * 100) : 0;

  const pipelineHtml = CRM_STAGES.map(function(stage) {
    const list = opps.filter(function(o) { return o.stage === stage.value; });
    const val = list.reduce(function(s, o) { return s + (Number(o.amount) || 0); }, 0);
    const pct = totalValue > 0 ? (val / totalValue * 100) : 0;
    return '<div style="margin-bottom:10px">' +
      '<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">' +
      '<span style="font-weight:700;color:' + stage.color + '">' + stage.label + ' (' + faNum(list.length) + ')</span>' +
      '<span>' + faNum(val) + ' ت (' + faNum(Math.round(pct)) + '٪)</span>' +
      '</div>' +
      '<div style="height:10px;background:rgba(79,70,229,.1);border-radius:5px;overflow:hidden;position:relative">' +
      '<div style="width:' + pct + '%;height:100%;background:' + stage.color + ';border-radius:5px;transition:width .4s;box-shadow:0 0 8px ' + stage.color + '40"></div>' +
      '</div></div>';
  }).join('');

  const listHtml = active.slice(0, 20).map(function(o) {
    const st = getStageInfo(o.stage);
    const c = state.customers.find(function(x) { return x.id === o.customer_id; });
    return '<div class="item" style="margin-bottom:8px;border-inline-start:3px solid ' + st.color + '">' +
      '<div class="item-row">' +
      '<div style="flex:1;min-width:0">' +
      '<div class="item-title" style="font-size:13px">' + esc(o.title) + '</div>' +
      '<div class="item-sub">' + esc(c ? c.name : '—') + ' • ' + faNum(o.amount) + ' ت</div>' +
      '<div class="item-sub" style="font-size:11px;color:' + st.color + '">' + st.label + ' • ' + faNum(st.prob) + '٪</div>' +
      '</div>' +
      '<button class="btn-icon cardex" data-opp-adv="' + o.id + '" title="مرحله بعد"><i class="ph ph-arrow-left"></i></button>' +
      '<button class="btn-icon danger" data-opp-del="' + o.id + '" title="حذف"><i class="ph ph-trash"></i></button>' +
      '</div></div>';
  }).join('');

  openModal('مدیریت فروش',
    '<button id="addOppBtn" class="btn-save" style="margin-bottom:16px"><i class="ph ph-plus"></i> فرصت فروش جدید</button>' +
    '<div class="stats-grid" style="margin-bottom:16px">' +
    '<div class="stat-card"><span class="stat-label">فعال</span><b>' + faNum(active.length) + '</b></div>' +
    '<div class="stat-card"><span class="stat-label">ارزش کل</span><b>' + faNum(totalValue) + '</b></div>' +
    '<div class="stat-card"><span class="stat-label">پیش‌بینی</span><b>' + faNum(weighted) + '</b></div>' +
    '<div class="stat-card"><span class="stat-label">نرخ برد</span><b>' + faNum(winRate) + '٪</b></div>' +
    '</div>' +
    '<div class="settings-section"><div class="settings-title"><i class="ph ph-funnel"></i> قیف فروش</div>' + pipelineHtml + '</div>' +
    '<div class="settings-section" style="margin-top:12px"><div class="settings-title"><i class="ph ph-list"></i> فرصت‌های فعال</div>' +
    (listHtml || '<div class="empty-state" style="padding:20px"><i class="ph ph-funnel"></i>فرصتی ثبت نشده</div>') + '</div>');

  // رویدادها
  const addBtn = document.getElementById('addOppBtn');
  if (addBtn) addBtn.addEventListener('click', showAddOpportunityForm);

  document.querySelectorAll('[data-opp-adv]').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const id = btn.dataset.oppAdv;
      const list = getOpps();
      const opp = list.find(function(o) { return o.id === id; });
      if (!opp) return;
      const idx = CRM_STAGES.findIndex(function(s) { return s.value === opp.stage; });
      const next = CRM_STAGES[Math.min(idx + 1, CRM_STAGES.length - 1)];
      if (next.value === opp.stage) return;
      opp.stage = next.value;
      opp.probability = next.prob;
      saveOpps(list);
      auditLog('تغییر مرحله فرصت', { title: opp.title, from: opp.stage, to: next.value });
      toast('<i class="ph ph-check-circle"></i> ' + next.label, 'success');
      closeModal();
      setTimeout(showCRMDashboard, 300);
    });
  });

  document.querySelectorAll('[data-opp-del]').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const id = btn.dataset.oppDel;
      if (!confirm('این فرصت حذف شود؟')) return;
      const list = getOpps().filter(function(o) { return o.id !== id; });
      saveOpps(list);
      auditLog('حذف فرصت', { id: id });
      closeModal();
      setTimeout(showCRMDashboard, 300);
    });
  });
}

function showAddOpportunityForm() {
  const custOpts = state.customers.length > 0
    ? state.customers.map(function(c) {
        return '<option value="' + c.id + '">' + esc(c.name) + '</option>';
      }).join('')
    : '<option value="">— مشتری ثبت نشده —</option>';

  const stageOpts = CRM_STAGES.slice(0, 4).map(function(s) {
    return '<option value="' + s.value + '">' + s.label + '</option>';
  }).join('');

  const html =
    '<div class="form-group"><label>عنوان *</label>' +
    '<input id="oppTitle" class="form-input" type="text" placeholder="مثلاً خرید ۵ تن نایلون"></div>' +
    '<div class="form-group"><label>مشتری</label>' +
    '<select id="oppCustomer" class="form-input">' + custOpts + '</select></div>' +
    '<div class="form-row">' +
    '<div class="form-group"><label>مبلغ (تومان)</label>' +
    '<input id="oppAmount" class="form-input" type="text" inputmode="decimal" value="0"></div>' +
    '<div class="form-group"><label>احتمال (٪)</label>' +
    '<input id="oppProb" class="form-input" type="text" inputmode="numeric" value="30"></div>' +
    '</div>' +
    '<div class="form-group"><label>مرحله</label>' +
    '<select id="oppStage" class="form-input">' + stageOpts + '</select></div>' +
    '<div class="form-group"><label>یادداشت</label>' +
    '<textarea id="oppNote" class="form-input" rows="3"></textarea></div>' +
    '<button id="saveOppBtn" class="btn-save"><i class="ph ph-floppy-disk"></i> ذخیره</button>';

  openModal('فرصت فروش جدید', html);

  document.getElementById('saveOppBtn').addEventListener('click', function() {
    const title = document.getElementById('oppTitle').value.trim();
    if (!title) { toast('عنوان را وارد کن'); return; }

    const list = getOpps();
    const newOpp = {
      id: newId(),
      title: title,
      customer_id: document.getElementById('oppCustomer').value || null,
      amount: parseNum(document.getElementById('oppAmount').value),
      probability: parseNum(document.getElementById('oppProb').value),
      stage: document.getElementById('oppStage').value,
      note: document.getElementById('oppNote').value.trim(),
      created_at: new Date().toISOString()
    };
    list.push(newOpp);
    saveOpps(list);
    auditLog('ایجاد فرصت', { title: title, amount: newOpp.amount });
    toast('<i class="ph ph-check-circle"></i> ثبت شد', 'success');
    closeModal();
    setTimeout(showCRMDashboard, 300);
  });
}

// ─────────── ۵.۳ پشتیبان تلگرام ───────────
const TG_KEY = 'anbar_tg_backup_v1';

function showBackupSettings() {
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
    '</div>' +
    '<div class="settings-section">' +
    '<div class="settings-title"><i class="ph ph-telegram-logo"></i> پشتیبان خودکار تلگرام</div>' +
    '<div style="font-size:13px;color:var(--muted-dark);line-height:1.8;margin-bottom:14px">' +
    'هر روز ساعت <b>۲ بامداد</b> به وقت ایران، یک نسخه پشتیبان از تمام داده‌ها به تلگرام شما ارسال می‌شود.' +
    '</div>' +
    '<div style="padding:12px;background:rgba(79,70,229,.06);border-radius:12px;margin-bottom:14px;font-size:12px;color:var(--muted-dark);line-height:1.8">' +
    '<b>📌 راه‌اندازی:</b><br>' +
    '1. ربات تلگرام ساخته شود (از @BotFather)<br>' +
    '2. توکن ربات و Chat ID روی سرور ذخیره شود<br>' +
    '3. سپس این دکمه فعال شود' +
    '</div>' +
    (enabled
      ? '<div style="padding:12px;background:rgba(5,150,105,.08);border-radius:12px;margin-bottom:12px">' +
        '<div style="display:flex;align-items:center;gap:8px;color:var(--success);font-weight:700">' +
        '<i class="ph ph-check-circle" style="font-size:20px"></i><span>فعال است</span>' +
        '</div></div>' +
        '<button id="testBkBtn" class="btn-wh-manager" style="margin-bottom:8px"><i class="ph ph-paper-plane"></i> ارسال پشتیبان آزمایشی</button>' +
        '<button id="disableBkBtn" class="btn-secondary"><i class="ph ph-x"></i> غیرفعال کردن</button>'
      : '<button id="enableBkBtn" class="btn-save"><i class="ph ph-telegram-logo"></i> فعال‌سازی پشتیبان</button>'
    ) +
    '</div>' +
    '<div class="settings-section" style="margin-top:16px">' +
    '<div class="settings-title"><i class="ph ph-upload-simple"></i> بازیابی از فایل بکاپ</div>' +
    '<div style="font-size:12.5px;color:var(--muted-dark);line-height:1.8;margin-bottom:12px">' +
    'فایل JSON بکاپ را انتخاب کنید تا داده‌ها برگردند.' +
    '</div>' +
    '<button class="btn-wh-manager" data-restore-backup style="background:linear-gradient(135deg,#dc2626,#991b1b)">' +
    '<i class="ph ph-upload-simple"></i> انتخاب فایل بکاپ' +
    '</button>' +
    '</div>';

  openModal('پشتیبان تلگرام', html);

  const eb = document.getElementById('enableBkBtn');
  if (eb) eb.addEventListener('click', function() {
    localStorage.setItem(TG_KEY, 'true');
    auditLog('فعال‌سازی پشتیبان تلگرام', {});
    toast('<i class="ph ph-check-circle"></i> فعال شد — هر روز ساعت ۲ بامداد', 'success');
    closeModal();
    setTimeout(showBackupSettings, 300);
  });

  const db = document.getElementById('disableBkBtn');
  if (db) db.addEventListener('click', function() {
    localStorage.removeItem(TG_KEY);
    toast('غیرفعال شد');
    closeModal();
  });

  const tb = document.getElementById('testBkBtn');
  if (tb) tb.addEventListener('click', async function() {
    tb.disabled = true;
    const orig = tb.innerHTML;
    tb.innerHTML = '<i class="ph ph-hourglass"></i> در حال ارسال...';

    try {

// ─── دسترسی به توکن احراز هویت ───
function getToken() {
  try {
    const raw = localStorage.getItem('anbar_auth_v1');
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && data.token ? data.token : null;
  } catch(e) { return null; }
}

      const token = getToken();
      const res = await fetch('/api/backup/telegram', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        }
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        localStorage.setItem('anbar_last_telegram_backup', String(Date.now()));
        toast('<i class="ph ph-check-circle"></i> پشتیبان ارسال شد', 'success');
      } else {
        toast('<i class="ph ph-warning"></i> خطا: ' + (data.error || 'ارسال نشد'), 'error');
      }
    } catch(e) {
      console.error('backup error:', e);
      toast('<i class="ph ph-warning"></i> خطا در اتصال به سرور', 'error');
    } finally {
      tb.disabled = false;
      tb.innerHTML = orig;
    }
  });
}

// ─────────── ثبت لاگ برای عملیات اصلی ───────────
(function() {
  if (typeof window.__auditPushOpHooked === 'undefined') {
    window.__auditPushOpHooked = true;
    const _origPushOp = pushOp;
    window.pushOp = async function(op) {
      try {
        auditLog('عملیات: ' + op.type, {
          id: op.payload && op.payload.id ? String(op.payload.id).slice(0, 8) : null
        });
      } catch(e) {}
      return _origPushOp(op);
    };
  }
})();

// ─────────── اتصال تایل‌ها ───────────
document.addEventListener('click', function(e) {
  if (e.target.closest('[data-ws="audit"]')) showAuditLog();
  else if (e.target.closest('[data-ws="crm"]')) showCRMDashboard();
  else if (e.target.closest('[data-ws="backup"]')) showBackupSettings();
});

// ─────────── راه‌اندازی ───────────
setTimeout(function() {
  if (!localStorage.getItem(AUDIT_KEY)) localStorage.setItem(AUDIT_KEY, '[]');
  if (!localStorage.getItem(OPP_KEY)) localStorage.setItem(OPP_KEY, '[]');
  auditLog('باز شدن برنامه', {});
}, 2500);



// ═══════════════════════════════════════════════════════════
// بازیابی از فایل بکاپ (fix-39)
// ═══════════════════════════════════════════════════════════
window.__restoreBackupInjected = true;

function showRestoreBackupDialog() {
  const html =
    '<div class="settings-section">' +
    '<div class="settings-title"><i class="ph ph-upload-simple"></i> بازیابی از فایل بکاپ</div>' +
    '<div style="font-size:13px;color:var(--muted-dark);line-height:1.8;margin-bottom:14px">' +
    'فایل JSON بکاپ را انتخاب کنید تا داده‌ها به اپ برگردند.' +
    '</div>' +
    '<div style="padding:12px;background:rgba(220,38,38,.08);border-radius:12px;margin-bottom:14px;font-size:12px;color:#991b1b;line-height:1.8">' +
    '<b>⚠️ توجه:</b><br>' +
    '• داده‌های فعلی <b>جایگزین</b> می‌شوند<br>' +
    '• توصیه می‌شود قبل از بازیابی، یک بکاپ جدید بگیرید<br>' +
    '• در صورت خطا، امکان بازگشت وجود ندارد' +
    '</div>' +
    '<label class="btn-wh-manager" style="display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer">' +
    '<i class="ph ph-file-arrow-up"></i> انتخاب فایل بکاپ' +
    '<input id="restoreFileInput" type="file" accept="application/json,.json" style="display:none">' +
    '</label>' +
    '<div id="restoreStatus" style="margin-top:12px;font-size:13px;text-align:center;color:var(--muted)"></div>' +
    '</div>';
  
  openModal('بازیابی از بکاپ', html);
  
  const input = document.getElementById('restoreFileInput');
  const status = document.getElementById('restoreStatus');
  
  input.addEventListener('change', async function(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    status.innerHTML = '<i class="ph ph-hourglass"></i> در حال خواندن فایل...';
    
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      // تشخیص فرمت بکاپ
      let backupData;
      if (data.tables && typeof data.tables === 'object') {
        // فرمت Worker (sendTelegramBackup)
        backupData = data.tables;
      } else if (data.products !== undefined) {
        // فرمت اپ (exportBackup)
        backupData = data;
      } else {
        throw new Error('فرمت فایل نامشخص است');
      }
      
      const products = backupData.products || [];
      const customers = backupData.customers || [];
      const invoices = backupData.invoices || [];
      const warehouses = backupData.warehouses || [];
      
      status.innerHTML = 
        '<div style="padding:12px;background:rgba(79,70,229,.06);border-radius:12px;text-align:right;margin-bottom:12px">' +
        '<div style="font-weight:800;margin-bottom:8px">📦 محتوای فایل:</div>' +
        '<div style="font-size:12px;line-height:2">' +
        '• کالاها: <b>' + products.length + '</b><br>' +
        '• مشتریان: <b>' + customers.length + '</b><br>' +
        '• فاکتورها: <b>' + invoices.length + '</b><br>' +
        '• انبارها: <b>' + warehouses.length + '</b>' +
        '</div></div>' +
        '<button id="confirmRestore" class="btn-save" style="margin-bottom:8px"><i class="ph ph-warning"></i> تأیید و بازیابی</button>' +
        '<button id="cancelRestore" class="btn-secondary">انصراف</button>';
      
      // دکمه تأیید
      document.getElementById('confirmRestore').addEventListener('click', async function() {
        await performRestore(backupData);
      });
      
      document.getElementById('cancelRestore').addEventListener('click', function() {
        status.innerHTML = '';
        input.value = '';
      });
      
    } catch(err) {
      console.error('restore parse error:', err);
      status.innerHTML = '<div style="color:var(--danger);font-weight:700;padding:12px">❌ ' + (err.message || 'خطا در خواندن فایل') + '</div>';
      input.value = '';
    }
  });
}

async function performRestore(backupData) {
  const status = document.getElementById('restoreStatus');
  if (status) status.innerHTML = '<i class="ph ph-hourglass"></i> در حال بازیابی...';
  
  try {
    const token = getToken();
    const res = await fetch('/api/restore', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (token || '')
      },
      body: JSON.stringify(backupData)
    });
    
    const result = await res.json();
    
    if (res.ok && result.ok) {
      auditLog('بازیابی از بکاپ', { tables: Object.keys(backupData).length });
      toast('<i class="ph ph-check-circle"></i> بازیابی انجام شد — در حال بارگذاری مجدد...', 'success');
      
      // پاک کردن کش و رفرش
      setTimeout(async function() {
        try {
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map(k => caches.delete(k)));
          }
        } catch(e) {}
        location.reload();
      }, 1500);
    } else {
      throw new Error(result.error || 'خطا در بازیابی');
    }
  } catch(err) {
    console.error('restore error:', err);
    if (status) {
      status.innerHTML = '<div style="color:var(--danger);font-weight:700;padding:12px">❌ ' + (err.message || 'خطا') + '</div>';
    }
    toast('<i class="ph ph-warning"></i> خطا: ' + (err.message || ''), 'error');
  }
}

// ─── اضافه کردن دکمه در تنظیمات ───
(function() {
  const origShowBackupSettings = window.showBackupSettings;
  if (origShowBackupSettings) return;
  
  // به‌جای دست زدن به showBackupSettings، توی تایل backup، دکمه بازیابی اضافه می‌کنیم
  document.addEventListener('click', function(e) {
    if (e.target.closest('[data-restore-backup]')) {
      showRestoreBackupDialog();
    }
  });
})();



// ═══════════════════════════════════════════════════════════
// Back Button — روش امن (fix-81)
// هیچ تابعی رو تغییر نمی‌ده
// ═══════════════════════════════════════════════════════════
window.__backBtnSafe = true;

(function() {
  // صبر کن DOM آماده بشه
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBackBtn);
  } else {
    initBackBtn();
  }

  function initBackBtn() {
    // ─── تنظیم state اولیه ───
    window.__anbarPage = 'dashboard';
    window.__modalStateActive = false;

    try {
      history.replaceState({ anbar: true, page: 'dashboard' }, '');
    } catch(e) { console.warn('[back] replaceState error:', e); }

    // ─── ۱. گرفتن کلیک روی nav-item ها (capture) ───
    document.addEventListener('click', function(e) {
      const navBtn = e.target.closest('.nav-item');
      if (!navBtn) return;
      const page = navBtn.dataset.page;
      if (!page) return;
      if (page === window.__anbarPage) return;

      window.__anbarPage = page;
      try {
        history.pushState({ anbar: true, page: page }, '');
      } catch(err) { console.warn('[back] pushState error:', err); }
    }, true); // ← capture phase: قبل از listener اصلی اجرا میشه

    // ─── ۲. Monitor مودال با MutationObserver ───
    const modalEl = document.getElementById('modal');
    if (modalEl) {
      let wasOpen = false;
      const observer = new MutationObserver(function() {
        const isOpen = modalEl.classList.contains('open');
        if (isOpen && !wasOpen) {
          // مودال باز شد
          wasOpen = true;
          window.__modalStateActive = true;
          try {
            history.pushState({ anbar: true, modal: true }, '');
          } catch(e) {}
        } else if (!isOpen && wasOpen) {
          // مودال بسته شد
          wasOpen = false;
          window.__modalStateActive = false;
          // اگه با دکمه ضربدر بسته شد، state رو هم برگردون
          if (history.state && history.state.modal) {
            try { history.back(); } catch(e) {}
          }
        }
      });
      observer.observe(modalEl, { attributes: true, attributeFilter: ['class'] });
    }

    // ─── ۳. دکمه back ───
    window.addEventListener('popstate', function(e) {
      const state = e.state;

      // الف) مودال بازه؟ ببند و بمون
      const modal = document.getElementById('modal');
      if (modal && modal.classList.contains('open')) {
        modal.classList.remove('open');
        window.__modalStateActive = false;
        // اگه state جدید صفحه ست، برو بهش
        if (state && state.anbar && state.page) {
          window.__anbarPage = state.page;
          nav(state.page);
        }
        return;
      }

      // ب) state صفحه داره؟ برو بهش
      if (state && state.anbar && state.page) {
        if (state.page !== window.__anbarPage) {
          window.__anbarPage = state.page;
          nav(state.page);
        }
        return;
      }

      // ج) state نداره → بذار مرورگر از اپ خارج بشه
    });
  }
})();



// ═══════════════════════════════════════════════════════════
// Dark Mode Toggle (fix-84)
// ═══════════════════════════════════════════════════════════
window.__themeToggleInjected = true;

function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'auto') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', theme);
  }
  // آیکون رو عوض کن
  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    const icon = btn.querySelector('i');
    if (icon) {
      const effectiveTheme = theme === 'auto'
        ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : theme;
      icon.className = effectiveTheme === 'dark' ? 'ph ph-sun' : 'ph ph-moon';
    }
  }
}

function initTheme() {
  const saved = localStorage.getItem('anbar_theme') || 'auto';
  applyTheme(saved);
}

function toggleTheme() {
  const current = localStorage.getItem('anbar_theme') || 'auto';
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

  // چرخه: auto → dark → light → auto
  let next;
  if (current === 'auto') {
    next = systemDark ? 'light' : 'dark';
  } else if (current === 'dark') {
    next = 'light';
  } else {
    next = 'auto';
  }

  localStorage.setItem('anbar_theme', next);
  applyTheme(next);

  const labels = { auto: 'خودکار', dark: 'تاریک', light: 'روشن' };
  if (typeof toast === 'function') {
    toast('<i class="ph ph-palette"></i> تم: ' + labels[next]);
  }
}

document.addEventListener('DOMContentLoaded', initTheme);
if (document.readyState !== 'loading') initTheme();

document.addEventListener('click', function(e) {
  if (e.target.closest('#themeToggleBtn')) {
    toggleTheme();
  }
});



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


boot();
window.__offlineIconInjected = true;

window.__todayTasksInjected = true;

window.__todayTasksV2 = true;

// ═══════════════════════════════════════════════════════════
// مرجوعی (Return Invoice) — fix-100
// ═══════════════════════════════════════════════════════════
window.__returnInjected = true;

function startReturn() {
  const html = `
    <div class="form-group">
      <label>نوع مرجوعی</label>
      <select id="retType" class="form-input">
        <option value="return_sale">مرجوعی از مشتری (فروش)</option>
        <option value="return_purchase">مرجوعی به تأمین‌کننده (خرید)</option>
      </select>
    </div>
    <div class="form-group">
      <label>فاکتور اصلی *</label>
      <select id="retInvoiceId" class="form-input">
        <option value="">— انتخاب فاکتور —</option>
      </select>
    </div>
    <button id="retNextBtn" class="btn-save" style="margin-top:10px"><i class="ph ph-arrow-left"></i> ادامه</button>
  `;
  openModal('انتخاب فاکتور برای مرجوعی', html);
  
  const retType = document.getElementById('retType');
  const retInv = document.getElementById('retInvoiceId');
  
  const updateInvoices = () => {
    const type = retType.value;
    const mainType = type === 'return_sale' ? 'sale' : 'purchase';
    const list = state.invoices.filter(i => i.type === mainType && i.status === 'issued');
    retInv.innerHTML = '<option value="">— انتخاب فاکتور —</option>' + 
      list.map(i => `<option value="${i.id}">#${faNum(i.no)} - ${esc(i.customer_name || '—')} - ${faNum(i.final)} ت</option>`).join('');
  };
  
  retType.addEventListener('change', updateInvoices);
  updateInvoices();
  
  document.getElementById('retNextBtn').addEventListener('click', () => {
    const invId = retInv.value;
    if (!invId) { toast('فاکتور را انتخاب کن'); return; }
    const origInv = state.invoices.find(i => i.id === invId);
    if (!origInv) return;
    
    closeModal();
    setTimeout(() => openReturnBuilder(origInv, retType.value), 200);
  });
}

function openReturnBuilder(origInv, returnType) {
  const items = invoiceItemsOf(origInv.id);
  const isSale = returnType === 'return_sale';
  
  const html = `
    <div class="inv-section" style="border-inline-start:3px solid #ef4444">
      <div class="inv-section-title" style="color:#dc2626">
        <i class="ph ph-arrow-u-down-left"></i> ${isSale ? 'مرجوعی از مشتری' : 'مرجوعی به تأمین‌کننده'}
      </div>
      <div style="font-size:13px;margin-bottom:10px;color:var(--muted-dark)">
        بابت فاکتور #${faNum(origInv.no)} - ${esc(origInv.customer_name || '—')}
      </div>
    </div>

    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-list"></i> انتخاب اقلام برای مرجوعی</div>
      <div id="retItems"></div>
      <div class="inv-totals" style="background:transparent;padding:0;margin-top:10px">
        <div class="inv-totals-row final"><span>مبلغ مرجوعی</span><b id="retTotal">۰ ت</b></div>
      </div>
    </div>

    <div class="inv-section">
      <div class="inv-section-title"><i class="ph ph-warehouse"></i> انبار</div>
      <select id="retWarehouse" class="form-input">
        ${state.warehouses.map(w => `<option value="${w.id}" ${origInv.warehouse_id === w.id ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}
      </select>
    </div>

    <button id="retSaveBtn" class="btn-save" style="background:linear-gradient(135deg,#ef4444,#dc2626)">
      <i class="ph ph-floppy-disk"></i> ثبت مرجوعی
    </button>
    <button id="retCancelBtn" class="btn-secondary">انصراف</button>
  `;
  
  openModal('ثبت مرجوعی', html);
  
  const itemsBox = document.getElementById('retItems');
  itemsBox.innerHTML = items.map((it, idx) => `
    <div class="inv-item" style="margin-bottom:8px">
      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-bottom:6px">
        <input type="checkbox" class="ret-check" data-idx="${idx}" style="width:18px;height:18px">
        <span style="font-weight:800">${esc(it.product_name)}</span>
      </label>
      <div class="inv-item-fields" style="opacity:0.4;pointer-events:none" id="ret-fields-${idx}">
        <div><label>مقدار (از ${faNumD(it.qty)} ${esc(it.unit)})</label>
          <input type="text" inputmode="decimal" class="ret-qty" data-idx="${idx}" value="0">
        </div>
        <div><label>قیمت واحد</label>
          <input type="text" value="${faNum(it.piece_price)}" readonly disabled>
        </div>
      </div>
    </div>
  `).join('');
  
  const updateTotal = () => {
    let total = 0;
    document.querySelectorAll('.ret-check').forEach(cb => {
      if (cb.checked) {
        const idx = Number(cb.dataset.idx);
        const qtyInput = document.querySelector('.ret-qty[data-idx="' + idx + '"]');
        const qty = parseNum(qtyInput.value);
        if (qty > 0) total += qty * (items[idx].piece_price || 0);
      }
    });
    document.getElementById('retTotal').textContent = faNum(total) + ' ت';
  };
  
  document.querySelectorAll('.ret-check').forEach(cb => {
    cb.addEventListener('change', (e) => {
      const idx = Number(e.target.dataset.idx);
      const fields = document.getElementById('ret-fields-' + idx);
      if (e.target.checked) {
        fields.style.opacity = '1';
        fields.style.pointerEvents = 'auto';
        const qtyInput = document.querySelector('.ret-qty[data-idx="' + idx + '"]');
        qtyInput.value = items[idx].qty;
        updateTotal();
      } else {
        fields.style.opacity = '0.4';
        fields.style.pointerEvents = 'none';
        document.querySelector('.ret-qty[data-idx="' + idx + '"]').value = '0';
        updateTotal();
      }
    });
  });
  
  document.querySelectorAll('.ret-qty').forEach(inp => {
    inp.addEventListener('input', updateTotal);
  });
  
  document.getElementById('retCancelBtn').addEventListener('click', closeModal);
  
  document.getElementById('retSaveBtn').addEventListener('click', async () => {
    const whId = document.getElementById('retWarehouse').value;
    const retItems = [];
    let total = 0;
    
    document.querySelectorAll('.ret-check').forEach(cb => {
      if (cb.checked) {
        const idx = Number(cb.dataset.idx);
        const qty = parseNum(document.querySelector('.ret-qty[data-idx="' + idx + '"]').value);
        if (qty > 0) {
          const orig = items[idx];
          const finalTotal = qty * (orig.piece_price || 0);
          retItems.push({
            id: newId(), product_id: orig.product_id, product_name: orig.product_name,
            unit: orig.unit, qty: qty, piece_qty: qty, piece_price: orig.piece_price,
            price: orig.piece_price, total: finalTotal, final_total: finalTotal,
            total_before_discount: finalTotal, discount_amount: 0
          });
          total += finalTotal;
        }
      }
    });
    
    if (retItems.length === 0) { toast('حداقل یک کالا انتخاب کن'); return; }
    
    const btn = document.getElementById('retSaveBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-hourglass"></i> ثبت...';
    
    const invoiceId = newId();
    const invoiceNo = nextInvoiceNo();
    const now = new Date();
    
    const invoice = {
      id: invoiceId, no: invoiceNo, type: returnType,
      related_invoice_id: origInv.id,
      customer_id: origInv.customer_id, customer_name: origInv.customer_name,
      warehouse_id: whId, date_fa: now.toLocaleDateString('fa-IR'), date_iso: todayISO(),
      sum: total, discount: 0, tax: 0, final: total, paid_amount: 0,
      payment_type: 'cash', due_date: null, status: 'issued',
      note: 'مرجوعی بابت فاکتور #' + origInv.no,
      created_by: state.user?.id || null
    };
    
    const stockOps = retItems.map(it => ({
      product_id: it.product_id, warehouse_id: whId,
      delta: isSale ? it.qty : -it.qty
    }));
    
    const res = await pushOp({
      type: 'invoice_upsert',
      payload: { invoice, items: retItems },
      stockOps
    });
    
    if (res.error) {
      toast('<i class="ph ph-warning"></i> خطا: ' + (res.error.message || ''), 'error');
      btn.disabled = false;
      btn.innerHTML = '<i class="ph ph-floppy-disk"></i> ثبت مرجوعی';
      return;
    }
    
    toast('<i class="ph ph-check-circle"></i> مرجوعی ثبت شد', 'success');
    closeModal();
    renderInvoices();
  });
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#returnInvoiceBtn')) {
    startReturn();
  }
});

// ═══════════════════════════════════════════════════════════
// باکس بدهی نهایی
// ═══════════════════════════════════════════════════════════
function renderCustomerDebtInForm(customerId, currentTotal) {
  const cust = state.customers.find(x => x.id === customerId);
  if (!cust) return;
  const bal = customerBalance(customerId);
  const newTotal = bal.balance + currentTotal;
  const isOverLimit = cust.credit_limit > 0 && newTotal > cust.credit_limit;
  
  const html = '<div style="margin-top:12px;padding:12px;border-radius:12px;font-size:13px;border:1.5px solid ' + (isOverLimit ? '#dc2626' : '#3b82f6') + ';background:' + (isOverLimit ? 'rgba(220,38,38,.05)' : 'rgba(59,130,246,.05)') + '">' +
      '<div style="font-weight:800;margin-bottom:8px;color:' + (isOverLimit ? '#dc2626' : '#1e293b') + '"><i class="ph ph-chart-bar"></i> وضعیت حساب مشتری</div>' +
      '<div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>بدهی قبلی:</span><b>' + faNum(bal.balance) + ' ت</b></div>' +
      '<div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>این فاکتور:</span><b>' + faNum(currentTotal) + ' ت</b></div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px dashed rgba(0,0,0,.1)"><span>بدهی کل:</span><b style="font-size:15px">' + faNum(newTotal) + ' ت</b></div>' +
      (isOverLimit ? '<div style="margin-top:8px;color:#dc2626;font-weight:800;font-size:12px"><i class="ph ph-warning"></i> از سقف اعتبار عبور کرد!</div>' : '') +
    '</div>';
  
  const box = document.getElementById('invCustomerDebtBox');
  if (box) box.innerHTML = html;
}

window.__printDebtInjected = true;
