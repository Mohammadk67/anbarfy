const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');

function backup(relPath) {
  const full = path.join(__dirname, '..', relPath);
  const safeName = relPath.replace(/[\\\/]/g, '_');
  fs.copyFileSync(full, path.join(backupDir, `${safeName}.${ts}.bak`));
  console.log(`💾 بکاپ: ${relPath}`);
}

// ═══════════════════════════════════════════
// ۱. index.html — تایل‌های جدید
// ═══════════════════════════════════════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

let htmlChanged = false;

if (!html.includes('data-ws="audit"')) {
  const settingsTile = /<button class="workspace-tile" data-ws="settings">[\s\S]*?<\/button>/;
  if (settingsTile.test(html)) {
    html = html.replace(settingsTile, `<button class="workspace-tile" data-ws="audit">
            <i class="ph ph-clipboard-text"></i>
            <span>گزارش تغییرات</span>
          </button>
          <button class="workspace-tile" data-ws="crm">
            <i class="ph ph-funnel"></i>
            <span>مدیریت فروش</span>
          </button>
          <button class="workspace-tile" data-ws="backup">
            <i class="ph ph-telegram-logo"></i>
            <span>پشتیبان تلگرام</span>
          </button>
          $&`);
    htmlChanged = true;
    console.log('✅ index.html: تایل‌های جدید اضافه شد');
  }
}

if (htmlChanged) fs.writeFileSync(htmlPath, html, 'utf8');

// ═══════════════════════════════════════════
// ۲. app2.js — کدهای فاز ۵
// ═══════════════════════════════════════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__phase5Final')) {
  console.log('⏭️ app2.js: قبلاً اضافه شده');
} else {
  const phase5Code = `

// ═══════════════════════════════════════════════════════════
// فاز ۵ — گزارش تغییرات، مدیریت فروش، پشتیبان تلگرام
// ═══════════════════════════════════════════════════════════
window.__phase5Final = true;

// ─────────── ۵.۱ گزارش تغییرات (Audit Log) ───────────
const AUDIT_KEY = 'anbar_audit_v1';

function auditLog(eventName, details) {
  try {
    const entry = {
      id: newId(),
      ts: new Date().toISOString(),
      user: (state.user && state.user.id) || 'ناشناس',
      event: eventName,
      details: details || {}
    };
    const logs = JSON.parse(localStorage.getItem(AUDIT_KEY) || '[]');
    logs.push(entry);
    if (logs.length > 500) logs.splice(0, logs.length - 500);
    localStorage.setItem(AUDIT_KEY, JSON.stringify(logs));
  } catch(e) { console.warn('audit error:', e); }
}

function showAuditLog() {
  const logs = JSON.parse(localStorage.getItem(AUDIT_KEY) || '[]');
  const reversed = logs.slice().reverse();

  if (reversed.length === 0) {
    openModal('گزارش تغییرات', '<div class="empty-state"><i class="ph ph-clipboard-text"></i>هنوز تغییری ثبت نشده</div>');
    return;
  }

  const listHtml = reversed.slice(0, 100).map(function(log) {
    const d = new Date(log.ts);
    const timeStr = d.toLocaleDateString('fa-IR') + ' - ' + d.toLocaleTimeString('fa-IR');
    const detailStr = log.details && Object.keys(log.details).length > 0
      ? '<div class="item-sub" style="font-size:10.5px;color:var(--muted)">' +
        esc(JSON.stringify(log.details)).slice(0, 90) + '</div>'
      : '';
    return '<div class="item" style="margin-bottom:6px;padding:10px 12px">' +
      '<div class="item-row">' +
      '<div style="flex:1;min-width:0">' +
      '<div class="item-title" style="font-size:13px">' + esc(log.event) + '</div>' +
      '<div class="item-sub" style="font-size:11px">' + timeStr + '</div>' +
      detailStr +
      '</div></div></div>';
  }).join('');

  openModal('گزارش تغییرات',
    '<div style="display:flex;justify-content:space-between;margin-bottom:10px">' +
    '<div style="font-size:12px;color:var(--muted)">' + faNum(reversed.length) + ' رکورد</div>' +
    '<button id="clearAuditBtn" style="background:rgba(220,38,38,.1);color:var(--danger);border:0;padding:6px 12px;border-radius:8px;font-weight:700;font-family:inherit;font-size:12px;cursor:pointer">پاک کردن</button>' +
    '</div>' + listHtml);

  const clr = document.getElementById('clearAuditBtn');
  if (clr) clr.addEventListener('click', function() {
    if (!confirm('همه گزارش‌ها پاک شوند؟')) return;
    localStorage.setItem(AUDIT_KEY, '[]');
    closeModal();
    toast('پاک شد');
  });
}

// ─────────── ۵.۲ مدیریت فروش (CRM) ───────────
const OPP_KEY = 'anbar_opportunities_v1';

const CRM_STAGES = [
  { value: 'lead',        label: 'سرنخ',      color: '#6b7280', prob: 10 },
  { value: 'qualified',   label: 'واجد شرایط', color: '#3b82f6', prob: 30 },
  { value: 'proposal',    label: 'پیشنهاد',    color: '#8b5cf6', prob: 50 },
  { value: 'negotiation', label: 'مذاکره',     color: '#f59e0b', prob: 70 },
  { value: 'won',         label: 'برنده',      color: '#059669', prob: 100 },
  { value: 'lost',        label: 'باخت',       color: '#dc2626', prob: 0 }
];

function getStageInfo(v) {
  return CRM_STAGES.find(function(s) { return s.value === v; }) || CRM_STAGES[0];
}

function getOpps() {
  try { return JSON.parse(localStorage.getItem(OPP_KEY) || '[]'); }
  catch(e) { return []; }
}

function saveOpps(list) {
  localStorage.setItem(OPP_KEY, JSON.stringify(list));
}

function showCRMDashboard() {
  const opps = getOpps();
  const active = opps.filter(function(o) { return o.stage !== 'won' && o.stage !== 'lost'; });
  const won = opps.filter(function(o) { return o.stage === 'won'; });
  const lost = opps.filter(function(o) { return o.stage === 'lost'; });

  const totalValue = active.reduce(function(s, o) { return s + (Number(o.amount) || 0); }, 0);
  const weighted = active.reduce(function(s, o) {
    return s + (Number(o.amount) || 0) * getStageInfo(o.stage).prob / 100;
  }, 0);
  const winRate = (won.length + lost.length) > 0
    ? Math.round(won.length / (won.length + lost.length) * 100) : 0;

  const pipelineHtml = CRM_STAGES.map(function(stage) {
    const list = opps.filter(function(o) { return o.stage === stage.value; });
    const val = list.reduce(function(s, o) { return s + (Number(o.amount) || 0); }, 0);
    const pct = totalValue > 0 ? (val / totalValue * 100) : 0;
    return '<div style="margin-bottom:10px">' +
      '<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">' +
      '<span style="font-weight:700;color:' + stage.color + '">' + stage.label + ' (' + faNum(list.length) + ')</span>' +
      '<span>' + faNum(val) + ' ت</span>' +
      '</div>' +
      '<div style="height:8px;background:rgba(79,70,229,.1);border-radius:4px;overflow:hidden">' +
      '<div style="width:' + pct + '%;height:100%;background:' + stage.color + ';border-radius:4px"></div>' +
      '</div></div>';
  }).join('');

  const listHtml = active.slice(0, 20).map(function(o) {
    const st = getStageInfo(o.stage);
    const c = state.customers.find(function(x) { return x.id === o.customer_id; });
    return '<div class="item" style="margin-bottom:8px;border-inline-start:3px solid ' + st.color + '">' +
      '<div class="item-row">' +
      '<div style="flex:1;min-width:0">' +
      '<div class="item-title" style="font-size:13px">' + esc(o.title) + '</div>' +
      '<div class="item-sub">' + esc(c ? c.name : '—') + ' • ' + faNum(o.amount) + ' ت</div>' +
      '<div class="item-sub" style="font-size:11px;color:' + st.color + '">' + st.label + ' • ' + faNum(st.prob) + '٪</div>' +
      '</div>' +
      '<button class="btn-icon cardex" data-opp-adv="' + o.id + '" title="مرحله بعد"><i class="ph ph-arrow-left"></i></button>' +
      '<button class="btn-icon danger" data-opp-del="' + o.id + '" title="حذف"><i class="ph ph-trash"></i></button>' +
      '</div></div>';
  }).join('');

  openModal('مدیریت فروش',
    '<button id="addOppBtn" class="btn-save" style="margin-bottom:16px"><i class="ph ph-plus"></i> فرصت فروش جدید</button>' +
    '<div class="stats-grid" style="margin-bottom:16px">' +
    '<div class="stat-card"><span class="stat-label">فعال</span><b>' + faNum(active.length) + '</b></div>' +
    '<div class="stat-card"><span class="stat-label">ارزش کل</span><b>' + faNum(totalValue) + '</b></div>' +
    '<div class="stat-card"><span class="stat-label">پیش‌بینی</span><b>' + faNum(weighted) + '</b></div>' +
    '<div class="stat-card"><span class="stat-label">نرخ برد</span><b>' + faNum(winRate) + '٪</b></div>' +
    '</div>' +
    '<div class="settings-section"><div class="settings-title"><i class="ph ph-funnel"></i> قیف فروش</div>' + pipelineHtml + '</div>' +
    '<div class="settings-section" style="margin-top:12px"><div class="settings-title"><i class="ph ph-list"></i> فرصت‌های فعال</div>' +
    (listHtml || '<div class="empty-state" style="padding:20px"><i class="ph ph-funnel"></i>فرصتی ثبت نشده</div>') + '</div>');

  // رویدادها
  const addBtn = document.getElementById('addOppBtn');
  if (addBtn) addBtn.addEventListener('click', showAddOpportunityForm);

  document.querySelectorAll('[data-opp-adv]').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const id = btn.dataset.oppAdv;
      const list = getOpps();
      const opp = list.find(function(o) { return o.id === id; });
      if (!opp) return;
      const idx = CRM_STAGES.findIndex(function(s) { return s.value === opp.stage; });
      const next = CRM_STAGES[Math.min(idx + 1, CRM_STAGES.length - 1)];
      if (next.value === opp.stage) return;
      opp.stage = next.value;
      opp.probability = next.prob;
      saveOpps(list);
      auditLog('تغییر مرحله فرصت', { title: opp.title, from: opp.stage, to: next.value });
      toast('<i class="ph ph-check-circle"></i> ' + next.label, 'success');
      closeModal();
      setTimeout(showCRMDashboard, 300);
    });
  });

  document.querySelectorAll('[data-opp-del]').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const id = btn.dataset.oppDel;
      if (!confirm('این فرصت حذف شود؟')) return;
      const list = getOpps().filter(function(o) { return o.id !== id; });
      saveOpps(list);
      auditLog('حذف فرصت', { id: id });
      closeModal();
      setTimeout(showCRMDashboard, 300);
    });
  });
}

function showAddOpportunityForm() {
  const custOpts = state.customers.length > 0
    ? state.customers.map(function(c) {
        return '<option value="' + c.id + '">' + esc(c.name) + '</option>';
      }).join('')
    : '<option value="">— مشتری ثبت نشده —</option>';

  const stageOpts = CRM_STAGES.slice(0, 4).map(function(s) {
    return '<option value="' + s.value + '">' + s.label + '</option>';
  }).join('');

  const html =
    '<div class="form-group"><label>عنوان *</label>' +
    '<input id="oppTitle" class="form-input" type="text" placeholder="مثلاً خرید ۵ تن نایلون"></div>' +
    '<div class="form-group"><label>مشتری</label>' +
    '<select id="oppCustomer" class="form-input">' + custOpts + '</select></div>' +
    '<div class="form-row">' +
    '<div class="form-group"><label>مبلغ (تومان)</label>' +
    '<input id="oppAmount" class="form-input" type="text" inputmode="decimal" value="0"></div>' +
    '<div class="form-group"><label>احتمال (٪)</label>' +
    '<input id="oppProb" class="form-input" type="text" inputmode="numeric" value="30"></div>' +
    '</div>' +
    '<div class="form-group"><label>مرحله</label>' +
    '<select id="oppStage" class="form-input">' + stageOpts + '</select></div>' +
    '<div class="form-group"><label>یادداشت</label>' +
    '<textarea id="oppNote" class="form-input" rows="3"></textarea></div>' +
    '<button id="saveOppBtn" class="btn-save"><i class="ph ph-floppy-disk"></i> ذخیره</button>';

  openModal('فرصت فروش جدید', html);

  document.getElementById('saveOppBtn').addEventListener('click', function() {
    const title = document.getElementById('oppTitle').value.trim();
    if (!title) { toast('عنوان را وارد کن'); return; }

    const list = getOpps();
    const newOpp = {
      id: newId(),
      title: title,
      customer_id: document.getElementById('oppCustomer').value || null,
      amount: parseNum(document.getElementById('oppAmount').value),
      probability: parseNum(document.getElementById('oppProb').value),
      stage: document.getElementById('oppStage').value,
      note: document.getElementById('oppNote').value.trim(),
      created_at: new Date().toISOString()
    };
    list.push(newOpp);
    saveOpps(list);
    auditLog('ایجاد فرصت', { title: title, amount: newOpp.amount });
    toast('<i class="ph ph-check-circle"></i> ثبت شد', 'success');
    closeModal();
    setTimeout(showCRMDashboard, 300);
  });
}

// ─────────── ۵.۳ پشتیبان تلگرام ───────────
const TG_KEY = 'anbar_tg_backup_v1';

function showBackupSettings() {
  const enabled = localStorage.getItem(TG_KEY) === 'true';

  const html =
    '<div class="settings-section">' +
    '<div class="settings-title"><i class="ph ph-telegram-logo"></i> پشتیبان خودکار تلگرام</div>' +
    '<div style="font-size:13px;color:var(--muted-dark);line-height:1.8;margin-bottom:14px">' +
    'هر روز ساعت <b>۲ بامداد</b> به وقت ایران، یک نسخه پشتیبان از تمام داده‌ها به تلگرام شما ارسال می‌شود.' +
    '</div>' +
    '<div style="padding:12px;background:rgba(79,70,229,.06);border-radius:12px;margin-bottom:14px;font-size:12px;color:var(--muted-dark);line-height:1.8">' +
    '<b>📌 راه‌اندازی:</b><br>' +
    '1. ربات تلگرام ساخته شود (از @BotFather)<br>' +
    '2. توکن ربات و Chat ID روی سرور ذخیره شود<br>' +
    '3. سپس این دکمه فعال شود' +
    '</div>' +
    (enabled
      ? '<div style="padding:12px;background:rgba(5,150,105,.08);border-radius:12px;margin-bottom:12px">' +
        '<div style="display:flex;align-items:center;gap:8px;color:var(--success);font-weight:700">' +
        '<i class="ph ph-check-circle" style="font-size:20px"></i><span>فعال است</span>' +
        '</div></div>' +
        '<button id="testBkBtn" class="btn-wh-manager" style="margin-bottom:8px"><i class="ph ph-paper-plane"></i> ارسال پشتیبان آزمایشی</button>' +
        '<button id="disableBkBtn" class="btn-secondary"><i class="ph ph-x"></i> غیرفعال کردن</button>'
      : '<button id="enableBkBtn" class="btn-save"><i class="ph ph-telegram-logo"></i> فعال‌سازی پشتیبان</button>'
    ) +
    '</div>';

  openModal('پشتیبان تلگرام', html);

  const eb = document.getElementById('enableBkBtn');
  if (eb) eb.addEventListener('click', function() {
    localStorage.setItem(TG_KEY, 'true');
    auditLog('فعال‌سازی پشتیبان تلگرام', {});
    toast('<i class="ph ph-check-circle"></i> فعال شد — هر روز ساعت ۲ بامداد', 'success');
    closeModal();
    setTimeout(showBackupSettings, 300);
  });

  const db = document.getElementById('disableBkBtn');
  if (db) db.addEventListener('click', function() {
    localStorage.removeItem(TG_KEY);
    toast('غیرفعال شد');
    closeModal();
  });

  const tb = document.getElementById('testBkBtn');
  if (tb) tb.addEventListener('click', async function() {
    tb.disabled = true;
    const orig = tb.innerHTML;
    tb.innerHTML = '<i class="ph ph-hourglass"></i> در حال ارسال...';

    try {
      const token = getToken();
      const res = await fetch('/api/backup/telegram', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        }
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        toast('<i class="ph ph-check-circle"></i> پشتیبان ارسال شد', 'success');
      } else {
        toast('<i class="ph ph-warning"></i> خطا: ' + (data.error || 'ارسال نشد'), 'error');
      }
    } catch(e) {
      console.error('backup error:', e);
      toast('<i class="ph ph-warning"></i> خطا در اتصال به سرور', 'error');
    } finally {
      tb.disabled = false;
      tb.innerHTML = orig;
    }
  });
}

// ─────────── ثبت لاگ برای عملیات اصلی ───────────
(function() {
  if (typeof window.__auditPushOpHooked === 'undefined') {
    window.__auditPushOpHooked = true;
    const _origPushOp = pushOp;
    window.pushOp = async function(op) {
      try {
        auditLog('عملیات: ' + op.type, {
          id: op.payload && op.payload.id ? String(op.payload.id).slice(0, 8) : null
        });
      } catch(e) {}
      return _origPushOp(op);
    };
  }
})();

// ─────────── اتصال تایل‌ها ───────────
document.addEventListener('click', function(e) {
  if (e.target.closest('[data-ws="audit"]')) showAuditLog();
  else if (e.target.closest('[data-ws="crm"]')) showCRMDashboard();
  else if (e.target.closest('[data-ws="backup"]')) showBackupSettings();
});

// ─────────── راه‌اندازی ───────────
setTimeout(function() {
  if (!localStorage.getItem(AUDIT_KEY)) localStorage.setItem(AUDIT_KEY, '[]');
  if (!localStorage.getItem(OPP_KEY)) localStorage.setItem(OPP_KEY, '[]');
  auditLog('باز شدن برنامه', {});
}, 2500);

`;

  const bootMarker = '\nboot();';
  if (!app.includes(bootMarker)) {
    console.error('❌ boot() پیدا نشد');
    process.exit(1);
  }
  app = app.replace(bootMarker, phase5Code + '\nboot();');
  fs.writeFileSync(appPath, app, 'utf8');
  console.log('✅ app2.js: کدهای فاز ۵ اضافه شد');
}

// ═══════════════════════════════════════════
// ۳. _worker.js — endpoint + scheduled handler
// ═══════════════════════════════════════════
backup('_worker.js');
const workerPath = path.join(__dirname, '..', '_worker.js');
let worker = fs.readFileSync(workerPath, 'utf8');

// ─── تابع پشتیبان تلگرام ───
if (!worker.includes('async function sendTelegramBackup')) {
  const backupFunc = `

// ═══════════════════════════════════════════════════════════
// پشتیبان تلگرام
// ═══════════════════════════════════════════════════════════
async function sendTelegramBackup(env, toAll) {
  const BOT_TOKEN = env.TELEGRAM_BOT_TOKEN;
  const CHAT_ID = env.TELEGRAM_CHAT_ID;
  const CHAT_ID_2 = env.TELEGRAM_CHAT_ID_2;

  if (!BOT_TOKEN || !CHAT_ID) {
    return { ok: false, error: 'TELEGRAM_BOT_TOKEN یا TELEGRAM_CHAT_ID تنظیم نشده' };
  }

  const tables = ['products', 'warehouses', 'product_stocks', 'customers',
                  'suppliers', 'supplier_products', 'invoices', 'invoice_items',
                  'payments', 'reminders', 'quotations', 'quotation_items',
                  'notes', 'transactions', 'transfers',
                  'customer_opening_balances'];

  const backupData = {
    exportedAt: new Date().toISOString(),
    appVersion: '1.0.0'
  };

  for (const t of tables) {
    try {
      let sql = 'SELECT * FROM ' + t;
      if (ALLOWED_TABLES[t] && ALLOWED_TABLES[t].includes('deleted_at')) {
        sql += ' WHERE deleted_at IS NULL';
      }
      const { results } = await env.DB.prepare(sql).all();
      backupData[t] = results || [];
    } catch(e) {
      backupData[t] = [];
    }
  }

  const jsonStr = JSON.stringify(backupData, null, 2);
  const dateStr = new Date().toISOString().slice(0, 10);
  const fileName = 'diar-backup-' + dateStr + '.json';

  const chats = toAll && CHAT_ID_2 ? [CHAT_ID, CHAT_ID_2] : [CHAT_ID];
  const results = [];

  for (const chatId of chats) {
    try {
      const formData = new FormData();
      formData.append('chat_id', chatId);
      formData.append('document', new Blob([jsonStr], { type: 'application/json' }), fileName);
      formData.append('caption', '📦 پشتیبان روزانه انبار دیار گستر\\n📅 تاریخ: ' + dateStr);

      const res = await fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendDocument', {
        method: 'POST',
        body: formData
      });

      if (res.ok) {
        results.push({ chatId, ok: true });
      } else {
        const errText = await res.text();
        results.push({ chatId, ok: false, error: errText });
      }
    } catch(e) {
      results.push({ chatId, ok: false, error: e.message });
    }
  }

  const allOk = results.every(function(r) { return r.ok; });
  return { ok: allOk, results };
}

`;
  // درج قبل از تعریف json()
  const jsonMarker = 'function json(data, status';
  if (worker.includes(jsonMarker)) {
    worker = worker.replace(jsonMarker, backupFunc + '\n' + jsonMarker);
    console.log('✅ _worker.js: تابع sendTelegramBackup اضافه شد');
  }
}

// ─── endpoint /api/backup/telegram ───
if (!worker.includes('/api/backup/telegram')) {
  const endpointMarker = "  if (path === '/api/sync' && method === 'GET') return handleSync(request, env);";
  if (worker.includes(endpointMarker)) {
    worker = worker.replace(endpointMarker,
      endpointMarker + "\n  if (path === '/api/backup/telegram' && method === 'POST') {\n" +
      "    const result = await sendTelegramBackup(env, true);\n" +
      "    return json(result, result.ok ? 200 : 500);\n" +
      "  }");
    console.log('✅ _worker.js: endpoint /api/backup/telegram اضافه شد');
  }
}

// ─── scheduled handler ───
if (!worker.includes('async scheduled(')) {
  const exportRegex = /export default \{[\s\S]*?async fetch\(request, env, ctx\) \{/;
  if (exportRegex.test(worker)) {
    worker = worker.replace(exportRegex, function(match) {
      return match + '\n    // Cron Trigger handler\n    // (بدون تغییر)';
    });
    // بهتر: اضافه کردن scheduled به آبجکت export default
    const fetchEndRegex = /(return json\(\{ error: e\.message \|\| 'خطای سرور' \}, 500\);\n    \}\n  \})/;
    if (fetchEndRegex.test(worker)) {
      worker = worker.replace(fetchEndRegex, '$1,\n  async scheduled(event, env, ctx) {\n    ctx.waitUntil(sendTelegramBackup(env, true).then(function(r) {\n      console.log(\'[backup] result:\', JSON.stringify(r));\n    }));\n  }');
      console.log('✅ _worker.js: scheduled handler اضافه شد');
    } else {
      // fallback: پیدا کردن آخرین } قبل از };
      const lastBrace = worker.lastIndexOf('  }\n};');
      if (lastBrace !== -1) {
        worker = worker.slice(0, lastBrace + 4) + ',\n  async scheduled(event, env, ctx) {\n    ctx.waitUntil(sendTelegramBackup(env, true).then(function(r) {\n      console.log(\'[backup] result:\', JSON.stringify(r));\n    }));\n  }\n};' + worker.slice(lastBrace + 4 + 3);
        console.log('✅ _worker.js: scheduled handler (fallback) اضافه شد');
      }
    }
  }
}

fs.writeFileSync(workerPath, worker, 'utf8');

// ═══════════════════════════════════════════
// ۴. wrangler.json — Cron Trigger
// ═══════════════════════════════════════════
backup('wrangler.json');
const wranglerPath = path.join(__dirname, '..', 'wrangler.json');
let wrangler;
try {
  wrangler = JSON.parse(fs.readFileSync(wranglerPath, 'utf8'));
} catch(e) {
  console.error('❌ خطا در خواندن wrangler.json:', e.message);
  process.exit(1);
}

if (!wrangler.triggers) {
  wrangler.triggers = { crons: ['30 22 * * *'] };
  fs.writeFileSync(wranglerPath, JSON.stringify(wrangler, null, 2), 'utf8');
  console.log('✅ wrangler.json: Cron Trigger اضافه شد (۲ بامداد ایران)');
} else {
  console.log('⏭️ wrangler.json: cron از قبل هست');
}

// ═══════════════════════════════════════════
// ۵. service-worker.js
// ═══════════════════════════════════════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ service-worker.js: نسخه به‌روز شد');

console.log('\n✅ تمام!');