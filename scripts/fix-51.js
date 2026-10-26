const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');
let changes = 0;

// ═══════════════════════════════════════════
// ۱. جایگزینی تابع loadProfile با نسخه‌ای که اول کش رو می‌خونه
// ═══════════════════════════════════════════
const lpStart = app.indexOf('async function loadProfile(userId) {');
if (lpStart === -1) {
  console.error('❌ loadProfile پیدا نشد');
  process.exit(1);
}

// پیدا کردن end تابع (اولین \n} بعد از start)
let depth = 0;
let i = lpStart;
let foundStart = false;
let end = -1;
while (i < app.length) {
  if (app[i] === '{') { depth++; foundStart = true; }
  else if (app[i] === '}') {
    depth--;
    if (foundStart && depth === 0) {
      end = i + 1;
      break;
    }
  }
  i++;
}

if (end === -1) {
  console.error('❌ پایان loadProfile پیدا نشد');
  process.exit(1);
}

const newLoadProfile = `async function loadProfile(userId) {
  // ۱. اول از کش محلی بخون
  const cachedProfile = localStorage.getItem('anbar_profile_' + userId);
  if (cachedProfile) {
    try {
      console.log('[profile] بارگذاری از کش محلی');
      return JSON.parse(cachedProfile);
    } catch (e) {
      console.warn('[profile] خطا در خواندن کش:', e);
    }
  }

  // ۲. اگه آفلاین هستیم، به سرور درخواست نده
  if (!state.online) {
    console.log('[profile] آفلاین هستیم — پروفایل کش نیست');
    return null;
  }

  // ۳. اگه آنلاین هستیم، از سرور بگیر
  try {
    const { data, error } = await sb
      .from('profiles')
      .select('id, full_name, role, is_active, access_expires_at')
      .eq('id', userId)
      .single();

    if (error) {
      const isNetErr = error && error.message &&
        /failed to fetch|networkerror|load failed|timeout|aborted|connection/i.test(error.message);
      if (isNetErr) {
        state.online = false;
        updateNetBadge();
        updateOfflineBanner();
        console.log('[profile] خطای شبکه — برگشت به کش');
      }
      return cachedProfile ? JSON.parse(cachedProfile) : null;
    }

    // ذخیره در کش
    if (data) {
      try { localStorage.setItem('anbar_profile_' + userId, JSON.stringify(data)); } catch(e) {}
    }
    return data;

  } catch (err) {
    console.error('[profile] خطا در دریافت از سرور:', err);
    return cachedProfile ? JSON.parse(cachedProfile) : null;
  }
}`;

app = app.slice(0, lpStart) + newLoadProfile + app.slice(end);
console.log('✅ loadProfile جایگزین شد');
changes++;

// ═══════════════════════════════════════════
// ۲. اصلاح loginForm — اگه _offline بود، state.online = false
// ═══════════════════════════════════════════
const loginMarker = "const { data, error } = await sb.auth.signInWithPassword({ email, password });";
const loginIdx = app.indexOf(loginMarker);

if (loginIdx === -1) {
  console.error('❌ loginMarker پیدا نشد');
  process.exit(1);
}

// پیدا کردن خط بعدی که state.user رو set می‌کنه
const afterLogin = app.indexOf('state.user = data.user;', loginIdx);
if (afterLogin === -1) {
  console.error('❌ state.user پیدا نشد');
  process.exit(1);
}

// اگه قبلاً اضافه نشده، اضافه کن
if (!app.includes("if (data._offline) {") || app.indexOf("if (data._offline) {") > afterLogin + 100) {
  const insertCode = `
    // ✅ اگه ورود آفلاین بود، state.online رو false کن
    if (data._offline) {
      state.online = false;
      updateNetBadge();
      updateOfflineBanner();
      console.log('[login] ورود آفلاین — state.online = false');
    }`;
  
  // درج بعد از state.user = data.user;
  const insertPos = afterLogin + 'state.user = data.user;'.length;
  app = app.slice(0, insertPos) + insertCode + app.slice(insertPos);
  console.log('✅ loginForm اصلاح شد (state.online = false)');
  changes++;
} else {
  console.log('⏭️ loginForm قبلاً اصلاح شده');
}

// ═══════════════════════════════════════════
// ۳. CACHE_VERSION
// ═══════════════════════════════════════════
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
fs.copyFileSync(swPath, path.join(backupDir, `service-worker.js.${ts}.bak`));
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

fs.writeFileSync(appPath, app, 'utf8');
console.log(`\n✅ تمام! (${changes} تغییر)`);