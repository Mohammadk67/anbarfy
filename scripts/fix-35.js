const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const app = fs.readFileSync(appPath, 'utf8');
const lines = app.split('\n');

console.log('🔍 خطوط 6790 تا 6820:\n');
for (let i = 6789; i < 6820; i++) {
  if (lines[i] !== undefined) {
    console.log((i + 1) + ': ' + lines[i]);
  }
}