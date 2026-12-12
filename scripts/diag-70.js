const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const lines = html.split('\n');

console.log('🔍 بررسی <main:');
let pos = 0;
while ((pos = html.indexOf('<main', pos)) !== -1) {
  const line = html.slice(0, pos).split('\n').length;
  console.log('   خط ' + line + ': ' + html.slice(pos, html.indexOf('\n', pos)).slice(0, 100));
  pos += 5;
}

console.log('\n🔍 بررسی </main>:');
pos = 0;
while ((pos = html.indexOf('</main>', pos)) !== -1) {
  const line = html.slice(0, pos).split('\n').length;
  console.log('   خط ' + line);
  pos += 7;
}

console.log('\n🔍 بررسی </section>:');
const sectionRegex = /<\/section>/g;
let m;
const sectionLines = [];
while ((m = sectionRegex.exec(html)) !== null) {
  const line = html.slice(0, m.index).split('\n').length;
  sectionLines.push(line);
}
console.log('   ' + sectionLines.join(', '));
console.log('   تعداد: ' + sectionLines.length);

console.log('\n🔍 جستجوی dashLowStock:');
pos = html.indexOf('dashLowStock');
if (pos !== -1) {
  const line = html.slice(0, pos).split('\n').length;
  console.log('   خط ' + line);
  for (let i = line - 1; i < line + 15; i++) {
    if (lines[i] !== undefined) {
      console.log((i + 1) + ': ' + lines[i].slice(0, 130));
    }
  }
} else {
  console.log('   ❌ پیدا نشد');
}

console.log('\n🔍 جستجوی بخش بعد از داشبورد (page-products):');
pos = html.indexOf('id="page-products"');
if (pos !== -1) {
  const line = html.slice(0, pos).split('\n').length;
  console.log('   خط ' + line);
  for (let i = line - 10; i < line + 5; i++) {
    if (lines[i] !== undefined) {
      console.log((i + 1) + ': ' + lines[i].slice(0, 130));
    }
  }
}