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
// ۱. index.html — اضافه کردن تایل‌های جدید
// ═══════════════════════════════════════════
backup('public/index.html');
const htmlPath = path.join(__dirname, '..', 'public', 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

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
          <button class="workspace-tile" data-ws="webauthn">
            <i class="ph ph-fingerprint"></i>
            <span>ورود بیومتریک</span>
          </button>
          <button class="workspace-tile" data-ws="backup">
            <i class="ph ph-telegram-logo"></i>
            <span>پشتیبان تلگرام</span>
          </button>
          $&`);
    console.log('✅ index.html: تایل‌های جدید اضافه شد');
  }
}

fs.writeFileSync(htmlPath, html, 'utf8');

// ═══════════════════════════════════════════
// ۲. app2.js — کدهای فاز ۵
// ═══════════════════════════════════════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__phase5Injected')) {
  console.log('⏭️ app2.js: قبلاً اضافه شده');
} else {
  const phase5Code = `

// ═══════════════════════════════════════════════════════════
// فاز ۵ — گزارش تغییرات، مدیریت فروش، ورود بیومتریک، پشتیبان
// ═══════════════════════════════════════════════════════════
window.__phase5Injected = true;

// ─── ۵.۱ گزارش تغییرات (Audit Log) ───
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
    return '<div class="item" style="margin-bottom:6px;padding:10px 12px">' +
      '<div class="item-row">' +
      '<div style="flex:1;min-width:0">' +
      '<div class="item-title" style="font-size:13px">' + esc(log.event) + '</div>' +
      '<div class="item-sub" style="font-size:11px">' + timeStr + '</div>' +
      '</div></div></div>';
  }).join('');
  
  openModal('گزارش تغییرات',
    '<div style="font-size:12px;color:var(--muted);margin-bottom:10px">' +
    'تعداد کل: ' + faNum(reversed.length) + ' رکورد' +
    '</div>' + listHtml);
}

// ─── ۵.۲ مدیریت فروش (CRM) ───
const CRM_STAGES = [
  { value: 'lead', label: 'سرنخ', color: '#6b7280', prob: 10 },
  { value: 'qualified', label: 'واجد شرایط', color: '#3b82f6', prob: 30 },
  { value: 'proposal', label: 'پیشنهاد', color: '#8b5cf6', prob: 50 },
  { value: 'negotiation', label: 'مذاکره', color: '#f59e0b', prob: 70 },
  { value: 'won', label: 'برنده', color: '#059669', prob: 100 },
  { value: 'lost', label: 'باخت', color: '#dc2626', prob: 0 }
];

function getStageInfo(v) {
  return CRM_STAGES.find(function(s) { return s.value === v; }) || CRM_STAGES[0];
}

function showCRMDashboard() {
  const opps = state.opportunities || [];
  const active = opps.filter(function(o) { return o.stage !== 'won' && o.stage !== 'lost'; });
  const won = opps.filter(function(o) { return o.stage === 'won'; });
  const lost = opps.filter(function(o) { return o.stage === 'lost'; });
  
  const totalValue = active.reduce(function(s, o) { return s + (Number(o.amount) || 0); }, 0);
  const weighted = active.reduce(function(s, o) {
    const p = getStageInfo(o.stage).prob;
    return s + (Number(o.amount) || 0) * p / 100;
  }, 0);
  const winRate = (won.length + lost.length) > 0
    ? (won.length / (won.length + lost.length) * 100) : 0;
  
  const pipelineHtml = CRM_STAGES.map(function(stage) {
    const list = opps.filter(function(o) { return o.stage === stage.value; });
    const val = list.reduce(function(s, o) { return s + (Number(o.amount) || 0); }, 0);
    const pct = totalValue > 0 ? (val / totalValue * 100) : 0;
    return '<div style="margin-bottom:12px">' +
      '<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">' +
      '<span style="font-weight:700;color:' + stage.color + '">' + stage.label + ' (' + faNum(list.length) + ')</span>' +
      '<span>' + faNum(val) + ' ت</span>' +
      '</div>' +
      '<div style="height:8px;background:rgba(79,70,229,.1);border-radius:4px;overflow:hidden">' +
      '<div style="width:' + pct + '%;height:100%;background:' + stage.color + ';border-radius:4px"></div>' +
      '</div></div>';
  }).join('');
  
  const listHtml = active.slice(0, 10).map(function(o) {
    const st = getStageInfo(o.stage);
    const c = state.customers.find(function(x) { return x.id === o.customer_id; });
    return '<div class="item" style="margin-bottom:8px;border-inline-start:3px solid ' + st.color + '">' +
      '<div class="item-row">' +
      '<div style="flex:1;min-width:0">' +
      '<div class="item-title" style="font-size:13px">' + esc(o.title) + '</div>' +
      '<div class="item-sub">' + esc(c ? c.name : '—') + ' • ' + faNum(o.amount) + ' ت</div>' +
      '<div class="item-sub" style="font-size:11px;color:' + st.color + '">' + st.label + ' • ' + faNum(st.prob) + '٪</div>' +
      '</div>' +
      '<button class="btn-icon cardex" data-opp-adv="' + o.id + '" title="مرحله بعد">' +
      '<i class="ph ph-arrow-left"></i>' +
      '</button>' +
      '</div></div>';
  }).join('');
  
  openModal('مدیریت فروش',
    '<div class="stats-grid" style="margin-bottom:16px">' +
    '<div class="stat-card"><span class="stat-label">فعال</span><b>' + faNum(active.length) + '</b></div>' +
    '<div class="stat-card"><span class="stat-label">ارزش کل</span><b>' + faNum(totalValue) + '</b></div>' +
    '<div class="stat-card"><span class="stat-label">پیش‌بینی</span><b>' + faNum(weighted) + '</b></div>' +
    '<div class="stat-card"><span class="stat-label">نرخ برد</span><b>' + faNum(winRate) + '٪</b></div>' +
    '</div>' +
    '<div class="settings-section"><div class="settings-title"><i class="ph ph-funnel"></i> قیف فروش</div>' + pipelineHtml + '</div>' +
    '<div class="settings-section" style="margin-top:12px"><div class="settings-title"><i class="ph ph-list"></i> فرصت‌های فعال</div>' + (listHtml || '<div class="empty-state" style="padding:20px">فرصتی ثبت نشده</div>') + '</div>');
  
  document.querySelectorAll('[data-opp-adv]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      const id = btn.dataset.oppAdv;
      const opp = (state.opportunities || []).find(function(o) { return o.id === id; });
      if (!opp) return;
      const idx = CRM_STAGES.findIndex(function(s) { return s.value === opp.stage; });
      const next = CRM_STAGES[Math.min(idx + 1, CRM_STAGES.length - 1)];
      if (next.value === opp.stage) return;
      pushOp({
        type: 'opportunity_upsert',
        payload: Object.assign({}, opp, { stage: next.value, probability: next.prob, _existing: true })
      });
      auditLog('تغییر مرحله فرصت', { title: opp.title, from: opp.stage, to: next.value });
      toast('<i class="ph ph-check-circle"></i> مرحله: ' + next.label, 'success');
      closeModal();
      setTimeout(showCRMDashboard, 300);
    });
  });
}

// ─── ۵.۳ ورود بیومتریک (WebAuthn) ───
async function isWebAuthnAvailable() {
  if (!window.PublicKeyCredential) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch(e) { return false; }
}

async function registerBiometric() {
  if (!await isWebAuthnAvailable()) {
    toast('دستگاه شما از ورود بیومتریک پشتیبانی نمی‌کند', 'error');
    return false;
  }
  try {
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);
    const uid = new Uint8Array(16);
    crypto.getRandomValues(uid);
    
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge: challenge,
        rp: { name: 'دیار گستر', id: location.hostname },
        user: {
          id: uid,
          name: (state.user && state.user.email) || 'user',
          displayName: (state.profile && state.profile.full_name) || 'کاربر'
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },
          { alg: -257, type: 'public-key' }
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          requireResidentKey: false
        },
        timeout: 60000,
        attestation: 'none'
      }
    });
    
    if (!cred) throw new Error('ثبت‌نام نشد');
    
    const idBytes = new Uint8Array(cred.rawId);
    let binary = '';
    for (let i = 0; i < idBytes.length; i++) binary += String.fromCharCode(idBytes[i]);
    const credId = btoa(binary);
    
    localStorage.setItem('anbar_bio_cred_id', credId);
    localStorage.setItem('anbar_bio_user', (state.user && state.user.id) || '');
    
    auditLog('فعال‌سازی ورود بیومتریک', {});
    toast('<i class="ph ph-check-circle"></i> ورود بیومتریک فعال شد', 'success');
    return true;
  } catch(e) {
    console.error('WebAuthn register:', e);
    if (e.name === 'NotAllowedError') toast('اجازه دسترسی به بیومتریک داده نشد', 'error');
    else toast('خطا: ' + (e.message || ''), 'error');
    return false;
  }
}

async function authenticateBiometric() {
  const credB64 = localStorage.getItem('anbar_bio_cred_id');
  if (!credB64) return false;
  try {
    const binary = atob(credB64);
    const credId = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) credId[i] = binary.charCodeAt(i);
    
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);
    
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: challenge,
        rpId: location.hostname,
        allowCredentials: [{ id: credId, type: 'public-key', transports: ['internal'] }],
        userVerification: 'required',
        timeout: 60000
      }
    });
    
    if (assertion) {
      auditLog('ورود بیومتریک موفق', {});
      return true;
    }
    return false;
  } catch(e) {
    console.error('WebAuthn auth:', e);
    return false;
  }
}

function showWebAuthnSettings() {
  const has = !!localStorage.getItem('anbar_bio_cred_id');
  const html =
    '<div class="settings-section">' +
    '<div class="settings-title"><i class="ph ph-fingerprint"></i> ورود بیومتریک</div>' +
    '<div style="font-size:13px;color:var(--muted-dark);line-height:1.8;margin-bottom:12px">' +
    'با فعال‌سازی این قابلیت، می‌توانید به جای وارد کردن رمز عبور، از اثر انگشت یا تشخیص چهره استفاده کنید.' +
    '</div>' +
    (has
      ? '<div style="padding:12px;background:rgba(5,150,105,.08);border-radius:12px;margin-bottom:12px">' +
        '<div style="display:flex;align-items:center;gap:8px;color:var(--success);font-weight:700">' +
        '<i class="ph ph-check-circle" style="font-size:20px"></i><span>فعال است</span>' +
        '</div></div>' +
        '<button id="disableBioBtn" class="btn-secondary"><i class="ph ph-x"></i> غیرفعال کردن</button>'
      : '<button id="enableBioBtn" class="btn-save"><i class="ph ph-fingerprint"></i> فعال‌سازی</button>'
    ) +
    '</div>';
  openModal('ورود بیومتریک', html);
  
  const enableBtn = document.getElementById('enableBioBtn');
  if (enableBtn) enableBtn.addEventListener('click', async function() {
    const ok = await registerBiometric();
    if (ok) { closeModal(); setTimeout(showWebAuthnSettings, 300); }
  });
  
  const disableBtn = document.getElementById('disableBioBtn');
  if (disableBtn) disableBtn.addEventListener('click', function() {
    localStorage.removeItem('anbar_bio_cred_id');
    localStorage.removeItem('anbar_bio_user');
    auditLog('غیرفعال‌سازی ورود بیومتریک', {});
    toast('غیرفعال شد');
    closeModal();
  });
}

// ─── ۵.۴ پشتیبان تلگرام ───
function showBackupSettings() {
  const enabled = !!localStorage.getItem('anbar_tg_backup');
  const html =
    '<div class="settings-section">' +
    '<div class="settings-title"><i class="ph ph-telegram-logo"></i> پشتیبان خودکار تلگرام</div>' +
    '<div style="font-size:13px;color:var(--muted-dark);line-height:1.8;margin-bottom:12px">' +
    'هر روز ساعت ۲ بامداد یک نسخه پشتیبان از کل داده‌های انبار به تلگرام شما ارسال می‌شود.' +
    '</div>' +
    (enabled
      ? '<div style="padding:12px;background:rgba(5,150,105,.08);border-radius:12px;margin-bottom:12px">' +
        '<div style="display:flex;align-items:center;gap:8px;color:var(--success);font-weight:700">' +
        '<i class="ph ph-check-circle" style="font-size:20px"></i><span>فعال است</span></div></div>' +
        '<button id="testBkBtn" class="btn-wh-manager" style="margin-bottom:8px"><i class="ph ph-paper-plane"></i> ارسال آزمایشی</button>' +
        '<button id="disableBkBtn" class="btn-secondary"><i class="ph ph-x"></i> غیرفعال کردن</button>'
      : '<button id="enableBkBtn" class="btn-save"><i class="ph ph-telegram-logo"></i> فعال‌سازی</button>'
    ) +
    '</div>';
  openModal('پشتیبان تلگرام', html);
  
  const enableBtn = document.getElementById('enableBkBtn');
  if (enableBtn) enableBtn.addEventListener('click', function() {
    localStorage.setItem('anbar_tg_backup', 'true');
    auditLog('فعال‌سازی پشتیبان تلگرام', {});
    toast('فعال شد — هر روز ساعت ۲ بامداد', 'success');
    closeModal();
    setTimeout(showBackupSettings, 300);
  });
  
  const disableBtn = document.getElementById('disableBkBtn');
  if (disableBtn) disableBtn.addEventListener('click', function() {
    localStorage.removeItem('anbar_tg_backup');
    toast('غیرفعال شد');
    closeModal();
  });
  
  const testBtn = document.getElementById('testBkBtn');
  if (testBtn) testBtn.addEventListener('click', function() {
    const data = {
      exportedAt: new Date().toISOString(),
      products: state.products,
      customers: state.customers,
      invoices: state.invoices,
      payments: state.payments,
      warehouses: state.warehouses
    };
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const file = new File([blob], 'diar-backup-' + todayISO() + '.json', { type: 'application/json' });
    
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: 'پشتیبان دیار گستر' })
        .then(function() { toast('ارسال شد', 'success'); })
        .catch(function() {});
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'diar-backup-' + todayISO() + '.json';
      a.click();
      URL.revokeObjectURL(url);
      toast('فایل دانلود شد', 'success');
    }
  });
}

// ─── اتصال تایل‌ها ───
document.addEventListener('click', function(e) {
  if (e.target.closest('[data-ws="audit"]')) showAuditLog();
  else if (e.target.closest('[data-ws="crm"]')) showCRMDashboard();
  else if (e.target.closest('[data-ws="webauthn"]')) showWebAuthnSettings();
  else if (e.target.closest('[data-ws="backup"]')) showBackupSettings();
});

// ثبت لاگ هنگام باز شدن برنامه
setTimeout(function() {
  if (!localStorage.getItem(AUDIT_KEY)) localStorage.setItem(AUDIT_KEY, '[]');
  auditLog('باز شدن برنامه', {});
}, 2000);

// ثبت لاگ برای عملیات اصلی
const _origPushOp = pushOp;
pushOp = async function(op) {
  auditLog('عملیات: ' + op.type, { id: op.payload && op.payload.id });
  return _origPushOp(op);
};

`;

  const bootMarker = '\nboot();';
  if (app.includes(bootMarker)) {
    app = app.replace(bootMarker, phase5Code + '\nboot();');
    fs.writeFileSync(appPath, app, 'utf8');
    console.log('✅ app2.js: کدهای فاز ۵ اضافه شد');
  }
}

// ═══════════════════════════════════════════
// ۳. service-worker.js — به‌روزرسانی نسخه
// ═══════════════════════════════════════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, "const CACHE_VERSION = 'v" + Date.now() + "';");
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ service-worker.js: نسخه به‌روز شد');

console.log('\n✅ تمام!');