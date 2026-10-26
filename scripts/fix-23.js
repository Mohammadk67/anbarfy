const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let content = fs.readFileSync(appPath, 'utf8');

// ═══════════ ۱. افزودن تابع همگام‌سازی خودکار به boot() ═══════════
const bootRegex = /async function boot\(\) \{[\s\S]*?\n\}/;

const newBoot = `async function boot() {
  // ... کدهای اولیه boot (بدون تغییر) ...
  updateNetBadge();
  initIoTabs();
  initProductTabs();
  initHistoryFilters();
  initCustomerFilters();
  initPartyTabs();
  initInvoiceFilters();
  schedulePeriodicFlush();

  $$('.nav-item').forEach(b => {
    b.addEventListener('click', () => nav(b.dataset.page));
  });

  try {
    const c = await loadCache();
    if (c) await applyCache(c);
  } catch (e) {}

  // ═══════════ ۲. همگام‌سازی خودکار قبل از ورود ═══════════
  // اگر کاربر قبلاً وارد شده و آنلاین هست، داده‌ها را همگام‌سازی کن
  const lastUserId = localStorage.getItem('anbar_last_user_id');
  const cachedProfileRaw = lastUserId ? localStorage.getItem('anbar_profile_' + lastUserId) : null;

  if (lastUserId && cachedProfileRaw && state.online) {
    try {
      // ✅ همگام‌سازی خودکار: ابتدا عملیات معلق، سپس بارگذاری داده‌های جدید
      await flushPending();
      await loadAll();
      await saveToCache();
      renderAll();
      renderDashboard();
      renderProducts();
      renderCustomers();
      renderInvoices();
      if ($('#page-inout')?.classList.contains('active')) renderInOutPage();
      console.log('[auto-sync] همگام‌سازی خودکار انجام شد');
    } catch (e) {
      console.warn('[auto-sync] خطا:', e);
    }
  }

  // ... ادامه کد boot (بدون تغییر) ...
  if (lastUserId && cachedProfileRaw) {
    try {
      const prof = JSON.parse(cachedProfileRaw);
      state.user = { id: lastUserId };
      state.profile = prof;
      showApp();
      // ... بقیه کد ...
      return;
    } catch (e) {}
  }

  // ... بقیه کد boot (بدون تغییر) ...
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
      // ✅ همگام‌سازی خودکار بعد از ورود
      flushPending().then(() => loadAll()).catch(() => loadAll());
      return;
    }
    if (!state.online) { showLogin(); return; }
    try { await sb.auth.signOut(); } catch(e) {}
  }

  showLogin();
}`;

if (!bootRegex.test(content)) {
  console.error('❌ boot() پیدا نشد');
  process.exit(1);
}

content = content.replace(bootRegex, newBoot);
console.log('✅ تابع boot() با همگام‌سازی خودکار بازنویسی شد');

// ═══════════ ۳. افزودن همگام‌سازی خودکار در رویداد آنلاین شدن ═══════════
const onlineHandler = `window.addEventListener('online', () => {
  state.online = true; updateNetBadge(); updateOfflineBanner();
  toast('<i class="ph ph-wifi-high"></i> اینترنت وصل شد', 'success');
  flushPending().then(() => loadAll()).catch(() => loadAll());
});`;

const newOnlineHandler = `window.addEventListener('online', () => {
  state.online = true; updateNetBadge(); updateOfflineBanner();
  toast('<i class="ph ph-wifi-high"></i> اینترنت وصل شد', 'success');
  // ✅ همگام‌سازی خودکار هنگام وصل شدن اینترنت
  flushPending().then(() => loadAll()).then(() => {
    renderAll();
    renderDashboard();
    renderProducts();
    renderCustomers();
    renderInvoices();
    if ($('#page-inout')?.classList.contains('active')) renderInOutPage();
  }).catch(() => {});
});`;

if (content.includes(onlineHandler)) {
  content = content.replace(onlineHandler, newOnlineHandler);
  console.log('✅ رویداد آنلاین با همگام‌سازی خودکار به‌روز شد');
}

// ═══════════ ۴. به‌روزرسانی CACHE_VERSION ═══════════
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
fs.copyFileSync(swPath, path.join(backupDir, `service-worker.js.${ts}.bak`));
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

fs.writeFileSync(appPath, content, 'utf8');
console.log('\\n✅ تمام!');