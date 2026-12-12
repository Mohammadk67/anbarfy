const fs = require('fs');
const path = require('path');

const notesPath = path.join(__dirname, '..', 'public', 'notes.js');
const notes = fs.readFileSync(notesPath, 'utf8');

console.log('🔍 جستجوی note-icon:\n');

const idx = notes.indexOf('note-icon');
if (idx === -1) {
  console.log('❌ note-icon پیدا نشد');
} else {
  const lineNum = notes.slice(0, idx).split('\n').length;
  console.log('📍 خط ' + lineNum + '\n');
  // نمایش ۵ خط قبل و بعد
  const lines = notes.split('\n');
  for (let i = Math.max(0, lineNum - 3); i < lineNum + 3; i++) {
    if (lines[i] !== undefined) {
      console.log((i + 1) + ': ' + lines[i]);
    }
  }
}

console.log('\n🔍 جستجوی color:undefined:');
console.log('   ' + (notes.includes('color:undefined') ? '❌ هست' : '✅ نیست'));