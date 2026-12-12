const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');

fs.copyFileSync(htmlPath, path.join(backupDir, `index.html.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let html = fs.readFileSync(htmlPath, 'utf8');
let changes = 0;

// ═══════════════════════════════════════════
// ۱. اصلاح تگ ناقص button آفلاین (CRLF)
// ═══════════════════════════════════════════
const brokenBtn = [
  '      <button id="offlineIconBtn" class="header-search-btn" style="display:none;background:linear-gradient(135deg,#fbbf24,#d97706)',
  '        <i class="ph ph-wifi-slash"></i>',
  '      </button>'
].join('\r\n');

const fixedBtn = [
  '      <button id="offlineIconBtn" class="header-search-btn" style="display:none;background:linear-gradient(135deg,#fbbf24,#d97706);color:#fff" title="حالت آفلاین">',
  '        <i class="ph ph-wifi-slash"></i>',
  '      </button>'
].join('\r\n');

if (html.includes(brokenBtn)) {
  html = html.replace(brokenBtn, fixedBtn);
  console.log('✅ ۱. تگ button آفلاین اصلاح شد');
  changes++;
} else {
  console.log('⚠️ ۱. تگ ناقص پیدا نشد');
}

// ═══════════════════════════════════════════
// ۲. بازسازی ساختار main + داشبورد (CRLF)
// ═══════════════════════════════════════════
const brokenMarker = [
  '    <!-- offline banner حذف شد -->',
  '            <div class="welcome-role" id="welcomeRole">—</div>',
  '          </div>',
  '        </div>'
].join('\r\n');

const fixedMarker = [
  '    <main id="main">',
  '',
  '      <!-- ═══════ داشبورد ═══════ -->',
  '      <section class="page active" id="page-dashboard">',
  '        <div class="welcome-card">',
  '          <div class="welcome-row">',
  '            <div>',
  '              <div class="welcome-label">خوش آمدی</div>',
  '              <div class="welcome-name" id="welcomeName">—</div>',
  '            </div>',
  '            <div class="welcome-role" id="welcomeRole">—</div>',
  '          </div>',
  '        </div>'
].join('\r\n');

if (html.includes(brokenMarker)) {
  html = html.replace(brokenMarker, fixedMarker);
  console.log('✅ ۲. ساختار main + داشبورد بازسازی شد');
  changes++;
} else {
  console.log('❌ ۲. marker پیدا نشد');
  // نمایش دقیق
  const idx = html.indexOf('offline banner حذف شد');
  if (idx !== -1) {
    console.log('نمایش دقیق:');
    console.log(JSON.stringify(html.slice(idx, idx + 350)));
  }
}

fs.writeFileSync(htmlPath, html, 'utf8');
console.log(`\n✅ تمام! (${changes} تغییر)`);