const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');

fs.copyFileSync(htmlPath, path.join(backupDir, `index.html.${ts}.bak`));

let html = fs.readFileSync(htmlPath, 'utf8');

const broken = '<button id="offlineIconBtn" class="header-search-btn" style="display:none;background:linear-gradient(135deg,#fbbf24,#d97706)';
const fixed = '<button id="offlineIconBtn" class="header-search-btn" style="display:none;background:linear-gradient(135deg,#fbbf24,#d97706);color:#fff" title="حالت آفلاین">';

if (!html.includes(broken)) {
  console.log('❌ پیدا نشد');
  process.exit(1);
}

html = html.replace(broken, fixed);
fs.writeFileSync(htmlPath, html, 'utf8');
console.log('✅ button آفلاین اصلاح شد');