import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

// --- Patch 1: core.js (scalable hash-chain verification beyond 5000 rows) ---
const corePath = 'redesign/stage3/src/core.js';
let core = fs.readFileSync(corePath, 'utf8');
if (core.length < 10000) throw new Error('core.js unexpectedly small before patch');

const oldChainRe = /const all = await db\.all\('SELECT \* FROM audit_events ORDER BY seq ASC LIMIT 5000'\);\r?\n(\s*)let chainValid = true; let prev = 'GENESIS';/;
if (!oldChainRe.test(core)) throw new Error('Target audit chain block not found in core.js');

core = core.replace(oldChainRe, (_, indent) => [
  `const cntRow = await db.first('SELECT COUNT(*) AS c FROM audit_events');`,
  `${indent}const totalAudit = Number(cntRow?.c || 0);`,
  `${indent}const all = totalAudit <= 5000`,
  `${indent}  ? await db.all('SELECT * FROM audit_events ORDER BY seq ASC')`,
  `${indent}  : await db.all('SELECT * FROM (SELECT * FROM audit_events ORDER BY seq DESC LIMIT 1000) ORDER BY seq ASC');`,
  `${indent}let chainValid = true; let prev = totalAudit <= 5000 ? 'GENESIS' : (all[0]?.prev_hash || 'GENESIS');`
].join('\n'));
fs.writeFileSync(corePath, core, 'utf8');

// --- Patch 2: ui.js (Asia/Tehran timezone + manual audit refresh button) ---
const uiPath = 'redesign/stage3/src/ui.js';
let ui = fs.readFileSync(uiPath, 'utf8');
if (ui.length < 20000) throw new Error('ui.js unexpectedly small before patch');

const oldDate = "const faDate=v=>v?new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(v)):'—';";
const newDate = "const faDate=v=>v?new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tehran'}).format(new Date(v)):'—';";
if (!ui.includes(oldDate)) throw new Error('Target faDate line not found in ui.js');
ui = ui.replace(oldDate, newDate);

const oldAuditPrefix = "if(tab==='audit'){box.innerHTML='<p>اعتبار زنجیره ممیزی: <b>'+(d.chainValid?'سالم':'نیازمند بررسی')+'</b></p>'+";
const newAuditPrefix = "if(tab==='audit'){box.innerHTML='<div class=\"row between\" style=\"margin-bottom:8px\"><p>اعتبار زنجیره ممیزی: <b>'+(d.chainValid?'سالم':'نیازمند بررسی')+'</b> ('+faDigits(d.items.length)+' رویداد اخیر)</p><button type=\"button\" class=\"button secondary small\" id=\"refresh-audit\">بروزرسانی ممیزی</button></div>'+";
const oldAuditSuffix = "+'<pre>'+esc(JSON.stringify({before:x.before,after:x.after,hash:x.eventHash},null,2))+'</pre></article>').join(''):'<p>موردی نیست</p>')}";
const newAuditSuffix = "+'<pre>'+esc(JSON.stringify({before:x.before,after:x.after,hash:x.eventHash},null,2))+'</pre></article>').join(''):'<p>موردی نیست</p>');const rBtn=$('#refresh-audit');if(rBtn)rBtn.addEventListener('click',()=>load().catch(err=>msg(err.message)))}";

if (!ui.includes(oldAuditPrefix) || !ui.includes(oldAuditSuffix)) {
  throw new Error('Target audit render block not found in ui.js');
}
ui = ui.replace(oldAuditPrefix, newAuditPrefix).replace(oldAuditSuffix, newAuditSuffix);
fs.writeFileSync(uiPath, ui, 'utf8');

// --- Syntax verification before running tests ---
execFileSync(process.execPath, ['--check', corePath], { stdio: 'inherit' });
execFileSync(process.execPath, ['--check', uiPath], { stdio: 'inherit' });
console.log('PATCH_OK: core.js & ui.js patched and syntax-verified.');