const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'public', 'app2.js');
const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
fs.copyFileSync(filePath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let content = fs.readFileSync(filePath, 'utf8');
let changes = 0;

// ═══ ۱. nav() ═══
const oldNav = `function nav(page) {
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));`;

const newNav = `function nav(page, fromHistory) {
  if (!fromHistory && window.__anbarHistoryReady) {
    if (window.__anbarCurrentPage && window.__anbarCurrentPage !== page) {
      history.pushState({ type: 'page', page: page }, '', '#' + page);
    } else {
      history.replaceState({ type: 'page', page: page }, '', '#' + page);
    }
  }
  window.__anbarCurrentPage = page;
  $$('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));`;

if (content.includes(oldNav)) {
  content = content.replace(oldNav, newNav);
  changes++;
  console.log('✅ nav() ویرایش شد');
} else {
  console.error('❌ nav() پیدا نشد');
  process.exit(1);
}

// ═══ ۲. openModal() ═══
const oldOpenModal = `  bodyEl.innerHTML = html;
  modalEl.classList.add('open');`;

const newOpenModal = `  bodyEl.innerHTML = html;
  modalEl.classList.add('open');
  if (window.__anbarHistoryReady) {
    history.pushState({ type: 'modal' }, '', '');
  }`;

if (content.includes(oldOpenModal)) {
  content = content.replace(oldOpenModal, newOpenModal);
  changes++;
  console.log('✅ openModal() ویرایش شد');
} else {
  console.error('❌ openModal() پیدا نشد');
  process.exit(1);
}

// ═══ ۳. closeModal() ═══
const oldCloseModal = `function closeModal() {
  const modal = $('#modal');
  if (modal) modal.classList.remove('open');
}`;

const newCloseModal = `function closeModal() {
  const modal = $('#modal');
  if (!modal) return;
  if (modal.classList.contains('open')) {
    modal.classList.remove('open');
    if (window.__anbarHistoryReady && history.state && history.state.type === 'modal') {
      history.back();
    }
  }
}`;

if (content.includes(oldCloseModal)) {
  content = content.replace(oldCloseModal, newCloseModal);
  changes++;
  console.log('✅ closeModal() ویرایش شد');
} else {
  console.error('❌ closeModal() پیدا نشد');
  process.exit(1);
}

// ═══ ۴. popstate + تاریخچه اولیه ═══
const bootMarker = '\nboot();';
const popstateCode = `
// ═══════════════════════════════════════════════════════════
// مدیریت Back Button (فاز ۲.۱)
// ═══════════════════════════════════════════════════════════
window.__anbarCurrentPage = 'dashboard';
window.__anbarHistoryReady = false;

window.addEventListener('popstate', (e) => {
  const state = e.state;
  const modal = $('#modal');
  const isModalOpen = modal && modal.classList.contains('open');

  if (isModalOpen && (!state || state.type !== 'modal')) {
    modal.classList.remove('open');
    return;
  }

  if (state && state.type === 'page') {
    if (state.page !== window.__anbarCurrentPage) {
      nav(state.page, true);
    }
    return;
  }
});

setTimeout(() => {
  history.replaceState({ type: 'page', page: 'dashboard' }, '', '#dashboard');
  window.__anbarHistoryReady = true;
}, 100);

boot();`;

if (content.includes(bootMarker)) {
  content = content.replace(bootMarker, popstateCode);
  changes++;
  console.log('✅ popstate listener اضافه شد');
} else {
  console.error('❌ boot() پیدا نشد');
  process.exit(1);
}

fs.writeFileSync(filePath, content, 'utf8');
console.log(`\n✅ تمام! (${changes} تغییر)`);