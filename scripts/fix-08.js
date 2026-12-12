const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'public', 'app2.js');
const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
fs.copyFileSync(filePath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let content = fs.readFileSync(filePath, 'utf8');

if (content.includes('__backBtnInjected')) {
  console.log('⚠️ قبلاً اضافه شده');
  process.exit(0);
}

// یه کد ساده در انتهای فایل اضافه می‌کنیم
const extraCode = `

// ═══════════════════════════════════════════════════════════
// Back Button ساده (فاز ۲.۱ - نسخه امن)
// ═══════════════════════════════════════════════════════════
window.__backBtnInjected = true;

(function() {
  let modalPushed = false;

  // هر بار که مودالی باز میشه، یه state اضافه می‌کنیم
  const origOpenModal = window.openModal || null;

  const modal = document.getElementById('modal');
  if (modal) {
    const observer = new MutationObserver(() => {
      const isOpen = modal.classList.contains('open');
      if (isOpen && !modalPushed) {
        try {
          history.pushState({ anbarModal: true }, '');
          modalPushed = true;
        } catch(e) {}
      }
      if (!isOpen && modalPushed) {
        modalPushed = false;
      }
    });
    observer.observe(modal, { attributes: true, attributeFilter: ['class'] });
  }

  window.addEventListener('popstate', (e) => {
    const m = document.getElementById('modal');
    if (m && m.classList.contains('open')) {
      m.classList.remove('open');
      modalPushed = false;
      return;
    }
  });
})();
`;

// قبل از boot() اضافه کن
const bootMarker = '\nboot();';
if (!content.includes(bootMarker)) {
  console.error('❌ boot() پیدا نشد');
  process.exit(1);
}

content = content.replace(bootMarker, extraCode + '\nboot();');
fs.writeFileSync(filePath, content, 'utf8');
console.log('✅ کد اضافه شد (بدون دست زدن به nav)');