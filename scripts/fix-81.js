const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__backBtnSafe')) {
  console.log('⏭️ قبلاً اضافه شده');
  process.exit(0);
}

const backBtnCode = `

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

`;

const bootMarker = '\nboot();';
if (!app.includes(bootMarker)) {
  console.error('❌ boot() پیدا نشد');
  process.exit(1);
}

app = app.replace(bootMarker, backBtnCode + '\nboot();');
fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ Back Button اضافه شد');

// ═══════════════════════════════════════════
// CACHE_VERSION
// ═══════════════════════════════════════════
fs.copyFileSync(path.join(__dirname, '..', 'public', 'service-worker.js'), path.join(backupDir, `service-worker.js.${ts}.bak`));
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');