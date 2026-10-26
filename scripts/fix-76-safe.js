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
// ۱. اصلاح دکمه آفلاین (index.html) — ۱۰۰٪ امن
// ═══════════════════════════════════════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const buttonRegex = /<button id="offlineIconBtn"[\s\S]*?<\/button>/;
const correctBtn = `<button id="offlineIconBtn" class="header-search-btn" style="display:none;background:linear-gradient(135deg,#fbbf24,#d97706);color:#fff" title="حالت آفلاین">
        <i class="ph ph-wifi-slash"></i>
      </button>`;

if (buttonRegex.test(html)) {
  html = html.replace(buttonRegex, correctBtn);
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('✅ ۱. دکمه آفلاین اصلاح شد');
} else {
  console.log('⚠️ ۱. دکمه پیدا نشد');
}

// ═══════════════════════════════════════════
// ۲. اضافه کردن چک دوره‌ای آنلاین شدن (app2.js)
// ═══════════════════════════════════════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');
let changes = 0;

// جای اضافه کردن: بعد از schedulePeriodicFlush
if (!app.includes('__onlineCheckScheduled')) {
  const marker = "function schedulePeriodicFlush() {";
  if (app.includes(marker)) {
    const insertCode = `// ═══════════════════════════════════════════════════════════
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

${marker}`;
    app = app.replace(marker, insertCode);
    console.log('✅ ۲. چک دوره‌ای آنلاین شدن اضافه شد');
    changes++;
  } else {
    console.log('⚠️ ۲. marker schedulePeriodicFlush پیدا نشد');
  }
}

// فراخوانی در boot — با احتیاط
if (!app.includes('scheduleOnlineCheck();')) {
  const bootCall = "  schedulePeriodicFlush();";
  if (app.includes(bootCall)) {
    app = app.replace(bootCall, bootCall + "\n  scheduleOnlineCheck();");
    console.log('✅ ۳. فراخوانی scheduleOnlineCheck به boot اضافه شد');
    changes++;
  }
}

fs.writeFileSync(appPath, app, 'utf8');
console.log(`✅ app2.js ذخیره شد (${changes} تغییر)`);

// ═══════════════════════════════════════════
// ۳. تغییر نام manifest — ۱۰۰٪ امن
// ═══════════════════════════════════════════
backup('public/manifest.json');
const manifestPath = path.join(__dirname, '..', 'public', 'manifest.json');
let manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

manifest.name = 'دیارگستر';
manifest.short_name = 'دیارگستر';
manifest.description = 'سیستم مدیریت انبار دیارگستر';

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
console.log('✅ ۴. نام PWA به «دیارگستر» تغییر کرد');

// ═══════════════════════════════════════════
// ۴. ساده‌سازی اعتبارسنجی نام کاربری — ۱۰۰٪ امن
// ═══════════════════════════════════════════
let app2 = fs.readFileSync(appPath, 'utf8');
const oldEmailCheck = "if (!email || !email.includes('@')) { toast('ایمیل معتبر وارد کن'); return; }";
const newEmailCheck = "if (!email || email.length < 3) { toast('نام کاربری را وارد کن (حداقل ۳ کاراکتر)'); return; }";

if (app2.includes(oldEmailCheck)) {
  app2 = app2.replace(oldEmailCheck, newEmailCheck);
  fs.writeFileSync(appPath, app2, 'utf8');
  console.log('✅ ۵. اعتبارسنجی نام کاربری ساده شد');
} else {
  console.log('⚠️ ۵. چک ایمیل پیدا نشد');
}

// ═══════════════════════════════════════════
// ۵. CACHE_VERSION
// ═══════════════════════════════════════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ ۶. CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');