const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__todayTasksV2')) {
  console.log('⏭️ قبلاً اضافه شده');
  process.exit(0);
}

// پیدا کردن تابع فعلی
const funcStart = app.indexOf('function renderTodayTasks() {');
if (funcStart === -1) {
  console.error('❌ renderTodayTasks پیدا نشد');
  process.exit(1);
}

// پیدا کردن پایان تابع
let depth = 0;
let i = funcStart;
let foundStart = false;
let end = -1;
while (i < app.length) {
  if (app[i] === '{') { depth++; foundStart = true; }
  else if (app[i] === '}') {
    depth--;
    if (foundStart && depth === 0) { end = i + 1; break; }
  }
  i++;
}

if (end === -1) {
  console.error('❌ پایان تابع پیدا نشد');
  process.exit(1);
}

// تابع جدید — بدون low stock، با یادداشت‌ها
const newFunc = `function renderTodayTasks() {
  const box = document.getElementById('dashTodayTasks');
  if (!box) return;

  const today = todayISO();
  const tasks = [];

  // ─── ۱. یادآورهای امروز و عقب‌افتاده (تماس‌ها) ───
  const todayReminders = (state.reminders || []).filter(function(r) {
    if (r.status === 'done') return false;
    if (!r.due_date) return false;
    return r.due_date <= today;
  }).sort(function(a, b) {
    return (a.due_date || '').localeCompare(b.due_date || '');
  }).slice(0, 4);

  todayReminders.forEach(function(r) {
    const c = state.customers.find(function(x) { return x.id === r.customer_id; });
    const overdue = r.due_date < today;
    const isCall = r.type === 'call' || r.type === 'followup';
    tasks.push({
      icon: isCall ? 'ph-phone-call' : 'ph-bell',
      color: overdue ? 'var(--danger)' : 'var(--warn)',
      title: (isCall ? '📞 ' : '🔔 ') + (r.title || 'یادآور'),
      sub: (c ? c.name + ' • ' : '') + (overdue ? 'عقب‌افتاده' : 'امروز'),
      action: function() {
        if (c && c.phone) {
          // اگه شماره داره، پیشنهاد تماس
          if (confirm('تماس با ' + c.name + '؟\\nشماره: ' + c.phone)) {
            window.location.href = 'tel:' + c.phone;
          }
        } else if (c) {
          openCustomerProfile(c.id);
        } else {
          toast('<i class="ph ph-bell"></i> ' + (r.title || ''));
        }
      }
    });
  });

  // ─── ۲. مشتریان ویزیت امروز (تماس‌ها) ───
  const jsDay = new Date().getDay();
  const todayWeekDay = (jsDay + 1) % 7;

  const visitCustomers = (state.customers || []).filter(function(c) {
    if (c.is_active === false) return false;
    return Number(c.visit_day) === todayWeekDay;
  }).slice(0, 3);

  visitCustomers.forEach(function(c) {
    const parts = [];
    if (c.phone) parts.push('📞 ' + c.phone);
    if (c.city) parts.push(c.city);
    tasks.push({
      icon: 'ph-phone',
      color: 'var(--accent)',
      title: '📍 ' + c.name,
      sub: 'ویزیت امروز' + (parts.length ? ' • ' + parts.join(' • ') : ''),
      action: function() {
        if (c.phone) {
          if (confirm('تماس با ' + c.name + '؟\\nشماره: ' + c.phone)) {
            window.location.href = 'tel:' + c.phone;
          }
        } else {
          openCustomerProfile(c.id);
        }
      }
    });
  });

  // ─── ۳. فاکتورهای سررسید (پیگیری مالی) ───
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
    const cust = state.customers.find(function(c) { return c.id === inv.customer_id; });
    tasks.push({
      icon: 'ph-receipt',
      color: overdue ? 'var(--danger)' : 'var(--primary)',
      title: '💰 فاکتور #' + faNum(inv.no),
      sub: (inv.customer_name || '—') + ' • مانده: ' + faNum(remain) + ' ت',
      action: function() {
        // اگه مشتری شماره داره، پیشنهاد تماس بده
        if (cust && cust.phone) {
          if (confirm('پیگیری با تماس؟\\n' + cust.name + ' — ' + cust.phone)) {
            window.location.href = 'tel:' + cust.phone;
            return;
          }
        }
        showInvoice(inv.id);
      }
    });
  });

  // ─── ۴. یادداشت‌های پین‌شده ───
  const pinnedNotes = (state.notes || []).filter(function(n) {
    if (n.deleted_at) return false;
    return n.is_pinned === 1 || n.is_pinned === true;
  }).slice(0, 3);

  pinnedNotes.forEach(function(n) {
    const catIcons = {
      general: 'ph-note',
      customer: 'ph-user',
      product: 'ph-package',
      task: 'ph-check-square',
      idea: 'ph-lightbulb'
    };
    const catIcon = catIcons[n.category] || 'ph-note';
    tasks.push({
      icon: catIcon,
      color: 'var(--primary)',
      title: '📌 ' + (n.title || 'یادداشت'),
      sub: (n.content || '').slice(0, 60) + ((n.content || '').length > 60 ? '...' : ''),
      action: function() {
        openNotesScreen();
      }
    });
  });

  // ─── ۵. همه یادداشت‌ها (اگه پین نداری) ───
  if (pinnedNotes.length === 0) {
    const recentNotes = (state.notes || [])
      .filter(function(n) { return !n.deleted_at; })
      .sort(function(a, b) {
        return (b.updated_at || b.created_at || '').localeCompare(a.updated_at || a.created_at || '');
      })
      .slice(0, 2);

    recentNotes.forEach(function(n) {
      tasks.push({
        icon: 'ph-notebook',
        color: 'var(--muted-dark)',
        title: '📝 ' + (n.title || 'یادداشت'),
        sub: 'آخرین یادداشت‌ها',
        action: function() { openNotesScreen(); }
      });
    });
  }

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
}`;

app = app.slice(0, funcStart) + newFunc + app.slice(end);
app += '\nwindow.__todayTasksV2 = true;\n';

fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ تابع renderTodayTasks بازنویسی شد');
console.log('   - کالاهای کم‌موجود حذف شد ✅');
console.log('   - تماس (phone call) اضافه شد ✅');
console.log('   - یادداشت‌ها اضافه شد ✅');

// CACHE_VERSION
fs.copyFileSync(path.join(__dirname, '..', 'public', 'service-worker.js'), path.join(backupDir, `service-worker.js.${ts}.bak`));
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');