const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'public', 'app2.js');
const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
fs.copyFileSync(filePath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let content = fs.readFileSync(filePath, 'utf8');
let changes = 0;

// nav: pushState بدون hash
if (content.includes("history.pushState({ type: 'page', page: page }, '', '#' + page);")) {
  content = content.replace(
    "history.pushState({ type: 'page', page: page }, '', '#' + page);",
    "try { history.pushState({ type: 'page', page: page }, '', ''); } catch(e) { console.warn('history error:', e); }"
  );
  changes++;
  console.log('✅ pushState page → بدون hash');
}

if (content.includes("history.replaceState({ type: 'page', page: page }, '', '#' + page);")) {
  content = content.replace(
    "history.replaceState({ type: 'page', page: page }, '', '#' + page);",
    "try { history.replaceState({ type: 'page', page: page }, '', ''); } catch(e) { console.warn('history error:', e); }"
  );
  changes++;
  console.log('✅ replaceState page → بدون hash');
}

if (content.includes("history.pushState({ type: 'modal' }, '', '');")) {
  content = content.replace(
    "history.pushState({ type: 'modal' }, '', '');",
    "try { history.pushState({ type: 'modal' }, '', ''); } catch(e) { console.warn('history error:', e); }"
  );
  changes++;
  console.log('✅ pushState modal → try/catch');
}

if (content.includes("history.replaceState({ type: 'page', page: 'dashboard' }, '', '#dashboard');")) {
  content = content.replace(
    "history.replaceState({ type: 'page', page: 'dashboard' }, '', '#dashboard');",
    "try { history.replaceState({ type: 'page', page: 'dashboard' }, '', ''); } catch(e) { console.warn('history error:', e); }"
  );
  changes++;
  console.log('✅ replaceState dashboard → بدون hash');
}

fs.writeFileSync(filePath, content, 'utf8');
console.log(`\n✅ تمام! (${changes} تغییر)`);