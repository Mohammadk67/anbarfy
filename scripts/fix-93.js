const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');

function backup(relPath) {
  const full = path.join(__dirname, '..', relPath);
  const safeName = relPath.replace(/[\\\/]/g, '_');
  if (fs.existsSync(full)) {
    fs.copyFileSync(full, path.join(backupDir, safeName + '.' + ts + '.bak'));
    console.log('💾 بکاپ: ' + relPath);
  }
}

function replaceInFile(filePath, replacements) {
  let content = fs.readFileSync(filePath, 'utf8');
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  let changed = 0;
  for (const rep of replacements) {
    const oldEol = rep.old.replace(/\n/g, eol);
    const newEol = rep.new.replace(/\n/g, eol);
    if (content.includes(oldEol)) {
      content = content.replace(oldEol, newEol);
      changed++;
    } else if (content.includes(rep.old)) {
      content = content.replace(rep.old, rep.new);
      changed++;
    } else {
      console.log('   ⚠️ pattern پیدا نشد: ' + rep.label);
    }
  }
  fs.writeFileSync(filePath, content, 'utf8');
  return changed;
}

// ═══════════════════════════════════════════
// فاز ۱: ساخت jalali-datepicker.js
// ═══════════════════════════════════════════
const datePickerJS = `// ═══════════════════════════════════════════════════════════
// jalali-datepicker.js — Persian Date Picker
// ═══════════════════════════════════════════════════════════
(function () {
  'use strict';

  function div(a, b) { return Math.floor(a / b); }
  function mod(a, b) { return a - Math.floor(a / b) * b; }

  function g2d(gy, gm, gd) {
    let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
    d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
    return d;
  }

  function d2g(jdn) {
    let j = 4 * jdn + 139361631;
    j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    const i = div(mod(j, 1461), 4) * 5 + 308;
    const gd = div(mod(i, 153), 5) + 1;
    const gm = mod(div(i, 153), 12) + 1;
    const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
    return { gy: gy, gm: gm, gd: gd };
  }

  function jalCal(jy) {
    const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
    const bl = breaks.length;
    const gy = jy + 621;
    let leapJ = -14;
    let jp = breaks[0];
    let jm, jump, leap, march, n;
    for (let i = 1; i < bl; i++) {
      jm = breaks[i];
      jump = jm - jp;
      if (jy < jm) break;
      leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
      jp = jm;
    }
    n = jy - jp;
    leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
    const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    march = 20 + leapJ - leapG;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
    return { leap: leap, gy: gy, march: march };
  }

  function j2d(jy, jm, jd) {
    const r = jalCal(jy);
    return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  }

  function d2j(jdn) {
    const gy = d2g(jdn).gy;
    let jy = gy - 621;
    const r = jalCal(jy);
    const jdn1f = g2d(gy, 3, r.march);
    let jd, jm, k;
    k = jdn - jdn1f;
    if (k >= 0) {
      if (k <= 185) {
        jm = 1 + div(k, 31);
        jd = mod(k, 31) + 1;
        return { jy: jy, jm: jm, jd: jd };
      }
      k -= 186;
    } else {
      jy -= 1;
      k += 179;
      if (r.leap === 1) k += 1;
    }
    jm = 7 + div(k, 30);
    jd = mod(k, 30) + 1;
    return { jy: jy, jm: jm, jd: jd };
  }

  function toJalaali(gy, gm, gd) { return d2j(g2d(gy, gm, gd)); }
  function toGregorian(jy, jm, jd) { return d2g(j2d(jy, jm, jd)); }
  function jMonthLength(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    return jalCal(jy).leap === 0 ? 30 : 29;
  }

  const MONTH_NAMES = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  const WEEKDAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

  let panel = null;
  let activeInput = null;
  let viewYear = null;
  let viewMonth = null;

  function getIso(input) {
    if (!input) return '';
    const v = (input.value || '').trim();
    if (/^\\d{4}-\\d{2}-\\d{2}$/.test(v)) return v;
    return '';
  }

  function getTodayJ() {
    const d = new Date();
    return toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }

  function open(input) {
    activeInput = input;
    const iso = getIso(input);
    const today = getTodayJ();
    if (iso) {
      const p = iso.split('-').map(Number);
      const j = toJalaali(p[0], p[1], p[2]);
      viewYear = j.jy;
      viewMonth = j.jm;
    } else {
      viewYear = today.jy;
      viewMonth = today.jm;
    }
    render();
  }

  function render() {
    if (panel) { panel.remove(); panel = null; }
    if (!activeInput) return;

    const today = getTodayJ();
    const iso = getIso(activeInput);
    let selectedJ = null;
    if (iso) {
      const p = iso.split('-').map(Number);
      selectedJ = toJalaali(p[0], p[1], p[2]);
    }

    const monthLen = jMonthLength(viewYear, viewMonth);
    const firstG = toGregorian(viewYear, viewMonth, 1);
    const firstDate = new Date(firstG.gy, firstG.gm - 1, firstG.gd);
    const startOffset = (firstDate.getDay() + 1) % 7;

    let html = '';
    html += '<div class="jp-header">';
    html += '<button type="button" class="jp-nav-btn" data-jp-nav="prev"><i class="ph ph-caret-right"></i></button>';
    html += '<div class="jp-title">' + MONTH_NAMES[viewMonth - 1] + ' ' + viewYear + '</div>';
    html += '<button type="button" class="jp-nav-btn" data-jp-nav="next"><i class="ph ph-caret-left"></i></button>';
    html += '</div>';

    html += '<div class="jp-weekdays">';
    WEEKDAYS.forEach(function (d) { html += '<div class="jp-weekday">' + d + '</div>'; });
    html += '</div>';

    html += '<div class="jp-grid">';
    for (let i = 0; i < startOffset; i++) html += '<div class="jp-day jp-day-empty"></div>';
    for (let day = 1; day <= monthLen; day++) {
      const isToday = (viewYear === today.jy && viewMonth === today.jm && day === today.jd);
      const isSel = selectedJ && (viewYear === selectedJ.jy && viewMonth === selectedJ.jm && day === selectedJ.jd);
      const cls = ['jp-day'];
      if (isToday) cls.push('jp-day-today');
      if (isSel) cls.push('jp-day-selected');
      html += '<button type="button" class="' + cls.join(' ') + '" data-jp-day="' + day + '">' + day + '</button>';
    }
    html += '</div>';

    html += '<div class="jp-footer">';
    html += '<button type="button" class="jp-btn-today" data-jp-action="today">امروز</button>';
    html += '<button type="button" class="jp-btn-clear" data-jp-action="clear">پاک کردن</button>';
    html += '</div>';

    panel = document.createElement('div');
    panel.className = 'jalali-picker-panel';
    panel.innerHTML = html;
    document.body.appendChild(panel);

    // موقعیت
    const rect = activeInput.getBoundingClientRect();
    const pRect = panel.getBoundingClientRect();
    let top = rect.bottom + 8;
    if (top + pRect.height > window.innerHeight - 10) top = rect.top - pRect.height - 8;
    let left = rect.left;
    if (left + pRect.width > window.innerWidth - 10) left = window.innerWidth - pRect.width - 10;
    if (left < 10) left = 10;
    if (top < 10) top = 10;
    panel.style.position = 'fixed';
    panel.style.top = top + 'px';
    panel.style.left = left + 'px';

    panel.addEventListener('click', onPanelClick);
    setTimeout(function () { document.addEventListener('click', onOutside, true); }, 10);
  }

  function onPanelClick(e) {
    const navBtn = e.target.closest('[data-jp-nav]');
    if (navBtn) {
      if (navBtn.dataset.jpNav === 'prev') {
        viewMonth--; if (viewMonth < 1) { viewMonth = 12; viewYear--; }
      } else {
        viewMonth++; if (viewMonth > 12) { viewMonth = 1; viewYear++; }
      }
      render(); return;
    }
    const dayBtn = e.target.closest('[data-jp-day]');
    if (dayBtn) {
      selectDate(viewYear, viewMonth, Number(dayBtn.dataset.jpDay));
      return;
    }
    const action = e.target.closest('[data-jp-action]');
    if (action) {
      if (action.dataset.jpAction === 'today') {
        const t = getTodayJ();
        selectDate(t.jy, t.jm, t.jd);
      } else {
        if (activeInput) {
          activeInput.value = '';
          activeInput.dispatchEvent(new Event('change', { bubbles: true }));
          activeInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
        close();
      }
    }
  }

  function selectDate(jy, jm, jd) {
    if (!activeInput) return;
    const g = toGregorian(jy, jm, jd);
    const iso = g.gy + '-' + String(g.gm).padStart(2, '0') + '-' + String(g.gd).padStart(2, '0');
    activeInput.value = iso;
    activeInput.dispatchEvent(new Event('change', { bubbles: true }));
    activeInput.dispatchEvent(new Event('input', { bubbles: true }));
    close();
  }

  function onOutside(e) {
    if (!panel) return;
    if (panel.contains(e.target)) return;
    if (e.target === activeInput) return;
    if (e.target.closest('[data-jalali-picker]')) return;
    close();
  }

  function close() {
    if (panel) { panel.remove(); panel = null; }
    activeInput = null;
    document.removeEventListener('click', onOutside, true);
  }

  document.addEventListener('click', function (e) {
    const input = e.target.closest('[data-jalali-picker]');
    if (!input) return;
    e.preventDefault();
    open(input);
  }, true);

  window.__jalaliPicker = { open: open, close: close };
})();
`;

const datePickerCSS = `/* ═══════════════════════════════════════════════════════════
   jalali-datepicker.css — Persian Date Picker Styles
   ═══════════════════════════════════════════════════════════ */
[data-jalali-picker] {
  cursor: pointer;
}
[data-jalali-picker]:hover {
  border-color: var(--theme-primary, #4f46e5) !important;
}

.jalali-picker-panel {
  position: fixed;
  z-index: 600;
  width: 300px;
  max-width: 90vw;
  background: var(--theme-surface-solid, #fff);
  border: 1px solid var(--theme-border, #e5e7eb);
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15), 0 4px 12px rgba(0, 0, 0, 0.08);
  padding: 12px;
  direction: rtl;
  font-family: inherit;
  animation: jpIn 0.2s ease-out;
}
@keyframes jpIn {
  from { opacity: 0; transform: translateY(-8px); }
  to { opacity: 1; transform: translateY(0); }
}

.jp-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  gap: 6px;
}
.jp-nav-btn {
  background: var(--theme-border-soft, rgba(79,70,229,0.06));
  border: 0;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--theme-text, #0f0d2e);
  font-family: inherit;
  font-size: 14px;
  transition: 0.15s;
}
.jp-nav-btn:hover {
  background: var(--theme-primary, #4f46e5);
  color: #fff;
}
.jp-title {
  flex: 1;
  text-align: center;
  font-size: 13.5px;
  font-weight: 800;
  color: var(--theme-text, #0f0d2e);
}

.jp-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
  margin-bottom: 4px;
}
.jp-weekday {
  text-align: center;
  font-size: 11px;
  font-weight: 700;
  color: var(--theme-text-muted, #6b7280);
  padding: 6px 0;
}

.jp-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
}
.jp-day {
  background: transparent;
  border: 0;
  padding: 0;
  aspect-ratio: 1;
  border-radius: 8px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  color: var(--theme-text, #0f0d2e);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: 0.15s;
}
.jp-day:hover {
  background: var(--theme-border-soft, rgba(79,70,229,0.06));
}
.jp-day-today {
  background: rgba(79, 70, 229, 0.15);
  color: var(--theme-primary, #4f46e5);
}
.jp-day-selected {
  background: var(--theme-primary, #4f46e5) !important;
  color: #fff !important;
  box-shadow: 0 4px 12px rgba(79,70,229,0.35);
}
.jp-day-empty {
  cursor: default;
  pointer-events: none;
}

.jp-footer {
  display: flex;
  gap: 6px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--theme-border-soft, rgba(79,70,229,0.1));
}
.jp-btn-today, .jp-btn-clear {
  flex: 1;
  background: var(--theme-border-soft, rgba(79,70,229,0.06));
  border: 0;
  padding: 8px;
  border-radius: 10px;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--theme-text, #0f0d2e);
  cursor: pointer;
  transition: 0.15s;
}
.jp-btn-today:hover { background: var(--theme-primary, #4f46e5); color: #fff; }
.jp-btn-clear { color: #dc2626; }
.jp-btn-clear:hover { background: #dc2626; color: #fff; }

:root[data-theme="dark"] .jalali-picker-panel {
  background: #1e293b;
  border-color: rgba(255,255,255,0.12);
  color: #e5e7eb;
}
:root[data-theme="dark"] .jp-day {
  color: #e5e7eb;
}
:root[data-theme="dark"] .jp-title {
  color: #e5e7eb;
}
`;

// ساخت فایل‌ها
const dpJSPath = path.join(__dirname, '..', 'public', 'jalali-datepicker.js');
const dpCSSPath = path.join(__dirname, '..', 'public', 'jalali-datepicker.css');
fs.writeFileSync(dpJSPath, datePickerJS, 'utf8');
fs.writeFileSync(dpCSSPath, datePickerCSS, 'utf8');
console.log('✅ ۱. jalali-datepicker.js و .css ساخته شدند');

// ═══════════════════════════════════════════
// فاز ۲: index.html
// ═══════════════════════════════════════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
let htmlChanges = 0;

// اضافه کردن CSS
if (!html.includes('jalali-datepicker.css')) {
  const themeMarker = '<link rel="stylesheet" href="theme.css">';
  if (html.includes(themeMarker)) {
    html = html.replace(themeMarker, themeMarker + '\n  <link rel="stylesheet" href="jalali-datepicker.css">');
    htmlChanges++;
    console.log('✅ ۲.۱ jalali-datepicker.css به HTML اضافه شد');
  }
}

// اضافه کردن JS (قبل از app2.js)
if (!html.includes('jalali-datepicker.js')) {
  const appMarker = '<script type="module" src="app2.js"></script>';
  if (html.includes(appMarker)) {
    html = html.replace(appMarker, '<script src="jalali-datepicker.js"></script>\n  ' + appMarker);
    htmlChanges++;
    console.log('✅ ۲.۲ jalali-datepicker.js به HTML اضافه شد');
  }
}

fs.writeFileSync(htmlPath, html, 'utf8');

// ═══════════════════════════════════════════
// فاز ۳: notes.js — دسته‌بندی جدید + data-jalali-picker
// ═══════════════════════════════════════════
backup('public/notes.js');
const notesPath = path.join(__dirname, '..', 'public', 'notes.js');

const notesChanges = replaceInFile(notesPath, [
  // تغییر دسته‌بندی — افزودن تماس و مالی
  {
    label: 'NOTE_CATEGORIES جدید',
    old: `const NOTE_CATEGORIES = [
  { value: 'general',  label: 'عمومی',  icon: 'ph-note',         color: '#6b7280', hasDate: false },
  { value: 'customer', label: 'مشتری',  icon: 'ph-user',         color: '#3b82f6', hasDate: false },
  { value: 'product',  label: 'کالا',   icon: 'ph-package',      color: '#8b5cf6', hasDate: false },
  { value: 'task',     label: 'کار',    icon: 'ph-check-square', color: '#059669', hasDate: true  },
  { value: 'idea',     label: 'ایده',   icon: 'ph-lightbulb',    color: '#f59e0b', hasDate: false }
];`,
    new: `const NOTE_CATEGORIES = [
  { value: 'contact',  label: 'تماس / پیگیری', icon: 'ph-phone-call',   color: '#0891b2', hasDate: true  },
  { value: 'customer', label: 'مشتری',        icon: 'ph-user',         color: '#3b82f6', hasDate: true  },
  { value: 'product',  label: 'کالا',         icon: 'ph-package',      color: '#8b5cf6', hasDate: true  },
  { value: 'finance',  label: 'مالی',         icon: 'ph-coins',        color: '#f59e0b', hasDate: true  },
  { value: 'task',     label: 'کار',          icon: 'ph-check-square', color: '#059669', hasDate: true  },
  { value: 'idea',     label: 'ایده',         icon: 'ph-lightbulb',    color: '#eab308', hasDate: false },
  { value: 'general',  label: 'عمومی',        icon: 'ph-note',         color: '#6b7280', hasDate: false }
];`
  },
  // داده jalali-picker به noteDueDate
  {
    label: 'data-jalali-picker روی noteDueDate',
    old: '<input id="noteDueDate" class="form-input" type="text" value="${n.due_date || ""}" placeholder="YYYY-MM-DD">',
    new: '<input id="noteDueDate" class="form-input" type="text" value="${n.due_date || ""}" placeholder="YYYY-MM-DD" data-jalali-picker readonly>'
  }
]);
console.log('✅ ۳. notes.js: ' + notesChanges + ' تغییر');

// ═══════════════════════════════════════════
// فاز ۴: app2.js — data-jalali-picker روی همه تاریخ‌ها
// ═══════════════════════════════════════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

const appChanges = replaceInFile(appPath, [
  {
    label: 'obalDate',
    old: '<input id="obalDate" class="form-input" type="text" value="${todayISO()}" placeholder="YYYY-MM-DD">',
    new: '<input id="obalDate" class="form-input" type="text" value="${todayISO()}" placeholder="YYYY-MM-DD" data-jalali-picker readonly>'
  },
  {
    label: 'payDate',
    old: '<input id="payDate" class="form-input" type="text" value="${todayISO()}" placeholder="YYYY-MM-DD">',
    new: '<input id="payDate" class="form-input" type="text" value="${todayISO()}" placeholder="YYYY-MM-DD" data-jalali-picker readonly>'
  },
  {
    label: 'payCheckDue',
    old: '<input id="payCheckDue" class="form-input" type="text" placeholder="YYYY-MM-DD"></div>',
    new: '<input id="payCheckDue" class="form-input" type="text" placeholder="YYYY-MM-DD" data-jalali-picker readonly></div>'
  },
  {
    label: 'invCheckDate',
    old: '<input id="invCheckDate" class="form-input" type="text" placeholder="YYYY-MM-DD"></div>',
    new: '<input id="invCheckDate" class="form-input" type="text" placeholder="YYYY-MM-DD" data-jalali-picker readonly></div>'
  },
  {
    label: 'qExpires',
    old: '<input id="qExpires" class="form-input" type="text" value="${d.expires_at || \'\'}" placeholder="YYYY-MM-DD (خالی = بدون انقضا)">',
    new: '<input id="qExpires" class="form-input" type="text" value="${d.expires_at || \'\'}" placeholder="YYYY-MM-DD (خالی = بدون انقضا)" data-jalali-picker readonly>'
  },
  {
    label: 'ueExpiry',
    old: '<input id="ueExpiry" class="form-input" type="text" value="${expiryDate}" placeholder="YYYY-MM-DD (خالی = بدون انقضا)">',
    new: '<input id="ueExpiry" class="form-input" type="text" value="${expiryDate}" placeholder="YYYY-MM-DD (خالی = بدون انقضا)" data-jalali-picker readonly>'
  },
  {
    label: 'nuExpiry',
    old: '<input id="nuExpiry" class="form-input" type="text" placeholder="YYYY-MM-DD (خالی = بدون انقضا)">',
    new: '<input id="nuExpiry" class="form-input" type="text" placeholder="YYYY-MM-DD (خالی = بدون انقضا)" data-jalali-picker readonly>'
  },
  {
    label: 'dueDateCustom',
    old: '<input id="dueDateCustom" class="form-input" type="text" placeholder="YYYY-MM-DD">',
    new: '<input id="dueDateCustom" class="form-input" type="text" placeholder="YYYY-MM-DD" data-jalali-picker readonly>'
  }
]);
console.log('✅ ۴. app2.js: ' + appChanges + ' تغییر');

// ═══════════════════════════════════════════
// فاز ۵: CACHE_VERSION + PRECACHE
// ═══════════════════════════════════════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, "const CACHE_VERSION = 'v" + Date.now() + "';");

// اضافه کردن فایل‌های جدید به PRECACHE
if (!sw.includes('jalali-datepicker.js')) {
  sw = sw.replace(
    "  './theme.css',",
    "  './theme.css',\n  './jalali-datepicker.js',\n  './jalali-datepicker.css',"
  );
  if (!sw.includes('jalali-datepicker.js')) {
    sw = sw.replace(
      "  './style.css',",
      "  './style.css',\n  './jalali-datepicker.js',\n  './jalali-datepicker.css',"
    );
  }
}
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ ۵. CACHE_VERSION + PRECACHE به‌روز شد');

console.log('\n✅ تمام!');
console.log('📊 جمع تغییرات: html(' + htmlChanges + ') + notes(' + notesChanges + ') + app2(' + appChanges + ')');