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

// ═══════════ ۱. index.html ═══════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const wsStart = html.indexOf('<section class="page" id="page-workspace">');
const wsEnd = html.indexOf('</section>', wsStart) + '</section>'.length;

if (wsStart === -1) {
  console.error('❌ صفحه workspace پیدا نشد');
  process.exit(1);
}

const newSection = `<section class="page" id="page-workspace">
        <h2 class="page-title"><i class="ph ph-squares-four"></i> فضای کاری</h2>
        <div class="workspace-grid">
          <button class="workspace-tile" data-ws="notes">
            <i class="ph ph-notebook"></i>
            <span>یادداشت‌ها</span>
          </button>
          <button class="workspace-tile" data-ws="warehouses">
            <i class="ph ph-warehouse"></i>
            <span>مدیریت انبارها</span>
          </button>
          <button class="workspace-tile" data-ws="settings">
            <i class="ph ph-gear"></i>
            <span>تنظیمات</span>
          </button>
        </div>
      </section>`;

html = html.slice(0, wsStart) + newSection + html.slice(wsEnd);
fs.writeFileSync(htmlPath, html, 'utf8');
console.log('✅ index.html: کارت‌های فضای کاری اضافه شد');

// ═══════════ ۲. style.css ═══════════
backup('public/style.css');
const cssPath = path.join(__dirname, '..', 'public', 'style.css');
let css = fs.readFileSync(cssPath, 'utf8');

if (!css.includes('.workspace-grid')) {
  css += `

/* ═══════════════════════════════════════
   فضای کاری (Workspace)
   ═══════════════════════════════════════ */
.workspace-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-top: 16px;
}
.workspace-tile {
  background: rgba(255,255,255,.9);
  -webkit-backdrop-filter: blur(20px);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255,255,255,.95);
  border-radius: 18px;
  padding: 22px 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 800;
  color: var(--text);
  transition: .2s;
  box-shadow: 0 4px 14px rgba(79,70,229,.08);
  min-height: 110px;
  justify-content: center;
}
.workspace-tile:active {
  transform: scale(.96);
  background: rgba(79,70,229,.06);
}
.workspace-tile i {
  font-size: 32px;
  color: var(--primary);
}
.workspace-tile span {
  text-align: center;
  line-height: 1.3;
}
`;
  fs.writeFileSync(cssPath, css, 'utf8');
  console.log('✅ style.css: استایل فضای کاری اضافه شد');
} else {
  console.log('⏭️ style.css: قبلاً اضافه شده');
}

// ═══════════ ۳. app2.js ═══════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__workspaceClickBound')) {
  console.log('⏭️ app2.js: قبلاً اضافه شده');
} else {
  const code = `
// ═══════════════════════════════════════
// فضای کاری — کلیک روی کارت‌ها
// ═══════════════════════════════════════
window.__workspaceClickBound = true;
document.addEventListener('click', (e) => {
  const tile = e.target.closest('[data-ws]');
  if (!tile) return;
  const action = tile.dataset.ws;
  if (action === 'notes') {
    openNotesScreen();
  } else if (action === 'warehouses') {
    openWarehouseManager();
  } else if (action === 'settings') {
    openProfile();
  }
});
`;

  const bootMarker = '\nboot();';
  if (!app.includes(bootMarker)) {
    console.error('❌ boot() پیدا نشد');
    process.exit(1);
  }
  app = app.replace(bootMarker, code + '\nboot();');
  fs.writeFileSync(appPath, app, 'utf8');
  console.log('✅ app2.js: کلیک کارت‌ها اضافه شد');
}

console.log('\n✅ تمام!');