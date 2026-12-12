const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', '_worker.js');
const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
fs.copyFileSync(filePath, path.join(backupDir, `_worker.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let content = fs.readFileSync(filePath, 'utf8');
let changes = 0;

// ۱. اضافه کردن توابع CORS
if (!content.includes('function isAllowedOrigin')) {
  const marker = "const dec = new TextDecoder();";
  if (!content.includes(marker)) {
    console.error('❌ marker پیدا نشد');
    process.exit(1);
  }
  const corsCode = `const dec = new TextDecoder();

// 🌐 CORS — فقط Originهای مجاز
const ALLOWED_ORIGINS = [
  'https://app.diargoostar.ir',
  'http://localhost:8788',
  'http://127.0.0.1:8788'
];
function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (origin.endsWith('.workers.dev')) return true;
  return false;
}
let CURRENT_ORIGIN = '*';
function setCurrentOrigin(request) {
  const origin = request.headers.get('Origin') || '';
  if (isAllowedOrigin(origin)) {
    CURRENT_ORIGIN = origin || '*';
  } else {
    CURRENT_ORIGIN = ALLOWED_ORIGINS[0];
  }
}`;
  content = content.replace(marker, corsCode);
  console.log(`✅ توابع CORS اضافه شد`);
  changes++;
} else {
  console.log(`⏭️ توابع CORS قبلاً اضافه شده`);
}

// ۲. جایگزینی ستاره‌های CORS
const starPattern = "'Access-Control-Allow-Origin': '*'";
if (content.includes(starPattern)) {
  const count = content.split(starPattern).length - 1;
  content = content.split(starPattern).join("'Access-Control-Allow-Origin': CURRENT_ORIGIN");
  console.log(`✅ ${count} مورد ستاره جایگزین شد`);
  changes++;
} else {
  console.log(`⏭️ ستاره‌ها قبلاً جایگزین شده`);
}

// ۳. اضافه کردن setCurrentOrigin به fetch — با regex
if (!content.includes('setCurrentOrigin(request);')) {
  const fetchRegex = /(async fetch\(request, env, ctx\) \{\s*\n\s*const url = new URL\(request\.url\);)/;
  if (!fetchRegex.test(content)) {
    console.error('❌ fetch پیدا نشد');
    process.exit(1);
  }
  content = content.replace(fetchRegex, '$1\n    setCurrentOrigin(request);');
  console.log(`✅ setCurrentOrigin به fetch اضافه شد`);
  changes++;
} else {
  console.log(`⏭️ setCurrentOrigin قبلاً اضافه شده`);
}

if (changes === 0) {
  console.log(`\n⚠️ هیچ تغییری لازم نبود`);
} else {
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`\n✅ تمام! (${changes} تغییر)`);
}