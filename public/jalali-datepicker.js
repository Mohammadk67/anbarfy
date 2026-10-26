// ═══════════════════════════════════════════════════════════
// jalali-datepicker.js — Persian Date Picker
// ═══════════════════════════════════════════════════════════
(function () {
  'use strict';

  function div(a, b) { return Math.trunc(a / b); }
  function mod(a, b) { return a - Math.trunc(a / b) * b; }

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
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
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
