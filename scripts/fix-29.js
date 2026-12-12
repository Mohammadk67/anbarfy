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
// app2.js
// ═══════════════════════════════════════════
backup('public/app2.js');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');
let app = fs.readFileSync(appPath, 'utf8');

if (app.includes('__biometricFix29')) {
  console.log('⏭️ قبلاً اضافه شده');
  process.exit(0);
}

// ═══════════════════════════════════════════
// ۱. حذف نکردن پروفایل هنگام خروج (اگه بیومتریک فعاله)
// ═══════════════════════════════════════════
const oldLogout = `async function doLogout() {
  const name = state.profile?.full_name || 'کاربر';
  if (!confirm(\`از حساب «\${name}» خارج می‌شوی؟\`)) return;
  try { await sb.auth.signOut(); } catch (e) {}
  if (state.user?.id) localStorage.removeItem('anbar_profile_' + state.user.id);`;

const newLogout = `async function doLogout() {
  const name = state.profile?.full_name || 'کاربر';
  if (!confirm(\`از حساب «\${name}» خارج می‌شوی؟\`)) return;
  try { await sb.auth.signOut(); } catch (e) {}
  // اگه بیومتریک فعاله، پروفایل رو نگه دار برای ورود بیومتریک
  const bioEnabled = !!localStorage.getItem('anbar_bio_cred_id');
  if (state.user?.id && !bioEnabled) {
    localStorage.removeItem('anbar_profile_' + state.user.id);
  }`;

if (app.includes(oldLogout)) {
  app = app.replace(oldLogout, newLogout);
  console.log('✅ doLogout ویرایش شد (پروفایل با بیومتریک حفظ میشه)');
} else {
  console.log('⚠️ doLogout پیدا نشد — با regex تلاش می‌کنم');
  const logoutRegex = /if \(state\.user\?\.id\) localStorage\.removeItem\('anbar_profile_' \+ state\.user\.id\);/;
  if (logoutRegex.test(app)) {
    app = app.replace(logoutRegex,
      `const bioEnabled = !!localStorage.getItem('anbar_bio_cred_id');
  if (state.user?.id && !bioEnabled) {
    localStorage.removeItem('anbar_profile_' + state.user.id);
  }`);
    console.log('✅ doLogout با regex ویرایش شد');
  }
}

// ═══════════════════════════════════════════
// ۲. کد کامل بیومتریک — جایگزین قبلی‌ها
// ═══════════════════════════════════════════
const code = `

// ═══════════════════════════════════════════════════════════
// ورود بیومتریک — نسخه ۳ (fix-29)
// ═══════════════════════════════════════════════════════════
window.__biometricFix29 = true;

// ─── تشخیص پشتیبانی ───
async function bioIsAvailable() {
  if (!window.PublicKeyCredential) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch(e) { return false; }
}

// ─── ثبت‌نام بیومتریک ───
async function bioRegister() {
  if (!await bioIsAvailable()) {
    toast('دستگاه شما از اثر انگشت پشتیبانی نمی‌کند', 'error');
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
          name: (state.user && state.user.email) || 'user@diar',
          displayName: (state.profile && state.profile.full_name) || 'کاربر'
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },
          { alg: -257, type: 'public-key' }
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'preferred',
          requireResidentKey: false
        },
        timeout: 60000,
        attestation: 'none'
      }
    });

    if (!cred) throw new Error('ثبت‌نام انجام نشد');

    const idBytes = new Uint8Array(cred.rawId);
    let bin = '';
    for (let i = 0; i < idBytes.length; i++) bin += String.fromCharCode(idBytes[i]);
    const credId = btoa(bin);

    localStorage.setItem('anbar_bio_cred_id', credId);
    localStorage.setItem('anbar_bio_user', (state.user && state.user.id) || '');
    if (state.profile) {
      localStorage.setItem('anbar_bio_profile', JSON.stringify(state.profile));
      localStorage.setItem('anbar_bio_email', (state.user && state.user.email) || '');
    }
    localStorage.removeItem('anbar_bio_skipped');

    toast('<i class="ph ph-check-circle"></i> اثر انگشت ثبت شد', 'success');
    return true;
  } catch(e) {
    console.error('[bio] register error:', e);
    if (e.name === 'NotAllowedError') {
      toast('اجازه ندادی یا لغو کردی', 'error');
    } else if (e.name === 'InvalidStateError') {
      toast('این دستگاه قبلاً برای حساب دیگه‌ای ثبت شده', 'error');
    } else {
      toast('خطا: ' + (e.message || e.name), 'error');
    }
    return false;
  }
}

// ─── احراز هویت بیومتریک ───
async function bioAuthenticate() {
  const credB64 = localStorage.getItem('anbar_bio_cred_id');
  if (!credB64) {
    return { ok: false, reason: 'no_cred_id' };
  }
  try {
    const bin = atob(credB64);
    const credId = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) credId[i] = bin.charCodeAt(i);

    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);

    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: challenge,
        rpId: location.hostname,
        allowCredentials: [{ id: credId, type: 'public-key', transports: ['internal'] }],
        userVerification: 'preferred',
        timeout: 60000
      }
    });

    if (!assertion) return { ok: false, reason: 'no_assertion' };
    return { ok: true };
  } catch(e) {
    console.error('[bio] auth error:', e);
    if (e.name === 'NotAllowedError') return { ok: false, reason: 'cancelled' };
    if (e.name === 'InvalidStateError') return { ok: false, reason: 'stale_cred' };
    return { ok: false, reason: e.name || 'unknown', error: e.message };
  }
}

// ─── نمایش/مخفی دکمه بیومتریک در صفحه لاگین ───
function bioSetupLoginButton() {
  const container = document.getElementById('biometricLoginContainer');
  const btn = document.getElementById('biometricLoginBtn');
  if (!container || !btn) return;

  const hasCred = !!localStorage.getItem('anbar_bio_cred_id');
  const hasProfile = !!localStorage.getItem('anbar_bio_profile');

  console.log('[bio] setup: hasCred=' + hasCred + ' hasProfile=' + hasProfile);

  if (hasCred) {
    container.style.display = 'block';
  } else {
    container.style.display = 'none';
    return;
  }

  if (btn.dataset.bound === '1') return;
  btn.dataset.bound = '1';

  btn.addEventListener('click', async () => {
    btn.disabled = true;
    const original = btn.innerHTML;
    btn.innerHTML = '<i class="ph ph-hourglass"></i> در حال بررسی...';

    const result = await bioAuthenticate();

    if (!result.ok) {
      // اگه credential قدیمی/نامعتبره، پاکش کن
      if (result.reason === 'stale_cred' || result.reason === 'no_assertion') {
        localStorage.removeItem('anbar_bio_cred_id');
        localStorage.removeItem('anbar_bio_user');
        localStorage.removeItem('anbar_bio_profile');
        container.style.display = 'none';
        toast('اثر انگشت منقضی شده — دوباره با رمز وارد شو و از تنظیمات فعالش کن', 'error');
      } else if (result.reason === 'cancelled') {
        toast('لغو شد', 'error');
      } else {
        toast('احراز هویت ناموفق — با رمز وارد شو', 'error');
      }
      btn.disabled = false;
      btn.innerHTML = original;
      return;
    }

    // موفق — بازیابی پروفایل
    const userId = localStorage.getItem('anbar_bio_user');
    const profileRaw = localStorage.getItem('anbar_bio_profile');

    if (!userId) {
      toast('اطلاعات کاربری نیست — با رمز وارد شو', 'error');
      btn.disabled = false;
      btn.innerHTML = original;
      return;
    }

    let prof = null;
    if (profileRaw) {
      try { prof = JSON.parse(profileRaw); } catch(e) {}
    }

    // اگه پروفایل آفلاین نبود، از سرور بگیر
    if (!prof && state.online) {
      prof = await loadProfile(userId).catch(() => null);
    }

    if (!prof) {
      // آفلاین و بدون کش — فقط با id وارد شو
      prof = { id: userId, full_name: 'کاربر', role: 'user' };
    }

    state.user = { id: userId, email: localStorage.getItem('anbar_bio_email') || '' };
    state.profile = prof;
    try {
      localStorage.setItem('anbar_last_user_id', userId);
      localStorage.setItem('anbar_profile_' + userId, JSON.stringify(prof));
    } catch(e) {}

    toast('<i class="ph ph-hand-waving"></i> خوش آمدی ' + (prof.full_name || ''), 'success');
    showApp();
    flushPending().then(() => loadAll()).catch(() => loadAll());
  });
}

// ─── hook روی showLogin ───
const _b29ShowLogin = showLogin;
showLogin = function() {
  _b29ShowLogin();
  setTimeout(bioSetupLoginButton, 250);
};

// ─── hook روی showApp — پیشنهاد خودکار ───
const _b29ShowApp = showApp;
showApp = function() {
  _b29ShowApp();
  setTimeout(bioMaybeOffer, 2000);
};

let __bioOfferShown = false;

async function bioMaybeOffer() {
  if (__bioOfferShown) return;
  __bioOfferShown = true;

  if (localStorage.getItem('anbar_bio_cred_id')) return;
  if (localStorage.getItem('anbar_bio_skipped') === '1') return;

  const avail = await bioIsAvailable();
  if (!avail) return;

  const html =
    '<div style="text-align:center;padding:8px 0">' +
    '<div style="font-size:52px;color:var(--primary);margin-bottom:14px"><i class="ph ph-fingerprint"></i></div>' +
    '<div style="font-size:16px;font-weight:800;margin-bottom:8px">ورود سریع با اثر انگشت</div>' +
    '<div style="font-size:13px;color:var(--muted);line-height:1.8;margin-bottom:20px">' +
    'دفعه بعد بدون وارد کردن رمز، با اثر انگشت یا چهره وارد شوید.' +
    '</div>' +
    '<button id="bioEnableNow" class="btn-save" style="margin-bottom:8px"><i class="ph ph-fingerprint"></i> فعال‌سازی الان</button>' +
    '<button id="bioSkipNow" class="btn-secondary">بعداً</button>' +
    '</div>';

  openModal('ورود بیومتریک', html);

  document.getElementById('bioEnableNow').addEventListener('click', async () => {
    closeModal();
    const ok = await bioRegister();
    if (ok) {
      // بعد از فعال‌سازی، اگه فعلاً لاگین هست، پروفایل رو ذخیره کن
      if (state.user && state.profile) {
        localStorage.setItem('anbar_bio_user', state.user.id);
        localStorage.setItem('anbar_bio_profile', JSON.stringify(state.profile));
        localStorage.setItem('anbar_bio_email', state.user.email || '');
      }
    }
  });

  document.getElementById('bioSkipNow').addEventListener('click', () => {
    localStorage.setItem('anbar_bio_skipped', '1');
    closeModal();
  });
}

// ─── تنظیمات بیومتریک (از فضای کاری) ───
function bioShowSettings() {
  const has = !!localStorage.getItem('anbar_bio_cred_id');
  const html =
    '<div class="settings-section">' +
    '<div class="settings-title"><i class="ph ph-fingerprint"></i> ورود بیومتریک</div>' +
    '<div style="font-size:13px;color:var(--muted-dark);line-height:1.8;margin-bottom:12px">' +
    'با فعال‌سازی، دفعه بعد بدون رمز با اثر انگشت یا چهره وارد می‌شوی.' +
    '</div>' +
    (has
      ? '<div style="padding:12px;background:rgba(5,150,105,.08);border-radius:12px;margin-bottom:12px">' +
        '<div style="display:flex;align-items:center;gap:8px;color:var(--success);font-weight:700">' +
        '<i class="ph ph-check-circle" style="font-size:20px"></i><span>فعال است</span>' +
        '</div></div>' +
        '<button id="bioDisableBtn" class="btn-secondary"><i class="ph ph-x"></i> غیرفعال کردن</button>'
      : '<button id="bioEnableBtn" class="btn-save"><i class="ph ph-fingerprint"></i> فعال‌سازی</button>'
    ) +
    '</div>';
  openModal('ورود بیومتریک', html);

  const eb = document.getElementById('bioEnableBtn');
  if (eb) eb.addEventListener('click', async () => {
    const ok = await bioRegister();
    if (ok) { closeModal(); setTimeout(bioShowSettings, 300); }
  });

  const db = document.getElementById('bioDisableBtn');
  if (db) db.addEventListener('click', () => {
    localStorage.removeItem('anbar_bio_cred_id');
    localStorage.removeItem('anbar_bio_user');
    localStorage.removeItem('anbar_bio_profile');
    localStorage.removeItem('anbar_bio_email');
    toast('غیرفعال شد');
    closeModal();
  });
}

// ─── اتصال تایل ───
document.addEventListener('click', function(e) {
  if (e.target.closest('[data-ws="webauthn"]')) bioShowSettings();
});

// ─── راه‌اندازی اولیه ───
setTimeout(() => {
  if (document.getElementById('loginScreen') && !document.getElementById('loginScreen').hidden) {
    bioSetupLoginButton();
  }
}, 600);

`;

const bootMarker = '\nboot();';
if (!app.includes(bootMarker)) {
  console.error('❌ boot() پیدا نشد');
  process.exit(1);
}
app = app.replace(bootMarker, code + '\nboot();');

// حذف توابع قدیمی برای جلوگیری از تداخل
app = app.replace(/async function registerBiometric\(\)/g, 'async function _oldRegisterBiometric_v1()');
app = app.replace(/async function authenticateBiometric\(\)/g, 'async function _oldAuthenticateBiometric_v1()');
app = app.replace(/function showWebAuthnSettings\(\)/g, 'function _oldShowWebAuthnSettings_v1()');
app = app.replace(/async function isWebAuthnAvailable\(\)/g, 'async function _oldIsWebAuthnAvailable_v1()');

fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ app2.js: نسخه ۳ بیومتریک اضافه شد');

// ═══════════════════════════════════════════
// service-worker.js
// ═══════════════════════════════════════════
backup('public/service-worker.js');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ service-worker.js: نسخه به‌روز شد');

console.log('\n✅ تمام!');