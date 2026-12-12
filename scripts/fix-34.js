const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const app = fs.readFileSync(appPath, 'utf8');

// جستجوی هر چیزی که به AUDIT_KEY شباهت داره
const patterns = ['AUDIT_KEY', 'anbar_audit_v1'];

patterns.forEach(function(p) {
  const regex = new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
  const positions = [];
  let pos = 0;
  while ((pos = app.indexOf(p, pos)) !== -1) {
    positions.push(pos);
    pos += p.length;
  }
  console.log(`\n🔍 "${p}": ${positions.length} مورد`);
  positions.slice(0, 10).forEach(function(pp) {
    const line = app.slice(0, pp).split('\n').length;
    const lineContent = app.slice(pp, app.indexOf('\n', pp)).slice(0, 100);
    console.log(`   خط ${line}: ${lineContent}`);
  });
});

// جستجوی تابع auditLog
const logCount = (app.match(/function auditLog\(/g) || []).length;
console.log(`\n🔍 "function auditLog(": ${logCount} مورد`);

// جستجوی __phase5
const p1 = (app.match(/__phase5Injected/g) || []).length;
const p2 = (app.match(/__phase5Final/g) || []).length;
console.log(`🔍 __phase5Injected: ${p1}`);
console.log(`🔍 __phase5Final: ${p2}`);