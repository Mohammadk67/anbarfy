import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve('redesign/stage3/src');
const files = fs.readdirSync(srcDir).filter(f => f.endsWith('.js')).sort();

console.log('--- 1. ADMIN AUDIT UI SNIPPETS IN ui.js ---');
const uiLines = fs.readFileSync(path.join(srcDir, 'ui.js'), 'utf8').split(/\r?\n/);
const printed = new Set();
uiLines.forEach((line, idx) => {
  if (/admin\/audit|loadAudit|renderAudit|ممیزی|auditItems|chainValid/i.test(line)) {
    const start = Math.max(0, idx - 2);
    const end = Math.min(uiLines.length - 1, idx + 8);
    for (let i = start; i <= end; i++) {
      if (!printed.has(i)) {
        printed.add(i);
        console.log(`ui.js:${i + 1}: ${uiLines[i]}`);
      }
    }
    console.log('...');
  }
});

console.log('\n--- 2. ALL API ROUTES ACROSS redesign/stage3/src ---');
for (const f of files) {
  if (f === 'ui.js' || f === 'font.js' || f === 'format.js') continue;
  const lines = fs.readFileSync(path.join(srcDir, f), 'utf8').split(/\r?\n/);
  const routes = [];
  lines.forEach((line, i) => {
    if (/\/api\//.test(line) && /(path\s*===|path\.match|path\.startsWith)/.test(line)) {
      routes.push(`  ${f}:${i + 1}: ${line.trim()}`);
    }
  });
  if (routes.length) {
    console.log(`[${f}] (${routes.length} routes)`);
    console.log(routes.join('\n'));
  }
}

console.log('\n--- 3. TENANT ISOLATION SQL AUDIT (QUERIES ON TENANT TABLES WITHOUT tenant_id) ---');
const tenantTables = [
  'products','categories','units','warehouses','stock_balances','stock_movements',
  'suppliers','supplier_products','purchase_invoices','purchase_returns',
  'customers','sales_invoices','sales_proformas','sales_returns',
  'cheques','customer_receipts','supplier_payments','ai_analyses','tenant_settings'
];
const tblRegex = new RegExp(`\\b(?:FROM|INTO|UPDATE|JOIN)\\s+(${tenantTables.join('|')})\\b`, 'i');
let findings = 0;

for (const f of files) {
  if (f === 'ui.js' || f === 'font.js' || f === 'format.js') continue;
  const content = fs.readFileSync(path.join(srcDir, f), 'utf8');
  const sqlRegex = /`([\s\S]*?)`|'([^'\n]*\b(?:SELECT|INSERT|UPDATE|DELETE)\b[^'\n]*)'/g;
  let m;
  while ((m = sqlRegex.exec(content)) !== null) {
    const sql = (m[1] || m[2] || '').trim();
    if (!/\b(SELECT|INSERT|UPDATE|DELETE)\b/i.test(sql)) continue;
    const tMatch = sql.match(tblRegex);
    if (tMatch && !/\btenant_id\b/i.test(sql)) {
      findings++;
      const lineNo = content.slice(0, m.index).split(/\r?\n/).length;
      const preview = sql.replace(/\s+/g, ' ').slice(0, 140);
      console.log(`  [FLAG #${findings}] ${f}:${lineNo} (table: ${tMatch[1]}) -> ${preview}`);
    }
  }
}
if (findings === 0) console.log('  OK: All scanned queries on tenant tables reference tenant_id.');

console.log('\n--- 4. ROLE / RBAC CHECKS IN BACKEND ---');
for (const f of files) {
  if (f === 'ui.js' || f === 'font.js' || f === 'format.js') continue;
  const lines = fs.readFileSync(path.join(srcDir, f), 'utf8').split(/\r?\n/);
  const hits = lines
    .map((l, i) => ({ i: i + 1, l: l.trim() }))
    .filter(x => /role|requireCustomer|requireAdmin|user_kind|platform_admin/i.test(x.l) && /function|throw|if\s*\(/.test(x.l))
    .slice(0, 12);
  if (hits.length) {
    console.log(`[${f}]`);
    hits.forEach(h => console.log(`  L${h.i}: ${h.l.slice(0, 120)}`));
  }
}