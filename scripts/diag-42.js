const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const app = fs.readFileSync(appPath, 'utf8');
const lines = app.split('\n');

console.log('=== خطوط 940 تا 960 ===\n');
for (let i = 939; i < 960; i++) {
  if (lines[i] !== undefined) {
    console.log((i + 1) + ': ' + JSON.stringify(lines[i]));
  }
}