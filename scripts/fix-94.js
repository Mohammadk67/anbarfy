const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const dpPath = path.join(__dirname, '..', 'public', 'jalali-datepicker.js');

fs.copyFileSync(dpPath, path.join(backupDir, 'jalali-datepicker.js.' + ts + '.bak'));
console.log('💾 بکاپ گرفته شد');

let js = fs.readFileSync(dpPath, 'utf8');

// ═══════════════════════════════════════════
// ۱. اصلاح div (Math.floor → Math.trunc)
// ═══════════════════════════════════════════
const oldDiv = "function div(a, b) { return Math.floor(a / b); }";
const newDiv = "function div(a, b) { return Math.trunc(a / b); }";

if (js.includes(oldDiv)) {
  js = js.replace(oldDiv, newDiv);
  console.log('✅ ۱. div اصلاح شد (Math.trunc)');
} else {
  console.log('⚠️ div پیدا نشد — با regex تلاش می‌کنم');
  js = js.replace(/function div\(a,\s*b\)\s*\{\s*return Math\.floor\(a\s*\/\s*b\);\s*\}/, 
                  'function div(a, b) { return Math.trunc(a / b); }');
}

// ═══════════════════════════════════════════
// ۲. اصلاح mod (چون از floor استفاده می‌کرد)
// ═══════════════════════════════════════════
const oldMod = "function mod(a, b) { return a - Math.floor(a / b) * b; }";
const newMod = "function mod(a, b) { return a - Math.trunc(a / b) * b; }";

if (js.includes(oldMod)) {
  js = js.replace(oldMod, newMod);
  console.log('✅ ۲. mod اصلاح شد (Math.trunc)');
} else {
  console.log('⚠️ mod پیدا نشد — با regex تلاش می‌کنم');
  js = js.replace(/function mod\(a,\s*b\)\s*\{\s*return a\s*-\s*Math\.floor\(a\s*\/\s*b\)\s*\*\s*b;\s*\}/, 
                  'function mod(a, b) { return a - Math.trunc(a / b) * b; }');
}

// ═══════════════════════════════════════════
// ۳. چک نهایی
// ═══════════════════════════════════════════
const ok1 = js.includes('Math.trunc(a / b)') && !js.includes('Math.floor(a / b)');
console.log('📊 بررسی:');
console.log('   div اصلاح شده: ' + (js.includes("function div(a, b) { return Math.trunc(a / b); }") ? '✅' : '❌'));
console.log('   mod اصلاح شده: ' + (js.includes("function mod(a, b) { return a - Math.trunc(a / b) * b; }") ? '✅' : '❌'));

fs.writeFileSync(dpPath, js, 'utf8');
console.log('\n✅ تمام!');