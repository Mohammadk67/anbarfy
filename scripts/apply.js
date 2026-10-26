// ============================================================
// apply.js — اجراکننده‌ی Recipe ها
// استفاده: node scripts/apply.js <feature-name>
// ============================================================
const fs = require('fs');
const path = require('path');
const { applyToFile } = require('./patch');
const { timestamp, ensureDir } = require('./backup');

const LOG_DIR = path.join(__dirname, 'logs');
const FEATURES_DIR = path.join(__dirname, 'features');

ensureDir(LOG_DIR);

const featureName = process.argv[2];

if (!featureName) {
  console.error('❌ استفاده: node scripts/apply.js <feature-name>');
  console.error('   مثال:  node scripts/apply.js hello-world');
  console.error('\n📋 فیچرهای موجود:');
  if (fs.existsSync(FEATURES_DIR)) {
    const files = fs.readdirSync(FEATURES_DIR).filter(f => f.endsWith('.json'));
    if (!files.length) console.error('   (خالی)');
    else files.forEach(f => console.error('   - ' + f.replace('.json', '')));
  }
  process.exit(1);
}

const recipePath = path.join(FEATURES_DIR, `${featureName}.json`);

if (!fs.existsSync(recipePath)) {
  console.error(`❌ Recipe پیدا نشد: ${recipePath}`);
  process.exit(1);
}

let recipe;
try {
  recipe = JSON.parse(fs.readFileSync(recipePath, 'utf8'));
} catch (err) {
  console.error(`❌ خطا در خواندن JSON: ${err.message}`);
  process.exit(1);
}

if (!recipe.operations || !Array.isArray(recipe.operations)) {
  console.error('❌ Recipe باید آرایه‌ی "operations" داشته باشد.');
  process.exit(1);
}

console.log(`\n${'='.repeat(60)}`);
console.log(`🔧 فیچر: ${featureName}`);
console.log(`📝 ${recipe.description || '—'}`);
console.log(`📋 تعداد عملیات: ${recipe.operations.length}`);
console.log(`${'='.repeat(60)}`);

const log = {
  feature: featureName,
  timestamp: new Date().toISOString(),
  description: recipe.description || '',
  status: 'started',
  results: []
};

let success = true;

try {
  // گروه‌بندی عملیات بر اساس فایل
  const byFile = new Map();
  for (const op of recipe.operations) {
    if (!op.file) throw new Error('هر عملیات باید فیلد "file" داشته باشد');
    if (!byFile.has(op.file)) byFile.set(op.file, []);
    byFile.get(op.file).push(op);
  }

  for (const [file, ops] of byFile) {
    try {
      applyToFile(file, ops);
      log.results.push({ file, count: ops.length, status: 'ok' });
    } catch (err) {
      log.results.push({ file, count: ops.length, status: 'failed', error: err.message });
      throw err;
    }
  }

  log.status = 'success';
  console.log(`\n${'='.repeat(60)}`);
  console.log(`✅ فیچر «${featureName}» با موفقیت اعمال شد!`);
  console.log(`${'='.repeat(60)}\n`);

} catch (err) {
  success = false;
  log.status = 'failed';
  log.error = err.message;
  console.error(`\n${'='.repeat(60)}`);
  console.error(`❌ خطا در اعمال فیچر: ${err.message}`);
  console.error(`⚠️  فایل‌های تغییریافته در پوشه scripts/backups/ قابل بازیابی هستن.`);
  console.error(`${'='.repeat(60)}\n`);
}

// ذخیره‌ی لاگ
const logFile = path.join(LOG_DIR, `${featureName}-${timestamp()}.log.json`);
fs.writeFileSync(logFile, JSON.stringify(log, null, 2), 'utf8');
console.log(`📝 لاگ: ${path.basename(logFile)}\n`);

process.exit(success ? 0 : 1);