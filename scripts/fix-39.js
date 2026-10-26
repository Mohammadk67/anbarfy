const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__restoreBackupInjected')) {
  console.log('⏭️ قبلاً اضافه شده');
  process.exit(0);
}

const restoreCode = `

// ═══════════════════════════════════════════════════════════
// بازیابی از فایل بکاپ (fix-39)
// ═══════════════════════════════════════════════════════════
window.__restoreBackupInjected = true;

function showRestoreBackupDialog() {
  const html =
    '<div class="settings-section">' +
    '<div class="settings-title"><i class="ph ph-upload-simple"></i> بازیابی از فایل بکاپ</div>' +
    '<div style="font-size:13px;color:var(--muted-dark);line-height:1.8;margin-bottom:14px">' +
    'فایل JSON بکاپ را انتخاب کنید تا داده‌ها به اپ برگردند.' +
    '</div>' +
    '<div style="padding:12px;background:rgba(220,38,38,.08);border-radius:12px;margin-bottom:14px;font-size:12px;color:#991b1b;line-height:1.8">' +
    '<b>⚠️ توجه:</b><br>' +
    '• داده‌های فعلی <b>جایگزین</b> می‌شوند<br>' +
    '• توصیه می‌شود قبل از بازیابی، یک بکاپ جدید بگیرید<br>' +
    '• در صورت خطا، امکان بازگشت وجود ندارد' +
    '</div>' +
    '<label class="btn-wh-manager" style="display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer">' +
    '<i class="ph ph-file-arrow-up"></i> انتخاب فایل بکاپ' +
    '<input id="restoreFileInput" type="file" accept="application/json,.json" style="display:none">' +
    '</label>' +
    '<div id="restoreStatus" style="margin-top:12px;font-size:13px;text-align:center;color:var(--muted)"></div>' +
    '</div>';
  
  openModal('بازیابی از بکاپ', html);
  
  const input = document.getElementById('restoreFileInput');
  const status = document.getElementById('restoreStatus');
  
  input.addEventListener('change', async function(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    status.innerHTML = '<i class="ph ph-hourglass"></i> در حال خواندن فایل...';
    
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      // تشخیص فرمت بکاپ
      let backupData;
      if (data.tables && typeof data.tables === 'object') {
        // فرمت Worker (sendTelegramBackup)
        backupData = data.tables;
      } else if (data.products !== undefined) {
        // فرمت اپ (exportBackup)
        backupData = data;
      } else {
        throw new Error('فرمت فایل نامشخص است');
      }
      
      const products = backupData.products || [];
      const customers = backupData.customers || [];
      const invoices = backupData.invoices || [];
      const warehouses = backupData.warehouses || [];
      
      status.innerHTML = 
        '<div style="padding:12px;background:rgba(79,70,229,.06);border-radius:12px;text-align:right;margin-bottom:12px">' +
        '<div style="font-weight:800;margin-bottom:8px">📦 محتوای فایل:</div>' +
        '<div style="font-size:12px;line-height:2">' +
        '• کالاها: <b>' + products.length + '</b><br>' +
        '• مشتریان: <b>' + customers.length + '</b><br>' +
        '• فاکتورها: <b>' + invoices.length + '</b><br>' +
        '• انبارها: <b>' + warehouses.length + '</b>' +
        '</div></div>' +
        '<button id="confirmRestore" class="btn-save" style="margin-bottom:8px"><i class="ph ph-warning"></i> تأیید و بازیابی</button>' +
        '<button id="cancelRestore" class="btn-secondary">انصراف</button>';
      
      // دکمه تأیید
      document.getElementById('confirmRestore').addEventListener('click', async function() {
        await performRestore(backupData);
      });
      
      document.getElementById('cancelRestore').addEventListener('click', function() {
        status.innerHTML = '';
        input.value = '';
      });
      
    } catch(err) {
      console.error('restore parse error:', err);
      status.innerHTML = '<div style="color:var(--danger);font-weight:700;padding:12px">❌ ' + (err.message || 'خطا در خواندن فایل') + '</div>';
      input.value = '';
    }
  });
}

async function performRestore(backupData) {
  const status = document.getElementById('restoreStatus');
  if (status) status.innerHTML = '<i class="ph ph-hourglass"></i> در حال بازیابی...';
  
  try {
    const token = getToken();
    const res = await fetch('/api/restore', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + (token || '')
      },
      body: JSON.stringify(backupData)
    });
    
    const result = await res.json();
    
    if (res.ok && result.ok) {
      auditLog('بازیابی از بکاپ', { tables: Object.keys(backupData).length });
      toast('<i class="ph ph-check-circle"></i> بازیابی انجام شد — در حال بارگذاری مجدد...', 'success');
      
      // پاک کردن کش و رفرش
      setTimeout(async function() {
        try {
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map(k => caches.delete(k)));
          }
        } catch(e) {}
        location.reload();
      }, 1500);
    } else {
      throw new Error(result.error || 'خطا در بازیابی');
    }
  } catch(err) {
    console.error('restore error:', err);
    if (status) {
      status.innerHTML = '<div style="color:var(--danger);font-weight:700;padding:12px">❌ ' + (err.message || 'خطا') + '</div>';
    }
    toast('<i class="ph ph-warning"></i> خطا: ' + (err.message || ''), 'error');
  }
}

// ─── اضافه کردن دکمه در تنظیمات ───
(function() {
  const origShowBackupSettings = window.showBackupSettings;
  if (origShowBackupSettings) return;
  
  // به‌جای دست زدن به showBackupSettings، توی تایل backup، دکمه بازیابی اضافه می‌کنیم
  document.addEventListener('click', function(e) {
    if (e.target.closest('[data-restore-backup]')) {
      showRestoreBackupDialog();
    }
  });
})();

`;

const bootMarker = '\nboot();';
if (!app.includes(bootMarker)) {
  console.error('❌ boot() پیدا نشد');
  process.exit(1);
}

app = app.replace(bootMarker, restoreCode + '\nboot();');

// حالا دکمه رو به showBackupSettings اضافه کن
const backupSettingsMarker = `    (enabled
      ? '<div style="padding:12px;background:rgba(5,150,105,.08);border-radius:12px;margin-bottom:12px">' +
        '<div style="display:flex;align-items:center;gap:8px;color:var(--success);font-weight:700">' +
        '<i class="ph ph-check-circle" style="font-size:20px"></i><span>فعال است</span>' +
        '</div></div>' +
        '<button id="testBkBtn" class="btn-wh-manager" style="margin-bottom:8px"><i class="ph ph-paper-plane"></i> ارسال پشتیبان آزمایشی</button>' +
        '<button id="disableBkBtn" class="btn-secondary"><i class="ph ph-x"></i> غیرفعال کردن</button>'
      : '<button id="enableBkBtn" class="btn-save"><i class="ph ph-telegram-logo"></i> فعال‌سازی پشتیبان</button>'
    ) +
    '</div>';`;

const newBackupSettingsMarker = `    (enabled
      ? '<div style="padding:12px;background:rgba(5,150,105,.08);border-radius:12px;margin-bottom:12px">' +
        '<div style="display:flex;align-items:center;gap:8px;color:var(--success);font-weight:700">' +
        '<i class="ph ph-check-circle" style="font-size:20px"></i><span>فعال است</span>' +
        '</div></div>' +
        '<button id="testBkBtn" class="btn-wh-manager" style="margin-bottom:8px"><i class="ph ph-paper-plane"></i> ارسال پشتیبان آزمایشی</button>' +
        '<button id="disableBkBtn" class="btn-secondary"><i class="ph ph-x"></i> غیرفعال کردن</button>'
      : '<button id="enableBkBtn" class="btn-save"><i class="ph ph-telegram-logo"></i> فعال‌سازی پشتیبان</button>'
    ) +
    '</div>' +
    '<div class="settings-section" style="margin-top:16px">' +
    '<div class="settings-title"><i class="ph ph-upload-simple"></i> بازیابی از فایل بکاپ</div>' +
    '<div style="font-size:12.5px;color:var(--muted-dark);line-height:1.8;margin-bottom:12px">' +
    'فایل JSON بکاپ را انتخاب کنید تا داده‌ها برگردند.' +
    '</div>' +
    '<button class="btn-wh-manager" data-restore-backup style="background:linear-gradient(135deg,#dc2626,#991b1b)">' +
    '<i class="ph ph-upload-simple"></i> انتخاب فایل بکاپ' +
    '</button>' +
    '</div>';`;

if (app.includes(backupSettingsMarker)) {
  app = app.replace(backupSettingsMarker, newBackupSettingsMarker);
  console.log('✅ دکمه بازیابی به تنظیمات پشتیبان اضافه شد');
} else {
  console.log('⚠️ marker تنظیمات پشتیبان پیدا نشد — دکمه دستی اضافه شد');
}

fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ fix-39 اعمال شد');