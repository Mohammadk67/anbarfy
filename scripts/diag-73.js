const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const lines = html.split('\n');

console.log('🔍 بررسی وضعیت بعد از fix-72:\n');

// چک main
console.log('📌 main:');
console.log('   <main: ' + (html.includes('<main') ? '✅' : '❌'));
console.log('   </main>: ' + (html.includes('</main>') ? '✅' : '❌'));

// چک page-dashboard
console.log('\n📌 page-dashboard:');
console.log('   ' + (html.includes('id="page-dashboard"') ? '✅' : '❌'));

// نمایش بخش header + offline button
console.log('\n📌 نمایش خطوط 80-100 (هدر):\n');
for (let i = 79; i < 100; i++) {
  if (lines[i] !== undefined) {
    console.log((i + 1) + ': ' + lines[i].slice(0, 130));
  }
}

// چک section های HTML
console.log('\n📌 section های HTML:');
const sectionRegex = /id="page-([a-z]+)"/g;
let m;
while ((m = sectionRegex.exec(html)) !== null) {
  console.log('   - page-' + m[1]);
}