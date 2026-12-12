const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const workerPath = path.join(__dirname, '..', '_worker.js');

fs.copyFileSync(workerPath, path.join(backupDir, `_worker.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let worker = fs.readFileSync(workerPath, 'utf8');

if (worker.includes('handleRestore')) {
  console.log('⏭️ قبلاً اضافه شده');
  process.exit(0);
}

// ═══════════════════════════════════════════
// تابع بازیابی
// ═══════════════════════════════════════════
const restoreFunc = `

// ═══════════════════════════════════════════════════════════
// بازیابی از بکاپ (Restore)
// ═══════════════════════════════════════════════════════════
async function handleRestore(request, env) {
  const user = await getAuthUser(request, env);
  if (!user) return err('احراز هویت نشده', 401);
  if (user.role !== 'owner' && user.role !== 'admin') {
    return err('فقط مالک یا مدیر می‌تواند بازیابی کند', 403);
  }

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return err('فرمت JSON نامعتبر', 400);
  }

  // ترتیب جداول (وابستگی‌ها اول)
  const restoreOrder = [
    'warehouses',
    'products',
    'customers',
    'suppliers',
    'invoices',
    'quotations',
    'notes',
    'reminders',
    'payments',
    'transactions',
    'transfers',
    'product_stocks',
    'invoice_items',
    'quotation_items',
    'supplier_products',
    'customer_opening_balances'
  ];

  const results = {};

  try {
    for (const table of restoreOrder) {
      const rows = body[table];
      if (!rows || !Array.isArray(rows) || rows.length === 0) {
        results[table] = 0;
        continue;
      }

      if (!ALLOWED_TABLES[table]) {
        results[table] = 'skip';
        continue;
      }

      const allowed = ALLOWED_TABLES[table];
      let inserted = 0;

      // حذف قبلی (soft delete اگه جدول deleted_at داره، وگرنه hard)
      if (allowed.includes('deleted_at')) {
        try {
          await env.DB.prepare('UPDATE ' + table + ' SET deleted_at = CURRENT_TIMESTAMP WHERE deleted_at IS NULL').run();
        } catch (e) {}
      }

      // دسته‌بندی رکوردها
      for (const row of rows) {
        const clean = sanitizeRow(table, row);
        if (!clean || !Object.keys(clean).length) continue;

        const cols = Object.keys(clean);
        const placeholders = cols.map(() => '?').join(', ');
        const vals = cols.map(c => clean[c] === undefined ? null : clean[c]);

        try {
          const conflictCols = table === 'product_stocks' ? ['product_id', 'warehouse_id'] : ['id'];
          const updateSet = cols.filter(c => !conflictCols.includes(c))
            .map(c => c + ' = excluded.' + c).join(', ');

          const sql = 'INSERT INTO ' + table + ' (' + cols.join(',') + ') VALUES (' + placeholders + ')' +
            (updateSet ? ' ON CONFLICT(' + conflictCols.join(',') + ') DO UPDATE SET ' + updateSet : '');

          await env.DB.prepare(sql).bind(...vals).run();
          inserted++;
        } catch (e) {
          console.warn('Restore row error [' + table + ']:', e.message);
        }
      }

      results[table] = inserted;
    }

    return json({ ok: true, results: results });
  } catch (e) {
    console.error('Restore error:', e);
    return err('خطا در بازیابی: ' + e.message, 500);
  }
}

`;

// درج قبل از تعریف json()
const marker = 'function json(data, status';
if (!worker.includes(marker)) {
  console.error('❌ marker json پیدا نشد');
  process.exit(1);
}

worker = worker.replace(marker, restoreFunc + marker);
console.log('✅ تابع handleRestore اضافه شد');

// ═══════════════════════════════════════════
// endpoint
// ═══════════════════════════════════════════
const endpointMarker = "  if (path === '/api/backup/telegram' && method === 'POST') {";
if (worker.includes(endpointMarker)) {
  worker = worker.replace(endpointMarker,
    "  if (path === '/api/restore' && method === 'POST') return handleRestore(request, env);\n" +
    endpointMarker);
  console.log('✅ endpoint /api/restore اضافه شد');
} else {
  console.error('❌ marker backup/telegram پیدا نشد');
  process.exit(1);
}

fs.writeFileSync(workerPath, worker, 'utf8');
console.log('✅ تمام!');