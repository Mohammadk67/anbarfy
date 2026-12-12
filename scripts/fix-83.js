const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const cssPath = path.join(__dirname, '..', 'public', 'style.css');
const minPath = path.join(__dirname, '..', 'public', 'style.min.css');

// بکاپ
fs.copyFileSync(cssPath, path.join(backupDir, `style.css.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let css = fs.readFileSync(cssPath, 'utf8');
console.log(`📊 حجم اصلی: ${(css.length / 1024).toFixed(1)} KB`);

// ═══════════════════════════════════════════
// Minify — فقط کامنت و فاصله اضافی حذف
// ═══════════════════════════════════════════

// ۱. حذف کامنت‌ها (با حفظ /*! important */)
css = css.replace(/\/\*(?!\!)[\s\S]*?\*\//g, '');

// ۲. حذف \r
css = css.replace(/\r/g, '');

// ۳. حذف فاصله‌های اضافی داخل قوانین
css = css.replace(/\s+/g, ' ');

// ۴. حذف فاصله‌های غیرضروری
css = css.replace(/\s*{\s*/g, '{');
css = css.replace(/\s*}\s*/g, '}');
css = css.replace(/\s*:\s*/g, ':');
css = css.replace(/\s*;\s*/g, ';');
css = css.replace(/\s*,\s*/g, ',');
css = css.replace(/;}/g, '}');
css = css.replace(/^\s+/g, '');

// ۵. حذف فاصله اضافی بعد از }
css = css.replace(/}\s+/g, '}');

// ۶. اضافه کردن newline بین بخش‌ها (برای خوانایی log)
css = css.replace(/}(?=[.#a-zA-Z@])/g, '}\n');

console.log(`📊 حجم minified: ${(css.length / 1024).toFixed(1)} KB`);
console.log(`📉 کاهش: ${((1 - css.length / fs.readFileSync(cssPath, 'utf8').length) * 100).toFixed(1)}٪`);

// ذخیره
fs.writeFileSync(minPath, css, 'utf8');
console.log(`✅ ذخیره شد در: public/style.min.css`);

// ═══════════════════════════════════════════
// به‌روزرسانی index.html
// ═══════════════════════════════════════════
fs.copyFileSync(
  path.join(__dirname, '..', 'public', 'index.html'),
  path.join(backupDir, `index.html.${ts}.bak`)
);

const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

if (html.includes('href="style.css"') && !html.includes('style.min.css')) {
  html = html.replace('href="style.css"', 'href="style.min.css"');
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('✅ index.html به style.min.css اشاره می‌کنه');
} else if (html.includes('style.min.css')) {
  console.log('⏭️ index.html قبلاً به style.min.css اشاره می‌کنه');
}

// ═══════════════════════════════════════════
// CACHE_VERSION
// ═══════════════════════════════════════════
fs.copyFileSync(
  path.join(__dirname, '..', 'public', 'service-worker.js'),
  path.join(backupDir, `service-worker.js.${ts}.bak`)
);

const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');