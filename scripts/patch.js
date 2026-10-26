// ============================================================
// patch.js — ابزار ویرایش امن فایل‌ها
// ============================================================
const fs = require('fs');
const path = require('path');
const { backupFile } = require('./backup');

const PROJECT_ROOT = path.resolve(__dirname, '..');

function readFile(relPath) {
  const fullPath = path.join(PROJECT_ROOT, relPath);
  if (!fs.existsSync(fullPath)) throw new Error(`فایل پیدا نشد: ${relPath}`);
  return fs.readFileSync(fullPath, 'utf8');
}

function writeFile(relPath, content) {
  const fullPath = path.join(PROJECT_ROOT, relPath);
  fs.writeFileSync(fullPath, content, 'utf8');
}

function countOccurrences(content, search) {
  if (!search) return 0;
  let count = 0;
  let pos = 0;
  while ((pos = content.indexOf(search, pos)) !== -1) {
    count++;
    pos += search.length;
  }
  return count;
}

// عملیات‌ها
function replaceOnce(content, search, replace) {
  const idx = content.indexOf(search);
  if (idx === -1) throw new Error(`الگو پیدا نشد:\n${search.slice(0, 200)}`);
  return content.slice(0, idx) + replace + content.slice(idx + search.length);
}

function replaceAll(content, search, replace) {
  const count = countOccurrences(content, search);
  if (count === 0) throw new Error(`الگو پیدا نشد:\n${search.slice(0, 200)}`);
  return content.split(search).join(replace);
}

function insertBefore(content, marker, text) {
  const idx = content.indexOf(marker);
  if (idx === -1) throw new Error(`نشانگر پیدا نشد:\n${marker.slice(0, 200)}`);
  return content.slice(0, idx) + text + content.slice(idx);
}

function insertAfter(content, marker, text) {
  const idx = content.indexOf(marker);
  if (idx === -1) throw new Error(`نشانگر پیدا نشد:\n${marker.slice(0, 200)}`);
  const endIdx = idx + marker.length;
  return content.slice(0, endIdx) + text + content.slice(endIdx);
}

function appendToFile(content, text) {
  return content + text;
}

function prependToFile(content, text) {
  return text + content;
}

function deleteBlock(content, search) {
  const idx = content.indexOf(search);
  if (idx === -1) throw new Error(`بلوک پیدا نشد:\n${search.slice(0, 200)}`);
  return content.slice(0, idx) + content.slice(idx + search.length);
}

function applyOperation(content, op) {
  switch (op.type) {
    case 'replace':       return replaceOnce(content, op.search, op.replace);
    case 'replaceAll':    return replaceAll(content, op.search, op.replace);
    case 'insertBefore':  return insertBefore(content, op.marker, op.text);
    case 'insertAfter':   return insertAfter(content, op.marker, op.text);
    case 'append':        return appendToFile(content, op.text);
    case 'prepend':       return prependToFile(content, op.text);
    case 'delete':        return deleteBlock(content, op.search);
    default:
      throw new Error(`نوع عملیات نامعتبر: ${op.type}`);
  }
}

function applyToFile(relPath, operations) {
  console.log(`\n📄 فایل: ${relPath}`);
  backupFile(relPath);
  let content = readFile(relPath);
  let opIndex = 0;
  for (const op of operations) {
    opIndex++;
    try {
      const before = content.length;
      content = applyOperation(content, op);
      const after = content.length;
      const diff = after - before;
      const sign = diff >= 0 ? '+' : '';
      console.log(`  ✅ ${opIndex}. ${op.type} (${sign}${diff} بایت)`);
      if (op.note) console.log(`     ℹ️  ${op.note}`);
    } catch (err) {
      console.error(`  ❌ ${opIndex}. ${op.type} ناموفق: ${err.message}`);
      throw err;
    }
  }
  writeFile(relPath, content);
  console.log(`  💾 ذخیره شد.`);
  return true;
}

module.exports = { applyToFile, readFile, writeFile, countOccurrences };