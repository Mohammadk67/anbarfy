// ============================================================
// diagnose-03.js — فقط نمایش، بدون تغییر
// ============================================================
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'public', 'app2.js');
const content = fs.readFileSync(filePath, 'utf8');

console.log('🔍 پیدا کردن همه case note_upsert...\n');

const positions = [];
let pos = 0;
while ((pos = content.indexOf("case 'note_upsert'", pos)) !== -1) {
  positions.push(pos);
  pos += 10;
}

console.log(`تعداد کل: ${positions.length}\n`);
console.log('='.repeat(60));

positions.forEach((p, i) => {
  // شماره خط
  const linesBefore = content.slice(0, p).split('\n');
  const lineNum = linesBefore.length;
  
  console.log(`\n🔹 مورد ${i + 1} (خط ${lineNum}, بایت ${p}):`);
  console.log('-'.repeat(60));
  console.log(content.slice(p, p + 250));
  console.log('-'.repeat(60));
});

console.log('\n' + '='.repeat(60));
console.log('✅ تشخیص تموم شد. هیچ تغییر انجام نشد.');