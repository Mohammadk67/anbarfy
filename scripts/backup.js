// ============================================================
// backup.js — بکاپ‌گیری امن قبل از هر تغییر
// ============================================================
const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const BACKUP_DIR = path.join(__dirname, 'backups');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function timestamp() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function backupFile(relPath) {
  const fullPath = path.join(PROJECT_ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`❌ فایل پیدا نشد: ${relPath}`);
    return null;
  }
  ensureDir(BACKUP_DIR);
  const ts = timestamp();
  const safeName = relPath.replace(/[\\\/]/g, '_');
  const backupPath = path.join(BACKUP_DIR, `${safeName}.${ts}.bak`);
  fs.copyFileSync(fullPath, backupPath);
  console.log(`💾 بکاپ: ${relPath} → ${path.basename(backupPath)}`);
  return backupPath;
}

function backupMultiple(files) {
  const backups = [];
  for (const f of files) {
    const b = backupFile(f);
    if (b) backups.push({ original: f, backup: b });
  }
  return backups;
}

function restoreFromBackup(backupInfo) {
  if (!backupInfo || !backupInfo.backup) return false;
  const fullPath = path.join(PROJECT_ROOT, backupInfo.original);
  fs.copyFileSync(backupInfo.backup, fullPath);
  console.log(`🔄 برگشت: ${backupInfo.original}`);
  return true;
}

module.exports = { backupFile, backupMultiple, restoreFromBackup, timestamp, ensureDir };

// اجرای مستقیم: node scripts/backup.js public/app2.js
if (require.main === module) {
  const args = process.argv.slice(2);
  if (!args.length) {
    console.log('استفاده: node scripts/backup.js <file1> [file2] ...');
    process.exit(1);
  }
  backupMultiple(args);
}