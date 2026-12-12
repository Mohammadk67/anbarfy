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
// ۱. ساخت theme.css (فایل جدید)
// ═══════════════════════════════════════════
const themePath = path.join(__dirname, '..', 'public', 'theme.css');

const themeCSS = `/* ═══════════════════════════════════════════════════════════
   theme.css — Apple Glass + Dark Mode + Accent Borders
   این فایل بعد از style.min.css لود می‌شود و فقط override می‌کند
   ═══════════════════════════════════════════════════════════ */

/* ─── CSS Variables — حالت روشن (پیش‌فرض) ─── */
:root {
  /* رنگ‌های پایه */
  --theme-bg: #eef2ff;
  --theme-bg-2: #faf5ff;
  --theme-surface: rgba(255, 255, 255, 0.72);
  --theme-surface-solid: #ffffff;
  --theme-surface-hover: rgba(255, 255, 255, 0.85);
  --theme-text: #0f0d2e;
  --theme-text-muted: #6b7280;
  --theme-text-soft: #4b5563;
  --theme-border: rgba(255, 255, 255, 0.95);
  --theme-border-soft: rgba(79, 70, 229, 0.12);
  --theme-shadow: 0 8px 32px rgba(79, 70, 229, 0.08);
  --theme-shadow-lg: 0 20px 60px rgba(79, 70, 229, 0.12);
  --theme-blur: 24px;
  --theme-saturate: 180%;

  /* رنگ‌های accent */
  --theme-primary: #4f46e5;
  --theme-accent: #8b5cf6;
  --theme-success: #059669;
  --theme-danger: #dc2626;
  --theme-warn: #d97706;

  /* نوار متناقض (Contrast Accent) */
  --accent-bar-color: #0f0d2e;  /* روشن → تیره */
  --accent-bar-width: 4px;
  --accent-bar-radius: 4px;
}

/* ─── Dark Mode — خودکار بر اساس تنظیمات سیستم ─── */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --theme-bg: #0f172a;
    --theme-bg-2: #1e1b4b;
    --theme-surface: rgba(30, 41, 59, 0.72);
    --theme-surface-solid: #1e293b;
    --theme-surface-hover: rgba(30, 41, 59, 0.85);
    --theme-text: #e5e7eb;
    --theme-text-muted: #94a3b8;
    --theme-text-soft: #cbd5e1;
    --theme-border: rgba(255, 255, 255, 0.12);
    --theme-border-soft: rgba(139, 92, 246, 0.2);
    --theme-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    --theme-shadow-lg: 0 20px 60px rgba(0, 0, 0, 0.5);
    --accent-bar-color: #fbbf24;  /* تاریک → روشن */
  }
}

/* ─── Dark Mode — دستی (وقتی کاربر سوییچ می‌زنه) ─── */
:root[data-theme="dark"] {
  --theme-bg: #0f172a;
  --theme-bg-2: #1e1b4b;
  --theme-surface: rgba(30, 41, 59, 0.72);
  --theme-surface-solid: #1e293b;
  --theme-surface-hover: rgba(30, 41, 59, 0.85);
  --theme-text: #e5e7eb;
  --theme-text-muted: #94a3b8;
  --theme-text-soft: #cbd5e1;
  --theme-border: rgba(255, 255, 255, 0.12);
  --theme-border-soft: rgba(139, 92, 246, 0.2);
  --theme-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  --theme-shadow-lg: 0 20px 60px rgba(0, 0, 0, 0.5);
  --accent-bar-color: #fbbf24;
}

/* ═══════════════════════════════════════════════════════════
   ۱. بدنه اصلی — Apple Glass Background
   ═══════════════════════════════════════════════════════════ */
body {
  background:
    radial-gradient(circle at 0% 0%, var(--theme-bg) 0%, transparent 55%),
    radial-gradient(circle at 100% 0%, var(--theme-bg-2) 0%, transparent 55%),
    radial-gradient(circle at 50% 100%, var(--theme-bg) 0%, transparent 55%),
    linear-gradient(135deg, var(--theme-bg) 0%, var(--theme-bg-2) 100%) !important;
  background-attachment: fixed !important;
  color: var(--theme-text);
  transition: background 0.3s ease, color 0.3s ease;
}

/* ═══════════════════════════════════════════════════════════
   ۲. هدر — شیشه‌ای
   ═══════════════════════════════════════════════════════════ */
#appHeader {
  background: var(--theme-surface) !important;
  -webkit-backdrop-filter: blur(var(--theme-blur)) saturate(var(--theme-saturate)) !important;
  backdrop-filter: blur(var(--theme-blur)) saturate(var(--theme-saturate)) !important;
  border-bottom: 1px solid var(--theme-border) !important;
  box-shadow: var(--theme-shadow) !important;
}

#pageTitle {
  color: var(--theme-text) !important;
  -webkit-text-fill-color: var(--theme-text) !important;
}

/* ═══════════════════════════════════════════════════════════
   ۳. نوار پایین — شیشه‌ای
   ═══════════════════════════════════════════════════════════ */
#bottomNav {
  background: var(--theme-surface) !important;
  -webkit-backdrop-filter: blur(28px) saturate(var(--theme-saturate)) !important;
  backdrop-filter: blur(28px) saturate(var(--theme-saturate)) !important;
  border: 1px solid var(--theme-border) !important;
  box-shadow: var(--theme-shadow-lg) !important;
}

.nav-item {
  color: var(--theme-text-muted);
}

.nav-item .nav-icon {
  color: var(--theme-text-muted);
}

.nav-item.active {
  color: var(--theme-primary);
}

.nav-item.active .nav-icon {
  color: var(--theme-primary);
}

/* ═══════════════════════════════════════════════════════════
   ۴. کارت‌ها و آیتم‌ها — شیشه‌ای + نوار متناقض
   ═══════════════════════════════════════════════════════════ */
.item,
.stat-card,
.wh-card,
.low-item,
.invoice-card,
.card,
.io-panel,
.io-history-item,
.inv-section,
.inv-item,
.settings-section,
.workspace-tile,
.customer-profile-header,
.cust-info-row,
.timeline-item,
.reminder-card,
.note-card,
.role-card,
.receipt-card {
  background: var(--theme-surface) !important;
  -webkit-backdrop-filter: blur(var(--theme-blur)) saturate(var(--theme-saturate)) !important;
  backdrop-filter: blur(var(--theme-blur)) saturate(var(--theme-saturate)) !important;
  border: 1px solid var(--theme-border) !important;
  box-shadow: var(--theme-shadow) !important;
  color: var(--theme-text);
  transition: background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
}

/* نوار متناقض — سمت راست (inline-start در RTL) */
.item,
.stat-card,
.invoice-card,
.timeline-item,
.reminder-card,
.note-card,
.settings-section,
.workspace-tile {
  border-inline-start: var(--accent-bar-width) solid var(--accent-bar-color) !important;
}

/* نوار نازک‌تر برای آیتم‌های خیلی کوچک */
.low-item,
.cust-info-row {
  border-inline-start: 3px solid var(--accent-bar-color) !important;
}

/* ═══════════════════════════════════════════════════════════
   ۵. متن‌ها
   ═══════════════════════════════════════════════════════════ */
.item-title,
.welcome-name,
.customer-header-name,
.customer-balance-value,
.profile-name,
h1, h2, h3 {
  color: var(--theme-text);
}

.item-sub,
.welcome-label,
.customer-balance-label,
.stat-label,
.cust-info-label,
.section-title {
  color: var(--theme-text-muted);
}

/* ═══════════════════════════════════════════════════════════
   ۶. مودال — شیشه‌ای
   ═══════════════════════════════════════════════════════════ */
.modal-content {
  background: var(--theme-surface-solid) !important;
  color: var(--theme-text);
}

[data-theme="dark"] .modal-content {
  background: var(--theme-surface-solid) !important;
}

/* ═══════════════════════════════════════════════════════════
   ۷. فرم‌ها
   ═══════════════════════════════════════════════════════════ */
.form-input,
.form-group select,
.search-input,
.prod-picker-display,
.login-box input {
  background: var(--theme-surface-solid) !important;
  border-color: var(--theme-border-soft) !important;
  color: var(--theme-text) !important;
}

.form-input:focus,
.search-input:focus {
  border-color: var(--theme-primary) !important;
}

.form-group label {
  color: var(--theme-text-soft);
}

/* ═══════════════════════════════════════════════════════════
   ۸. تب‌بار
   ═══════════════════════════════════════════════════════════ */
.tab-bar {
  background: var(--theme-border-soft) !important;
}

.tab-btn {
  color: var(--theme-text-muted);
}

.tab-btn.active {
  background: var(--theme-surface-solid) !important;
  color: var(--theme-primary);
}

/* ═══════════════════════════════════════════════════════════
   ۹. Empty State
   ═══════════════════════════════════════════════════════════ */
.empty-state {
  color: var(--theme-text-muted);
}

/* ═══════════════════════════════════════════════════════════
   ۱۰. اسکرول‌بار سفارشی
   ═══════════════════════════════════════════════════════════ */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: var(--theme-border-soft);
  border-radius: 4px;
}
::-webkit-scrollbar-thumb:hover {
  background: var(--theme-primary);
}

/* ═══════════════════════════════════════════════════════════
   ۱۱. سوییچ Dark Mode
   ═══════════════════════════════════════════════════════════ */
.theme-toggle-btn {
  background: var(--theme-surface);
  border: 1px solid var(--theme-border);
  color: var(--theme-text);
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  font-size: 16px;
  transition: 0.2s;
}
.theme-toggle-btn:active {
  transform: scale(0.94);
}

/* ═══════════════════════════════════════════════════════════
   ۱۲. متن‌های خاص
   ═══════════════════════════════════════════════════════════ */
.pending-op,
.pending-list {
  background: var(--theme-surface) !important;
  color: var(--theme-text);
}

.pending-op-name {
  color: var(--theme-text);
}

.prod-picker-item,
.cust-picker-item,
.gs-item {
  background: var(--theme-surface-solid);
  border-color: var(--theme-border-soft);
  color: var(--theme-text);
}

.prod-picker-item-title,
.cust-picker-item-title,
.gs-title {
  color: var(--theme-text);
}

.prod-picker-item-sub,
.cust-picker-item-sub,
.gs-sub {
  color: var(--theme-text-muted);
}

/* ═══════════════════════════════════════════════════════════
   ۱۳. استثناها — چیزهایی که نباید تغییر کنن
   ═══════════════════════════════════════════════════════════ */
/* فاکتور چاپی */
#printArea,
#printArea * {
  background: #fff !important;
  color: #000 !important;
  backdrop-filter: none !important;
  border-inline-start: none !important;
}

/* سود/زیان، رنگ‌های وضعیت */
.stock-badge.ok,
.cust-badge.active { color: var(--theme-success) !important; }
.stock-badge.bad,
.cust-badge.risk { color: var(--theme-danger) !important; }
.stock-badge.warn,
.cust-badge.followup { color: var(--theme-warn) !important; }

/* ═══════════════════════════════════════════════════════════
   ۱۴. Transition Smooth
   ═══════════════════════════════════════════════════════════ */
* {
  transition: background-color 0.3s ease, border-color 0.3s ease, color 0.3s ease;
}
`;

fs.writeFileSync(themePath, themeCSS, 'utf8');
console.log('✅ ۱. theme.css ساخته شد (' + (themeCSS.length / 1024).toFixed(1) + ' KB)');

// ═══════════════════════════════════════════
// ۲. اضافه کردن theme.css به index.html
// ═══════════════════════════════════════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

if (!html.includes('theme.css')) {
  // اضافه کردن بعد از style.min.css
  const cssMarker = '<link rel="stylesheet" href="style.min.css">';
  if (html.includes(cssMarker)) {
    html = html.replace(cssMarker, cssMarker + '\n  <link rel="stylesheet" href="theme.css">');
    console.log('✅ ۲. theme.css به HTML اضافه شد');
  } else {
    // fallback: قبل از </head>
    html = html.replace('</head>', '  <link rel="stylesheet" href="theme.css">\n</head>');
    console.log('✅ ۲. theme.css به HTML اضافه شد (fallback)');
  }
}

// اضافه کردن دکمه سوییچ تم به هدر (قبل از userBtn)
const themeBtnHTML = `      <button id="themeToggleBtn" class="theme-toggle-btn" title="تغییر تم">
        <i class="ph ph-moon"></i>
      </button>
`;
if (!html.includes('themeToggleBtn')) {
  const userBtnMarker = '<button id="userBtn" class="user-btn" title="حساب کاربری">';
  if (html.includes(userBtnMarker)) {
    html = html.replace(userBtnMarker, themeBtnHTML + '      ' + userBtnMarker);
    console.log('✅ ۳. دکمه سوییچ تم به هدر اضافه شد');
  }
}

fs.writeFileSync(htmlPath, html, 'utf8');

// ═══════════════════════════════════════════
// ۳. اضافه کردن منطق سوییچ به app2.js
// ═══════════════════════════════════════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');

if (!app.includes('__themeToggleInjected')) {
  const themeCode = `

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

`;
  const bootMarker = '\nboot();';
  if (app.includes(bootMarker)) {
    app = app.replace(bootMarker, themeCode + '\nboot();');
    fs.writeFileSync(appPath, app, 'utf8');
    console.log('✅ ۴. منطق سوییچ تم اضافه شد');
  }
}

// ═══════════════════════════════════════════
// ۴. CACHE_VERSION
// ═══════════════════════════════════════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);

// اضافه کردن theme.css به PRECACHE
if (!sw.includes("'./theme.css'")) {
  sw = sw.replace(
    "  './style.min.css',",
    "  './style.min.css',\n  './theme.css',"
  );
  if (!sw.includes("'./theme.css'")) {
    // شاید style.css باشه
    sw = sw.replace(
      "  './style.css',",
      "  './style.css',\n  './theme.css',"
    );
  }
}
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ ۵. CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام! فاز ۱ اعمال شد');