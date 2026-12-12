const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const app = fs.readFileSync(appPath, 'utf8');
const lines = app.split('\n');

// پیدا کردن loginForm
const idx = app.indexOf("$('#loginForm')?.addEventListener");
if (idx === -1) {
  console.log('❌ loginForm پیدا نشد');
  process.exit(1);
}

const lineNum = app.slice(0, idx).split('\n').length;
console.log('📍 loginForm در خط ' + lineNum + '\n');
console.log('=== نمایش با JSON (دقیق) ===\n');

for (let i = lineNum - 1; i < lineNum + 30; i++) {
  if (lines[i] !== undefined) {
    console.log((i + 1) + ': ' + JSON.stringify(lines[i]));
  }
}