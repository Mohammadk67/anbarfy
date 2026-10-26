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
// ۱. index.html — حذف banner، اضافه کردن آیکون
// ═══════════════════════════════════════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

// حذف offlineBanner
const oldBanner = `<div id="offlineBanner" class="offline-banner" hidden>
      <span><i class="ph ph-wifi-slash"></i> حالت آفلاین — نمایش داده‌های ذخیره‌شده</span>
      <span id="cacheAge" class="cache-age"></span>
    </div>`;

if (html.includes(oldBanner)) {
  html = html.replace(oldBanner, '<!-- offline banner حذف شد (fix-66) -->');
  console.log('✅ نوار آفلاین حذف شد');
} else {
  console.log('⚠️ نوار آفلاین پیدا نشد — با regex');
  html = html.replace(/<div id="offlineBanner"[\s\S]*?<\/div>\s*<\/div>/, '<!-- offline banner حذف شد -->');
}

// اضافه کردن آیکون آفلاین قبل از دکمه جستجو
const searchBtnMarker = '<button id="globalSearchBtn" class="header-search-btn" title="جستجوی سراسری">';
if (html.includes(searchBtnMarker) && !html.includes('offlineIconBtn')) {
  const offlineBtn = `<button id="offlineIconBtn" class="header-search-btn" style="display:none;background:linear-gradient(135deg,#fbbf24,#d97706);color:#fff" title="حالت آفلاین">
        <i class="ph ph-wifi-slash"></i>
      </button>
      `;
  html = html.replace(searchBtnMarker, offlineBtn + searchBtnMarker);
  console.log('✅ آیکون آفلاین به هدر اضافه شد');
} else if (html.includes('offlineIconBtn')) {
  console.log('⏭️ آیکون آفلاین قبلاً هست');
}

fs.writeFileSync(htmlPath, html, 'utf8');

// ═══════════════════════════════════════════
// ۲. style.css — حذف استایل قدیمی + اضافه کردن استایل جدید
// ═══════════════════════════════════════════
backup('public/style.css');
const cssPath = path.join(__dirname, '..', 'public', 'style.css');
let css = fs.readFileSync(cssPath, 'utf8');

if (!css.includes('/* fix-66 offline */')) {
  css += `

/* ═══════════════════════════════════════════
   fix-66 — آیکون آفلاین در هدر
   ═══════════════════════════════════════════ */
#offlineIconBtn {
  animation: pulse-soft 2s ease-in-out infinite;
}
@keyframes pulse-soft {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.65; }
}
#offlineIconBtn:active {
  transform: scale(.94);
}
`;
  fs.writeFileSync(cssPath, css, 'utf8');
  console.log('✅ استایل آیکون آفلاین اضافه شد');
}

// ═══════════════════════════════════════════
// ۳. app2.js — منطق جدید
// ═══════════════════════════════════════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__offlineIconInjected')) {
  console.log('⏭️ کد قبلاً هست');
  process.exit(0);
}

// جایگزینی تابع updateOfflineBanner
const oldUpdateFunc = /async function updateOfflineBanner\(\) \{[\s\S]*?\n\}/;

const newUpdateFunc = `async function updateOfflineBanner() {
  const icon = document.getElementById('offlineIconBtn');
  if (!icon) return;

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
}`;

if (oldUpdateFunc.test(app)) {
  app = app.replace(oldUpdateFunc, newUpdateFunc);
  console.log('✅ updateOfflineBanner جایگزین شد');
} else {
  console.log('⚠️ updateOfflineBanner پیدا نشد');
}

// حذف استفاده از cacheAge در جاهای دیگه
app = app.replace(/\$\('#cacheAge'\)\s*\.textContent\s*=/g, '/* fix-66: cacheAge حذف شد */ void 0 = ');

app += '\nwindow.__offlineIconInjected = true;\n';

fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ app2.js به‌روز شد');

// ═══════════════════════════════════════════
// ۴. CACHE_VERSION
// ═══════════════════════════════════════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');