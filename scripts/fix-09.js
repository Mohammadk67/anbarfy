const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'public', 'index.html');
const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
fs.copyFileSync(filePath, path.join(backupDir, `index.html.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let content = fs.readFileSync(filePath, 'utf8');

// پیدا کردن آخرین nav-item و اضافه کردن دکمه جدید
// از regex استفاده می‌کنیم که فقط به data-page="customers" و </nav> وابسته باشه

const navRegex = /(data-page="customers">\s*<i class="ph[^"]*"><\/i>\s*<small>[^<]*<\/small>\s*<\/button>)(\s*<\/nav>)/;

if (!navRegex.test(content)) {
  console.error('❌ الگوی nav پیدا نشد');
  process.exit(1);
}

content = content.replace(navRegex, `$1
      <button class="nav-item" data-page="workspace">
        <i class="ph ph-squares-four nav-icon"></i>
        <small>بیشتر</small>
      </button>$2`);

// پیدا کردن آخرین </section> قبل از </main>
// و اضافه کردن صفحه workspace قبل از </main>

const mainRegex = /(\s*)<\/main>/;

if (!mainRegex.test(content)) {
  console.error('❌ main پیدا نشد');
  process.exit(1);
}

const workspacePage = `
      <!-- ═══════ فضای کاری ═══════ -->
      <section class="page" id="page-workspace">
        <h2 class="page-title"><i class="ph ph-squares-four"></i> فضای کاری</h2>
        <div class="empty-state">
          <i class="ph ph-toolbox"></i>
          این صفحه به‌زودی...
        </div>
      </section>
$1</main>`;

content = content.replace(mainRegex, workspacePage);

fs.writeFileSync(filePath, content, 'utf8');
console.log('✅ دکمه «بیشتر» اضافه شد');
console.log('✅ صفحه workspace اضافه شد');