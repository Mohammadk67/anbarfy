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

// ═══════════ ۱. حذف دکمه یادداشت از هدر (index.html) ═══════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const notesBtn = `      <button id="notesBtn" class="header-search-btn" title="دفترچه یادداشت">
        <i class="ph ph-notebook"></i>
      </button>
`;

if (html.includes(notesBtn)) {
  html = html.replace(notesBtn, '');
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('✅ index.html: دکمه یادداشت از هدر حذف شد');
} else {
  console.log('⏭️ index.html: دکمه یادداشت پیدا نشد (احتمالاً قبلاً حذف شده)');
}

// ═══════════ ۲. حذف event listener یادداشت (app2.js) ═══════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');

const notesListener = `$('#notesBtn')?.addEventListener('click', openNotesScreen);`;
if (app.includes(notesListener)) {
  app = app.replace(notesListener, '// (دکمه یادداشت حذف شد — از فضای کاری استفاده کن)');
  console.log('✅ app2.js: listener دکمه یادداشت حذف شد');
} else {
  console.log('⏭️ app2.js: listener دکمه یادداشت پیدا نشد');
}

// ═══════════ ۳. حذف دکمه مدیریت انبار از پروفایل (app2.js) ═══════════
const whBtnInProfile = `  <button id="whManagerBtn" class="btn-wh-manager"><i class="ph ph-warehouse"></i> مدیریت انبارها</button>`;

if (app.includes(whBtnInProfile)) {
  app = app.replace(whBtnInProfile, '  <!-- مدیریت انبارها به فضای کاری منتقل شد -->');
  console.log('✅ app2.js: دکمه مدیریت انبار از پروفایل حذف شد');
} else {
  // شاید با فاصله‌های فرق داشته باشه، از regex استفاده کن
  const whBtnRegex = /\s*<button id="whManagerBtn"[^>]*>[\s\S]*?<\/button>/;
  if (whBtnRegex.test(app)) {
    app = app.replace(whBtnRegex, '');
    console.log('✅ app2.js: دکمه مدیریت انبار (regex) حذف شد');
  } else {
    console.log('⏭️ app2.js: دکمه مدیریت انبار پیدا نشد');
  }
}

// ═══════════ ۴. حذف listener دکمه مدیریت انبار ═══════════
const whListener = `$('#whManagerBtn').addEventListener('click', openWarehouseManager);`;
if (app.includes(whListener)) {
  app = app.replace(whListener, '// (دکمه مدیریت انبار به فضای کاری منتقل شد)');
  console.log('✅ app2.js: listener مدیریت انبار حذف شد');
} else {
  console.log('⏭️ app2.js: listener مدیریت انبار پیدا نشد');
}

fs.writeFileSync(appPath, app, 'utf8');
console.log('\n✅ تمام!');