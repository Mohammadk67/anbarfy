const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'public', 'app2.js');
const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
fs.copyFileSync(filePath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let content = fs.readFileSync(filePath, 'utf8');

const oldTitles = `const pageTitles = {
  dashboard: 'داشبورد', products: 'کالاها', inout: 'انبار',
  invoices: 'فاکتورها', customers: 'مشتریان'
};`;

const newTitles = `const pageTitles = {
  dashboard: 'داشبورد', products: 'کالاها', inout: 'انبار',
  invoices: 'فاکتورها', customers: 'مشتریان', workspace: 'فضای کاری'
};`;

if (!content.includes(oldTitles)) {
  console.error('❌ pageTitles پیدا نشد');
  process.exit(1);
}

content = content.replace(oldTitles, newTitles);
fs.writeFileSync(filePath, content, 'utf8');
console.log('✅ عنوان «فضای کاری» اضافه شد');