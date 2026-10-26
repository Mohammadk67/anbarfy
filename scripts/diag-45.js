const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, '..', 'public', 'app2.js');
const apiPath = path.join(__dirname, '..', 'public', 'api.js');

const app = fs.readFileSync(appPath, 'utf8');
const api = fs.readFileSync(apiPath, 'utf8');

console.log('═══════════════════════════════════════════════════');
console.log('🔍 تشخیص مشکل ورود آفلاین');
console.log('═══════════════════════════════════════════════════\n');

// ═══════════════════════════════════════════
// ۱. آیا چک state.online در loginForm هست؟
// ═══════════════════════════════════════════
console.log('📌 بررسی ۱: چک state.online در loginForm\n');

const checkPattern = "if (!state.online) throw new Error('برای ورود اولیه به اینترنت نیاز داری.')";
if (app.includes(checkPattern)) {
  console.log('❌ پیدا شد! این خط جلوی ورود آفلاین رو می‌گیره:');
  console.log('   ' + checkPattern);
  console.log('');
  console.log('   💡 این خط یعنی: قبل از اینکه حتی تلاش کنه، اگه آفلاین باشه، ارور میده.');
  console.log('   باید حذف یا اصلاح بشه.');
} else {
  console.log('✅ این چک پیدا نشد (خوبه)');
}

console.log('\n');

// ═══════════════════════════════════════════
// ۲. محتوای loginForm handler
// ═══════════════════════════════════════════
console.log('📌 بررسی ۲: محتوای loginForm handler\n');

const loginFormIdx = app.indexOf("$('#loginForm')?.addEventListener");
if (loginFormIdx === -1) {
  console.log('❌ loginForm handler پیدا نشد');
} else {
  const loginLine = app.slice(0, loginFormIdx).split('\n').length;
  console.log('📍 موقعیت: خط ' + loginLine + '\n');
  
  // نمایش ۳۰ خط بعد
  const snippet = app.slice(loginFormIdx, loginFormIdx + 1500);
  console.log(snippet);
}

console.log('\n');

// ═══════════════════════════════════════════
// ۳. محتوای signInWithPassword در api.js
// ═══════════════════════════════════════════
console.log('═══════════════════════════════════════════════════');
console.log('📌 بررسی ۳: signInWithPassword در api.js\n');

const signInIdx = api.indexOf('async signInWithPassword');
if (signInIdx === -1) {
  console.log('❌ پیدا نشد');
} else {
  const snippet = api.slice(signInIdx, signInIdx + 1800);
  console.log(snippet);
}

console.log('\n');

// ═══════════════════════════════════════════
// ۴. توابع offline در api.js
// ═══════════════════════════════════════════
console.log('═══════════════════════════════════════════════════');
console.log('📌 بررسی ۴: توابع Offline در api.js\n');

['saveOfflineCreds', 'verifyOfflineCreds', 'hasOfflineCreds'].forEach(function(fn) {
  const has = api.includes('function ' + fn) || api.includes('async function ' + fn);
  console.log((has ? '✅' : '❌') + ' ' + fn);
});

console.log('\n');

// ═══════════════════════════════════════════
// ۵. آیا robustFetch در آفلاین خطا می‌ده؟
// ═══════════════════════════════════════════
console.log('📌 بررسی ۵: isNetworkError check در api.js\n');

const isNetIdx = api.indexOf('const isNetworkError');
if (isNetIdx === -1) {
  console.log('❌ isNetworkError پیدا نشد');
} else {
  const snippet = api.slice(isNetIdx, isNetIdx + 500);
  console.log(snippet);
}

console.log('\n═══════════════════════════════════════════════════');
console.log('✅ تشخیص تموم شد');
console.log('═══════════════════════════════════════════════════');