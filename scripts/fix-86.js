const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__todayTasksInjected')) {
  console.log('⏭️ قبلاً اضافه شده');
  process.exit(0);
}

// ═══════════════════════════════════════════
// ۱. تابع جدید — قبل از renderDashboard
// ═══════════════════════════════════════════
const renderDashMarker = 'function renderDashboard() {';
if (!app.includes(renderDashMarker)) {
  console.error('❌ renderDashboard پیدا نشد');
  process.exit(1);
}

const todayTasksFunc = `function renderTodayTasks() {
  const box = document.getElementById('dashTodayTasks');
  if (!box) return;

  const today = todayISO();
  const tasks = [];

  // ─── ۱. یادآورهای امروز و عقب‌افتاده ───
  const todayReminders = (state.reminders || []).filter(function(r) {
    if (r.status === 'done') return false;
    if (!r.due_date) return false;
    return r.due_date <= today;
  }).sort(function(a, b) {
    return (a.due_date || '').localeCompare(b.due_date || '');
  }).slice(0, 3);

  todayReminders.forEach(function(r) {
    const c = state.customers.find(function(x) { return x.id === r.customer_id; });
    const overdue = r.due_date < today;
    tasks.push({
      icon: 'ph-bell',
      color: overdue ? 'var(--danger)' : 'var(--warn)',
      title: r.title || 'یادآور',
      sub: (c ? c.name + ' • ' : '') + (overdue ? 'عقب‌افتاده از ' + toFa(r.due_date) : 'امروز'),
      action: function() {
        if (c) openCustomerProfile(c.id);
        else toast('<i class="ph ph-bell"></i> ' + (r.title || ''));
      }
    });
  });

  // ─── ۲. فاکتورهای سررسید ───
  const dueInvoices = (state.invoices || []).filter(function(inv) {
    if (inv.type !== 'sale') return false;
    if (inv.status !== 'issued') return false;
    if (!inv.due_date) return false;
    const paid = Number(inv.paid_amount) || 0;
    const final = Number(inv.final) || 0;
    if (paid >= final) return false;
    return inv.due_date <= today;
  }).sort(function(a, b) {
    return (a.due_date || '').localeCompare(b.due_date || '');
  }).slice(0, 3);

  dueInvoices.forEach(function(inv) {
    const overdue = inv.due_date < today;
    const remain = (Number(inv.final) || 0) - (Number(inv.paid_amount) || 0);
    tasks.push({
      icon: 'ph-receipt',
      color: overdue ? 'var(--danger)' : 'var(--primary)',
      title: 'فاکتور #' + faNum(inv.no),
      sub: (inv.customer_name || '—') + ' • ' + (overdue ? 'سررسید گذشته' : 'سررسید امروز') + ' • مانده: ' + faNum(remain) + ' ت',
      action: function() { showInvoice(inv.id); }
    });
  });

  // ─── ۳. کالاهای کم‌موجود ───
  const activeProducts = (state.products || []).filter(function(p) { return !p.is_archived; });
  const lowStock = activeProducts.filter(function(p) {
    const total = totalStockOf(p.id);
    const min = Number(p.min_stock) || 0;
    return total <= min;
  }).slice(0, 3);

  lowStock.forEach(function(p) {
    tasks.push({
      icon: 'ph-package',
      color: 'var(--warn)',
      title: p.name,
      sub: 'موجودی: ' + smartQty(totalStockOf(p.id), p.unit) + ' • حداقل: ' + smartQty(p.min_stock, p.unit),
      action: function() { openProductForm(p); }
    });
  });

  // ─── ۴. مشتریان ویزیت امروز ───
  // تبدیل روز هفته میلادی به شمسی: شنبه=0، یکشنبه=1، ...، جمعه=6
  const jsDay = new Date().getDay(); // 0=یکشنبه، 6=شنبه
  const todayWeekDay = (jsDay + 1) % 7; // شنبه=0

  const visitCustomers = (state.customers || []).filter(function(c) {
    if (c.is_active === false) return false;
    return Number(c.visit_day) === todayWeekDay;
  }).slice(0, 3);

  visitCustomers.forEach(function(c) {
    const parts = ['ویزیت امروز'];
    if (c.phone) parts.push(c.phone);
    if (c.city) parts.push(c.city);
    tasks.push({
      icon: 'ph-map-pin',
      color: 'var(--accent)',
      title: c.name,
      sub: parts.join(' • '),
      action: function() { openCustomerProfile(c.id); }
    });
  });

  // ─── رندر ───
  if (!tasks.length) {
    box.innerHTML = '<div class="empty-state" style="padding:24px;font-size:13px"><i class="ph ph-check-circle" style="color:var(--success);font-size:36px"></i> امروز کار خاصی نداری</div>';
    return;
  }

  box.innerHTML = tasks.map(function(t, i) {
    return '<div class="item item-clickable" data-task-idx="' + i + '">' +
      '<div class="item-row">' +
      '<div style="width:40px;height:40px;border-radius:12px;background:' + t.color + '20;color:' + t.color + ';display:flex;align-items:center;justify-content:center;flex-shrink:0">' +
      '<i class="ph ' + t.icon + '" style="font-size:18px"></i>' +
      '</div>' +
      '<div style="flex:1;min-width:0;margin-inline-start:10px">' +
      '<div class="item-title" style="font-size:14px">' + esc(t.title) + '</div>' +
      '<div class="item-sub">' + esc(t.sub) + '</div>' +
      '</div>' +
      '<i class="ph ph-caret-left" style="color:var(--muted);font-size:16px;flex-shrink:0"></i>' +
      '</div></div>';
  }).join('');

  box.querySelectorAll('[data-task-idx]').forEach(function(el) {
    el.addEventListener('click', function() {
      const idx = Number(el.dataset.taskIdx);
      if (tasks[idx] && tasks[idx].action) tasks[idx].action();
    });
  });
}

`;

app = app.replace(renderDashMarker, todayTasksFunc + renderDashMarker);
console.log('✅ ۱. تابع renderTodayTasks اضافه شد');

// ═══════════════════════════════════════════
// ۲. فراخوانی در renderDashboard
// ═══════════════════════════════════════════
// پیدا کردن renderDashboard
const dashIdx = app.indexOf(renderDashMarker);
if (dashIdx === -1) {
  console.error('❌ renderDashboard پیدا نشد');
  process.exit(1);
}

// پیدا کردن پایان تابع با شمارش {} 
let depth = 0;
let i = dashIdx;
let foundStart = false;
let end = -1;
while (i < app.length) {
  if (app[i] === '{') { depth++; foundStart = true; }
  else if (app[i] === '}') {
    depth--;
    if (foundStart && depth === 0) { end = i; break; }
  }
  i++;
}

if (end === -1) {
  console.error('❌ پایان renderDashboard پیدا نشد');
  process.exit(1);
}

// درج فراخوانی قبل از } پایانی
const beforeClosing = app.slice(0, end);
const afterClosing = app.slice(end);

if (!beforeClosing.includes('renderTodayTasks();')) {
  // آخرین خط قبل از } رو با فراخوانی جدید جایگزین کن
  const newBeforeClosing = beforeClosing.replace(/\s*$/, '\n  renderTodayTasks();\n');
  app = newBeforeClosing + afterClosing;
  console.log('✅ ۲. فراخوانی renderTodayTasks اضافه شد');
} else {
  console.log('⏭️ ۲. فراخوانی قبلاً هست');
}

// ═══════════════════════════════════════════
// ۳. علامت
// ═══════════════════════════════════════════
app += '\nwindow.__todayTasksInjected = true;\n';

fs.writeFileSync(appPath, app, 'utf8');

// تأیید
const verify = app.includes('__todayTasksInjected') && app.includes('renderTodayTasks();');
console.log('📊 بررسی: ' + (verify ? 'درست ✅' : 'مشکل ❌'));

// ═══════════════════════════════════════════
// ۴. CACHE_VERSION
// ═══════════════════════════════════════════
fs.copyFileSync(path.join(__dirname, '..', 'public', 'service-worker.js'), path.join(backupDir, `service-worker.js.${ts}.bak`));
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');