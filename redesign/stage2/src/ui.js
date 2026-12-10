export const ASSET_VERSION = '20261210-stage2-admin1';

export const provinces = ['آذربایجان شرقی','آذربایجان غربی','اردبیل','اصفهان','البرز','ایلام','بوشهر','تهران','چهارمحال و بختیاری','خراسان جنوبی','خراسان رضوی','خراسان شمالی','خوزستان','زنجان','سمنان','سیستان و بلوچستان','فارس','قزوین','قم','کردستان','کرمان','کرمانشاه','کهگیلویه و بویراحمد','گلستان','گیلان','لرستان','مازندران','مرکزی','هرمزگان','همدان','یزد'];

// Lucide icon paths (ISC license), inlined so icons render without a CDN.
export const lucideIcons = {
  "warehouse": "<path d=\"M18 21V10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v11\" /><path d=\"M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 1.132-1.803l7.95-3.974a2 2 0 0 1 1.837 0l7.948 3.974A2 2 0 0 1 22 8z\" /><path d=\"M6 13h12\" /><path d=\"M6 17h12\" />",
  "userPlus": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /><circle cx=\"9\" cy=\"7\" r=\"4\" /><line x1=\"19\" x2=\"19\" y1=\"8\" y2=\"14\" /><line x1=\"22\" x2=\"16\" y1=\"11\" y2=\"11\" />",
  "logIn": "<path d=\"m10 17 5-5-5-5\" /><path d=\"M15 12H3\" /><path d=\"M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4\" />",
  "shieldCheck": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" /><path d=\"m9 12 2 2 4-4\" />",
  "car": "<path d=\"M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2\" /><circle cx=\"7\" cy=\"17\" r=\"2\" /><path d=\"M9 17h6\" /><circle cx=\"17\" cy=\"17\" r=\"2\" />",
  "paintRoller": "<rect width=\"16\" height=\"6\" x=\"2\" y=\"2\" rx=\"2\" /><path d=\"M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2\" /><rect width=\"4\" height=\"6\" x=\"8\" y=\"16\" rx=\"1\" />",
  "sofa": "<path d=\"M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3\" /><path d=\"M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z\" /><path d=\"M4 18v2\" /><path d=\"M20 18v2\" /><path d=\"M12 4v9\" />",
  "shoppingBasket": "<path d=\"m15 11-1 9\" /><path d=\"m19 11-4-7\" /><path d=\"M2 11h20\" /><path d=\"m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4\" /><path d=\"M4.5 15.5h15\" /><path d=\"m5 11 4-7\" /><path d=\"m9 11 1 9\" />",
  "shirt": "<path d=\"M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z\" />",
  "refrigerator": "<path d=\"M5 6a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6Z\" /><path d=\"M5 10h14\" /><path d=\"M15 7v6\" />",
  "smartphone": "<rect width=\"14\" height=\"20\" x=\"5\" y=\"2\" rx=\"2\" ry=\"2\" /><path d=\"M12 18h.01\" />",
  "wrench": "<path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z\" />",
  "sparkles": "<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" /><path d=\"M20 2v4\" /><path d=\"M22 4h-4\" /><circle cx=\"4\" cy=\"20\" r=\"2\" />",
  "brickWall": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /><path d=\"M12 9v6\" /><path d=\"M16 15v6\" /><path d=\"M16 3v6\" /><path d=\"M3 15h18\" /><path d=\"M3 9h18\" /><path d=\"M8 15v6\" /><path d=\"M8 3v6\" />",
  "store": "<path d=\"M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5\" /><path d=\"M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244\" /><path d=\"M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05\" />",
  "circleHelp": "<circle cx=\"12\" cy=\"12\" r=\"10\" /><path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3\" /><path d=\"M12 17h.01\" />",
  "layoutDashboard": "<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\" /><rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\" /><rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\" /><rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\" />",
  "settings": "<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" /><circle cx=\"12\" cy=\"12\" r=\"3\" />",
  "userRound": "<circle cx=\"12\" cy=\"8\" r=\"5\" /><path d=\"M20 21a8 8 0 0 0-16 0\" />",
  "package": "<path d=\"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z\" /><path d=\"M12 22V12\" /><polyline points=\"3.29 7 12 12 20.71 7\" /><path d=\"m7.5 4.27 9 5.15\" />",
  "truck": "<path d=\"M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2\" /><path d=\"M15 18H9\" /><path d=\"M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14\" /><circle cx=\"17\" cy=\"18\" r=\"2\" /><circle cx=\"7\" cy=\"18\" r=\"2\" />",
  "receiptText": "<path d=\"M13 16H8\" /><path d=\"M14 8H8\" /><path d=\"M16 12H8\" /><path d=\"M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z\" />",
  "chartColumn": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /><path d=\"M18 17V9\" /><path d=\"M13 17V5\" /><path d=\"M8 17v-3\" />",
  "check": "<path d=\"M20 6 9 17l-5-5\" />",
  "arrowRight": "<path d=\"M5 12h14\" /><path d=\"m12 5 7 7-7 7\" />",
  "arrowLeft": "<path d=\"m12 19-7-7 7-7\" /><path d=\"M19 12H5\" />",
  "search": "<path d=\"m21 21-4.34-4.34\" /><circle cx=\"11\" cy=\"11\" r=\"8\" />",
  "calendarClock": "<path d=\"M16 14v2.2l1.6 1\" /><path d=\"M16 2v4\" /><path d=\"M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5\" /><path d=\"M3 10h5\" /><path d=\"M8 2v4\" /><circle cx=\"16\" cy=\"16\" r=\"6\" />",
  "logOut": "<path d=\"m16 17 5-5-5-5\" /><path d=\"M21 12H9\" /><path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\" />",
  "pencil": "<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" /><path d=\"m15 5 4 4\" />",
  "house": "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />",
  "clipboardList": "<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\" /><path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\" /><path d=\"M12 11h4\" /><path d=\"M12 16h4\" /><path d=\"M8 11h.01\" /><path d=\"M8 16h.01\" />",
  "users": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /><path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /><circle cx=\"9\" cy=\"7\" r=\"4\" />"
};
function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${lucideIcons[name] || ''}</svg>`;
}
const provinceOptions = provinces.map(p => `<option value="${p}">${p}</option>`).join('');

function shell(title, page, body) {
  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${title} | انبار دیارگستر</title>
<link rel="preload" href="/assets/vazirmatn-arabic.woff2?v=${ASSET_VERSION}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/app.css?v=${ASSET_VERSION}">
</head>
<body data-page="${page}">
<header class="topbar"><a class="brand" href="/">${icon('warehouse')}<span>انبار دیارگستر</span></a><span class="badge">محیط آزمایشی مرحله ۲</span></header>
<main class="wrap">${body}</main>
<script src="/assets/app.js?v=${ASSET_VERSION}" defer></script>
</body>
</html>`;
}

export function pageHtml(path) {
  if (path === '/') return shell('شروع', 'home', `
    <section class="hero card">
      <p class="eyebrow">بازطراحی عمومی انبار</p>
      <div class="hero-icon">${icon('warehouse')}</div><h1>حساب کسب‌وکار خود را بسازید</h1>
      <p>ثبت‌نام پس از بررسی مدیر سامانه فعال می‌شود و پانزده روز دسترسی کامل رایگان دارد</p>
      <div class="actions"><a class="button" href="/register">${icon('userPlus')}<span>ثبت‌نام کسب‌وکار</span></a><a class="button secondary" href="/login">${icon('logIn')}<span>ورود</span></a></div>
      <p class="muted">این نشانی فقط برای بررسی مرحله‌ای است و نسخه نهایی نیست</p>
    </section>`);
  if (path === '/register') return shell('ثبت‌نام', 'register', `
    <section class="card narrow"><div class="hero-icon">${icon('userPlus')}</div><h1>ثبت‌نام کسب‌وکار</h1><p class="muted">همه موارد لازم است و حساب پس از تأیید مدیر فعال می‌شود</p>
    <form id="register-form" class="form">
      <label>نام و نام خانوادگی<input name="fullName" required maxlength="120" autocomplete="name"></label>
      <label>شماره تماس<input name="phone" required inputmode="tel" autocomplete="tel" placeholder="۰۹۱۲۳۴۵۶۷۸۹"></label>
      <label>نام کسب‌وکار<input name="businessName" required maxlength="160" autocomplete="organization"></label>
      <label>استان<select name="province" required><option value="">انتخاب کنید</option>${provinceOptions}</select></label>
      <label>شهر<input name="city" required maxlength="80"></label>
      <label>نشانی کامل<textarea name="address" required maxlength="500" rows="3"></textarea></label>
      <label>کد پستی<input name="postalCode" required inputmode="numeric" maxlength="10"></label>
      <label>رمز عبور<input name="password" type="password" required minlength="10" maxlength="128" autocomplete="new-password"></label>
      <p class="muted">رمز دست‌کم ده نویسه باشد</p>
      <button class="button" type="submit">ثبت درخواست</button><p id="message" class="message" role="status"></p>
    </form></section>`);
  if (path === '/login') return shell('ورود', 'login', `
    <section class="card narrow"><div class="hero-icon">${icon('logIn')}</div><h1>ورود به انبار</h1>
    <form id="login-form" class="form">
      <label>شماره تماس<input name="phone" required inputmode="tel" autocomplete="tel"></label>
      <label>رمز عبور<input name="password" type="password" required autocomplete="current-password"></label>
      <button class="button" type="submit">ورود</button><p id="message" class="message" role="status"></p>
    </form><p><a href="/register">حساب ندارید؟ ثبت‌نام کنید</a></p></section>`);
  if (path === '/app') return shell('انبار من', 'app', `
    <div id="app-root"><section class="card"><p class="message">در حال دریافت اطلاعات…</p></section></div>`);
  if (path === '/admin') return shell('مدیر کل', 'admin', `
    <section id="admin-auth" class="card narrow"><div class="hero-icon">${icon('shieldCheck')}</div><h1>پنل مدیر کل</h1><div id="admin-auth-body"><p>در حال بررسی…</p></div></section>
    <section id="admin-panel" class="hidden">
      <div class="card"><div class="row between"><div><h1>مدیر کل</h1><p id="admin-name" class="muted"></p></div><button id="admin-logout" class="button secondary small">${icon('logOut')}<span>خروج</span></button></div>
      <div id="admin-onboarding-summary" class="admin-summary" aria-live="polite"><p class="muted">در حال دریافت وضعیت راه‌اندازی کسب‌وکارها…</p></div>
      <div class="tabs"><button data-tab="registrations" class="tab active">ثبت‌نام‌ها</button><button data-tab="tenants" class="tab">کسب‌وکارها</button><button data-tab="audit" class="tab">ممیزی</button></div>
      <form id="admin-search" class="search"><input name="q" placeholder="جست‌وجوی نام، کسب‌وکار، شهر یا شماره"><button class="button small">${icon('search')}<span>جست‌وجو</span></button></form>
      <p id="admin-message" class="message" role="status"></p><div id="admin-results"></div></div>
    </section>`);
  return null;
}

export const appCss = `
@font-face{font-family:'Vazirmatn';font-style:normal;font-display:swap;font-weight:100 900;src:url(/assets/vazirmatn-arabic.woff2?v=${ASSET_VERSION}) format('woff2-variations'),url(/assets/vazirmatn-arabic.woff2?v=${ASSET_VERSION}) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC}
@font-face{font-family:'Vazirmatn';font-style:normal;font-display:swap;font-weight:100 900;src:url(/assets/vazirmatn-latin.woff2?v=${ASSET_VERSION}) format('woff2-variations'),url(/assets/vazirmatn-latin.woff2?v=${ASSET_VERSION}) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
*{box-sizing:border-box}html,body{max-width:100%;overflow-x:hidden}
body{margin:0;font-family:'Vazirmatn',Tahoma,Arial,sans-serif;background:#f4f6f8;color:#17202a;line-height:1.8}
button,input,select,textarea{font-family:'Vazirmatn',Tahoma,Arial,sans-serif}
a{color:#075e54}.topbar{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 18px;background:#fff;border-bottom:1px solid #dfe5ea}
.brand{display:inline-flex;align-items:center;gap:8px;font-weight:800;color:#17202a;text-decoration:none}.icon{width:20px;height:20px;flex:0 0 auto}.hero-icon{display:flex;justify-content:center;color:#087f6f;margin-bottom:8px}.hero-icon .icon{width:42px;height:42px}.badge{background:#fff3cd;color:#664d03;border-radius:999px;padding:2px 10px;font-size:.85rem;text-align:center}
.wrap{width:min(1100px,100% - 28px);margin:28px auto}.card{background:#fff;border:1px solid #dfe5ea;border-radius:18px;padding:24px;box-shadow:0 8px 28px rgba(20,35,50,.06)}
.narrow{max-width:620px;margin:auto}h1,h2{text-align:center}.card>.muted,.narrow>p{text-align:center}.hero{text-align:center;padding:48px 24px}.hero h1{font-size:clamp(1.8rem,6vw,3rem);line-height:1.4}.eyebrow{color:#087f6f;font-weight:700}.muted{color:#64707c}.actions{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:24px 0}
.button{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:12px;background:#087f6f;color:#fff;padding:11px 20px;font:inherit;font-weight:700;cursor:pointer;text-decoration:none}.button.secondary{background:#e8eef2;color:#17202a}.button.danger{background:#b42318}.button.small{padding:7px 13px}.button:disabled{opacity:.55}
.form{display:grid;gap:14px}.form label{display:grid;gap:5px;font-weight:650}.form input,.form select,.form textarea,.search input{width:100%;border:1px solid #bfcbd5;border-radius:11px;padding:11px 12px;font:inherit;background:#fff}.form input:focus,.form select:focus,.form textarea:focus,.search input:focus{outline:3px solid #bfe8df;border-color:#087f6f}
.message{min-height:28px;text-align:center}.message.error{color:#b42318}.message.ok{color:#087f6f}.row{display:flex;align-items:center;gap:12px}.between{justify-content:space-between}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px}.stat{background:#f7f9fa;border-radius:14px;padding:16px;text-align:center}.stat b{display:block;font-size:1.15rem}.hidden{display:none!important}
.admin-summary{margin:18px 0}.admin-summary h2{margin:0 0 10px}.tabs{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:18px 0}.tab{border:1px solid #bfcbd5;background:#fff;border-radius:999px;padding:7px 15px;font:inherit;cursor:pointer}.tab.active{background:#087f6f;color:#fff;border-color:#087f6f}.search{display:flex;gap:10px;margin-bottom:14px}.search input{flex:1;min-width:0}
.item{border:1px solid #dfe5ea;border-radius:14px;padding:16px;margin:12px 0}.item h3{margin:0 0 6px;text-align:center}.meta{display:flex;gap:8px 18px;flex-wrap:wrap;justify-content:center;color:#4d5a66;text-align:center}.item-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:12px}.pill{display:inline-block;border-radius:999px;background:#e8eef2;padding:1px 9px;font-size:.88rem}.pill.ok{background:#d9f2e7}.pill.warn{background:#fff3cd}.pill.bad{background:#fde3df}
pre{white-space:pre-wrap;word-break:break-word;background:#f7f9fa;border-radius:10px;padding:10px;direction:ltr;text-align:left;font-size:.78rem}
.app-nav{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:0 0 18px}.app-nav .tab{display:inline-flex;align-items:center;gap:7px}
.trade-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin:18px 0}
.trade{border:2px solid #dfe5ea;background:#fff;border-radius:16px;padding:18px 12px;cursor:pointer;text-align:center;font:inherit;color:#17202a}
.trade .icon{width:34px;height:34px;color:#087f6f}.trade b{display:block;margin:8px 0 2px}.trade span{color:#64707c;font-size:.92rem;display:block}
.trade.selected{border-color:#087f6f;background:#eaf7f3;box-shadow:0 0 0 3px #bfe8df}
.steps{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin:10px 0}.steps .pill.active{background:#087f6f;color:#fff}
.question{border:1px solid #dfe5ea;border-radius:14px;padding:16px;margin:12px 0;text-align:center}.question p{font-weight:700;margin:0 0 12px}
.yesno{display:flex;gap:10px;justify-content:center}.yesno button{min-width:110px}
.preview-list{list-style:none;padding:0;margin:16px auto;max-width:560px;display:grid;gap:9px}
.preview-list li{display:flex;align-items:center;gap:9px;background:#f7f9fa;border-radius:12px;padding:10px 14px}.preview-list .icon{color:#087f6f}
.module-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-top:16px}
.module{background:#f7f9fa;border:1px dashed #bfcbd5;border-radius:16px;padding:20px 14px;text-align:center;color:#4d5a66}.module .icon{width:32px;height:32px;color:#64707c}.module b{display:block;color:#17202a;margin:8px 0 4px}
@media(max-width:640px){.wrap{width:calc(100% - 18px);margin:14px auto}.card{padding:18px 14px}.topbar{padding:10px 12px}.search{flex-direction:column}.actions .button{width:100%;text-align:center}.trade-grid{grid-template-columns:1fr 1fr}.yesno button{min-width:96px}}
@media(max-width:380px){.trade-grid{grid-template-columns:1fr}}
`;

export const appJs = `
const $=s=>document.querySelector(s); const $$=s=>[...document.querySelectorAll(s)];
let csrf='';
const ICONS=${JSON.stringify(lucideIcons)};
const icon=n=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[n]||'')+'</svg>';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const faDigits=v=>String(v??'').replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const faDate=v=>v?new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(v)):'—';
async function api(path,options={}){const headers={'content-type':'application/json',...(options.headers||{})};if(csrf&&options.method&&options.method!=='GET')headers['x-csrf-token']=csrf;const r=await fetch(path,{...options,headers,credentials:'same-origin'});let data={};try{data=await r.json()}catch{}if(data.csrfToken)csrf=data.csrfToken;if(!r.ok)throw new Error(data.error?.message||'خطایی رخ داد');return data}
function msg(text,ok=false){const el=$('#message')||$('#admin-message');if(el){el.textContent=text;el.className='message '+(ok?'ok':'error')}}
function formData(form){return Object.fromEntries(new FormData(form).entries())}
const page=document.body.dataset.page;
if(page==='register'){$('#register-form').addEventListener('submit',async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{const d=await api('/api/register',{method:'POST',body:JSON.stringify(formData(e.target))});msg(d.message,true);e.target.reset()}catch(err){msg(err.message)}finally{b.disabled=false}})}
if(page==='login'){$('#login-form').addEventListener('submit',async e=>{e.preventDefault();try{await api('/api/login',{method:'POST',body:JSON.stringify(formData(e.target))});location.href='/app'}catch(err){msg(err.message)}})}
if(page==='app'){
 const root=$('#app-root');
 let account=null,onboarding=null,catalog=null;
 const state={step:1,tradeId:'',tradeLabel:'',answers:{},preview:null,editing:false};
 function nav(active){
  return '<nav class="app-nav"><button class="tab '+(active==='home'?'active':'')+'" data-nav="home">'+icon('layoutDashboard')+'خانه</button><button class="tab '+(active==='setup'?'active':'')+'" data-nav="setup">'+icon('settings')+'راه‌اندازی کسب‌وکار</button><button class="tab" id="logout">'+icon('logOut')+'خروج</button></nav>';
 }
 function bindNav(){
  $$('[data-nav]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.nav==='setup')startSetup(true);else renderDashboard()}));
  const lo=$('#logout');if(lo)lo.addEventListener('click',async()=>{try{await api('/api/logout',{method:'POST',body:'{}'})}finally{location.href='/login'}});
 }
 function renderDashboard(){
  const a=account,o=onboarding;
  const upcoming=[['package','کالا و موجودی'],['truck','خرید و تأمین‌کننده'],['receiptText','فروش و مشتری'],['chartColumn','گزارش و تحلیل']];
  root.innerHTML='<section class="card">'+nav('home')+'<div class="hero-icon">'+icon('warehouse')+'</div><h1>'+esc(a.businessName)+'</h1><p class="muted" style="text-align:center">داشبورد کسب‌وکار شما</p>'
   +'<div class="grid"><div class="stat"><span>مالک</span><b>'+esc(a.ownerName)+'</b></div><div class="stat"><span>نوع کسب‌وکار</span><b>'+esc(o?o.tradeLabel:'تنظیم نشده')+'</b></div><div class="stat"><span>وضعیت دسترسی</span><b>'+esc(a.accessLabel)+'</b></div><div class="stat"><span>پایان دسترسی</span><b>'+esc(faDate(a.accessUntil))+'</b></div></div>'
   +(o?'<h2>بخش‌هایی که برای شما آماده می‌شود</h2><ul class="preview-list">'+o.preview.map(x=>'<li>'+icon('check')+'<span>'+esc(x)+'</span></li>').join('')+'</ul><div class="actions"><button class="button secondary" id="edit-setup">'+icon('pencil')+'تغییر راه‌اندازی</button></div>':'')
   +'<h2>بخش‌های بعدی</h2><p class="muted" style="text-align:center">این بخش‌ها هنوز فعال نیستند و در مرحله‌های بعد، یکی‌یکی اضافه می‌شوند</p><div class="module-grid">'
   +upcoming.map(m=>'<div class="module">'+icon(m[0])+'<b>'+m[1]+'</b><span class="pill warn">به‌زودی، هنوز فعال نیست</span></div>').join('')
   +'</div></section>';
  bindNav();
  const e=$('#edit-setup');if(e)e.addEventListener('click',()=>startSetup(true));
 }
 async function startSetup(editing){
  state.editing=!!editing;state.step=1;state.preview=null;
  if(onboarding){state.tradeId=onboarding.tradeId;state.tradeLabel=onboarding.tradeId==='other'?onboarding.tradeLabel:'';state.answers={...onboarding.answers}}
  if(!catalog)catalog=(await api('/api/onboarding/catalog')).catalog;
  renderSetup();
 }
 function stepsHtml(){
  const labels=['نوع کسب‌وکار','چند پرسش ساده','بررسی و تأیید'];
  return '<div class="steps">'+labels.map((x,i)=>'<span class="pill '+(state.step===i+1?'active':'')+'">'+faDigits(i+1)+'. '+x+'</span>').join('')+'</div>';
 }
 function trade(){return catalog.trades.find(t=>t.id===state.tradeId)}
 function renderSetup(){
  let body='';
  if(state.step===1){
   body='<h1>کسب‌وکار شما چیست؟</h1><p class="muted" style="text-align:center">نزدیک‌ترین گزینه را انتخاب کنید تا بخش‌های مناسب برای شما آماده شود</p>'
    +'<div class="search"><input id="trade-search" placeholder="جست‌وجوی نوع کسب‌وکار" aria-label="جست‌وجوی نوع کسب‌وکار"></div><div class="trade-grid" id="trade-grid"></div>'
    +'<div id="other-label" class="'+(state.tradeId==='other'?'':'hidden')+'"><label>نام نوع کسب‌وکار شما<input id="trade-label" maxlength="80" value="'+esc(state.tradeLabel)+'" placeholder="مثلاً فروشگاه لوازم ورزشی"></label></div>'
    +'<p id="message" class="message" role="status"></p><div class="actions"><button class="button" id="next" '+(state.tradeId?'':'disabled')+'>ادامه'+icon('arrowLeft')+'</button></div>';
  }else if(state.step===2){
   const t=trade();
   body='<h1>چند پرسش ساده</h1><p class="muted" style="text-align:center">برای '+esc(t.label)+' فقط به این پرسش‌ها پاسخ دهید</p>'
    +t.questions.map(q=>'<div class="question"><p>'+esc(q.text)+'</p><div class="yesno"><button class="button '+(state.answers[q.id]===true?'':'secondary')+'" data-q="'+q.id+'" data-v="1">بله</button><button class="button '+(state.answers[q.id]===false?'':'secondary')+'" data-q="'+q.id+'" data-v="0">خیر</button></div></div>').join('')
    +'<p id="message" class="message" role="status"></p><div class="actions"><button class="button secondary" id="back">'+icon('arrowRight')+'بازگشت</button><button class="button" id="next">دیدن نتیجه'+icon('arrowLeft')+'</button></div>';
  }else{
   body='<h1>برای شما چه بخش‌هایی آماده می‌شود؟</h1><p class="muted" style="text-align:center">'+esc(state.preview.tradeLabel)+'</p>'
    +'<ul class="preview-list">'+state.preview.preview.map(x=>'<li>'+icon('check')+'<span>'+esc(x)+'</span></li>').join('')+'</ul>'
    +'<p class="muted" style="text-align:center">بعداً هم می‌توانید این انتخاب را تغییر دهید و داده‌ای پاک نمی‌شود</p>'
    +'<p id="message" class="message" role="status"></p><div class="actions"><button class="button secondary" id="back">'+icon('arrowRight')+'بازگشت و تغییر پاسخ‌ها</button><button class="button" id="save">'+icon('check')+(state.editing?'ثبت تغییر':'تأیید و شروع')+'</button></div>';
  }
  root.innerHTML='<section class="card">'+nav('setup')+stepsHtml()+body+'</section>';
  bindNav();
  if(state.step===1){
   const grid=$('#trade-grid');
   const draw=q=>{
    const list=catalog.trades.filter(t=>!q||(t.label+' '+t.example).includes(q));
    grid.innerHTML=list.length?list.map(t=>'<button type="button" class="trade '+(state.tradeId===t.id?'selected':'')+'" data-trade="'+t.id+'">'+icon(t.icon)+'<b>'+esc(t.label)+'</b><span>'+esc(t.example)+'</span></button>').join(''):'<p class="message">گزینه‌ای پیدا نشد، «کسب‌وکار من در فهرست نیست» را انتخاب کنید</p>';
    $$('[data-trade]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.trade;if(state.tradeId!==id){state.tradeId=id;state.answers={}}renderSetup()}));
   };
   draw('');
   $('#trade-search').addEventListener('input',e=>draw(e.target.value.trim()));
   $('#next').addEventListener('click',()=>{
    if(state.tradeId==='other'){state.tradeLabel=$('#trade-label').value.trim();if(state.tradeLabel.length<2){msg('نام نوع کسب‌وکار را بنویسید');return}}
    state.step=2;renderSetup();
   });
  }
  if(state.step===2){
   $$('[data-q]').forEach(b=>b.addEventListener('click',()=>{state.answers[b.dataset.q]=b.dataset.v==='1';renderSetup()}));
   $('#back').addEventListener('click',()=>{state.step=1;renderSetup()});
   $('#next').addEventListener('click',async()=>{
    const t=trade();
    if(t.questions.some(q=>typeof state.answers[q.id]!=='boolean')){msg('به همه پرسش‌ها پاسخ دهید');return}
    try{state.preview=(await api('/api/onboarding/preview',{method:'POST',body:JSON.stringify({tradeId:state.tradeId,tradeLabel:state.tradeId==='other'?state.tradeLabel:undefined,answers:state.answers})})).onboarding;state.step=3;renderSetup()}catch(e){msg(e.message)}
   });
  }
  if(state.step===3){
   $('#back').addEventListener('click',()=>{state.step=2;renderSetup()});
   $('#save').addEventListener('click',async e=>{
    e.target.disabled=true;
    try{const d=await api('/api/onboarding',{method:'PUT',body:JSON.stringify({tradeId:state.tradeId,tradeLabel:state.tradeId==='other'?state.tradeLabel:undefined,answers:state.answers})});onboarding=d.onboarding;renderDashboard()}catch(err){msg(err.message);e.target.disabled=false}
   });
  }
 }
 (async()=>{
  try{
   const d=await api('/api/me');account=d.account;onboarding=d.onboarding;
   if(!onboarding||new URLSearchParams(location.search).get('setup')==='edit')await startSetup(!!onboarding);
   else renderDashboard();
  }catch(err){root.innerHTML='<section class="card narrow"><p class="message error">'+esc(err.message)+'</p><p style="text-align:center"><a href="/login">رفتن به ورود</a></p></section>'}
 })();
}
if(page==='admin'){
 let tab='registrations';
 async function loadAuth(){
  try{const me=await api('/api/admin/me');csrf=me.csrfToken;$('#admin-auth').classList.add('hidden');$('#admin-panel').classList.remove('hidden');$('#admin-name').textContent=me.admin.displayName+' ('+me.admin.username+')';await loadSummary();await load();return}catch{}
  const s=await api('/api/admin/setup-status');
  $('#admin-auth-body').innerHTML=s.setupRequired?
   '<p class="muted">نخستین مدیر کل را خودتان بسازید کد راه‌اندازی یک‌بارمصرف لازم است</p><form id="setup-form" class="form"><label>نام مدیر<input name="displayName" required></label><label>نام کاربری<input name="username" required autocomplete="username"></label><label>کد راه‌اندازی<input name="setupCode" required autocomplete="one-time-code"></label><label>رمز عبور<input name="password" type="password" required minlength="12" autocomplete="new-password"></label><button class="button">ساخت مدیر کل</button><p id="message" class="message"></p></form>':
   '<form id="admin-login-form" class="form"><label>نام کاربری<input name="username" required autocomplete="username"></label><label>رمز عبور<input name="password" type="password" required autocomplete="current-password"></label><button class="button">ورود مدیر کل</button><p id="message" class="message"></p></form>';
  const form=$('#setup-form')||$('#admin-login-form');
  form.addEventListener('submit',async e=>{e.preventDefault();try{await api(s.setupRequired?'/api/admin/setup':'/api/admin/login',{method:'POST',body:JSON.stringify(formData(e.target))});await loadAuth()}catch(err){msg(err.message)}});
 }
 async function loadSummary(){
  const box=$('#admin-onboarding-summary');
  try{
   const d=await api('/api/admin/tenants');
   const complete=d.items.filter(x=>x.onboardingStatus==='complete').length;
   const incomplete=d.items.length-complete;
   box.innerHTML='<h2>وضعیت راه‌اندازی مرحله ۲</h2><div class="grid"><div class="stat"><span>کسب‌وکارها</span><b>'+faDigits(d.items.length)+'</b></div><div class="stat"><span>راه‌اندازی کامل</span><b>'+faDigits(complete)+'</b></div><div class="stat"><span>راه‌اندازی ناتمام</span><b>'+faDigits(incomplete)+'</b></div></div>';
  }catch{box.innerHTML='<p class="muted">وضعیت راه‌اندازی کسب‌وکارها دریافت نشد</p>'}
 }
 function statusPill(s){const map={pending:'در انتظار',approved:'تأییدشده',rejected:'ردشده',trial:'دوره آزمایشی',active:'فعال',expired:'پایان‌یافته',suspended:'تعلیق‌شده',success:'موفق',failure:'ناموفق',denied:'رد دسترسی',complete:'راه‌اندازی کامل',incomplete:'راه‌اندازی ناتمام'};const cls=['approved','active','success','complete'].includes(s)?'ok':['rejected','expired','suspended','failure','denied'].includes(s)?'bad':'warn';return '<span class="pill '+cls+'">'+esc(map[s]||s)+'</span>'}
 async function load(){
  const q=new FormData($('#admin-search')).get('q')||'';
  const d=await api('/api/admin/'+tab+'?q='+encodeURIComponent(q));
  const box=$('#admin-results');
  if(tab==='registrations'){box.innerHTML=d.items.length?d.items.map(x=>'<article class="item"><h3>'+esc(x.businessName)+' '+statusPill(x.status)+'</h3><div class="meta"><span>'+esc(x.fullName)+'</span><span dir="ltr">'+esc(faDigits(x.phone))+'</span><span>'+esc(x.province)+'، '+esc(x.city)+'</span><span>کد پستی '+esc(faDigits(x.postalCode))+'</span><span>'+esc(faDate(x.createdAt))+'</span></div><p>'+esc(x.address)+'</p>'+(x.status==='pending'?'<div class="item-actions"><button class="button small" data-action="approve" data-id="'+x.id+'">تأیید و شروع '+faDigits(15)+' روز</button><button class="button danger small" data-action="reject" data-id="'+x.id+'">رد</button></div>':'')+'</article>').join(''):'<p>موردی نیست</p>'}
  if(tab==='tenants'){box.innerHTML=d.items.length?d.items.map(x=>'<article class="item"><h3>'+esc(x.businessName)+' '+statusPill(x.accessState)+' '+statusPill(x.onboardingStatus)+'</h3><div class="meta"><span>'+esc(x.ownerName)+'</span><span dir="ltr">'+esc(faDigits(x.phone))+'</span><span>'+esc(x.province)+'، '+esc(x.city)+'</span><span>نوع کسب‌وکار: '+esc(x.tradeLabel||'تنظیم نشده')+'</span>'+(x.onboardingCompletedAt?'<span>راه‌اندازی: '+esc(faDate(x.onboardingCompletedAt))+'</span>':'')+'<span>پایان دسترسی '+esc(faDate(x.accessUntil))+'</span></div><div class="item-actions"><button class="button small" data-action="extend" data-id="'+x.id+'">تمدید یا آزادسازی پس از پرداخت</button>'+(x.status==='suspended'?'<button class="button secondary small" data-action="activate" data-id="'+x.id+'">فعال‌سازی</button>':'<button class="button danger small" data-action="suspend" data-id="'+x.id+'">تعلیق</button>')+'</div></article>').join(''):'<p>موردی نیست</p>'}
  if(tab==='audit'){box.innerHTML='<p>اعتبار زنجیره ممیزی: <b>'+(d.chainValid?'سالم':'نیازمند بررسی')+'</b></p>'+(d.items.length?d.items.map(x=>'<article class="item"><h3>#'+faDigits(x.seq)+' '+esc(x.action)+' '+statusPill(x.result)+'</h3><div class="meta"><span>'+esc(x.actorType)+'</span><span>'+esc(x.entityType)+'</span><span>'+esc(faDate(x.createdAt))+'</span></div><pre>'+esc(JSON.stringify({before:x.before,after:x.after,hash:x.eventHash},null,2))+'</pre></article>').join(''):'<p>موردی نیست</p>')}
 }
 $$('.tab[data-tab]').forEach(b=>b.addEventListener('click',async()=>{tab=b.dataset.tab;$$('.tab[data-tab]').forEach(x=>x.classList.toggle('active',x===b));try{await load()}catch(e){msg(e.message)}}));
 $('#admin-search').addEventListener('submit',async e=>{e.preventDefault();try{await load()}catch(err){msg(err.message)}});
 $('#admin-results').addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;const action=b.dataset.action,id=b.dataset.id;let body={};
  if(action==='reject')body.reason=prompt('دلیل رد را بنویسید')||'';
  if(action==='suspend')body.reason=prompt('دلیل تعلیق را بنویسید')||'';
  if(action==='extend'){const days=prompt('چند روز تمدید شود؟','۳۰');if(days===null)return;body.days=Number(String(days).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)))}
  if(!confirm('این اقدام انجام شود؟'))return;
  const path=['approve','reject'].includes(action)?'/api/admin/registrations/'+id+'/'+action:'/api/admin/tenants/'+id+'/'+action;
  try{const d=await api(path,{method:'POST',body:JSON.stringify(body)});msg(d.message,true);await loadSummary();await load()}catch(err){msg(err.message)}});
 $('#admin-logout').addEventListener('click',async()=>{try{await api('/api/admin/logout',{method:'POST',body:'{}'})}finally{location.reload()}});
 loadAuth().catch(e=>msg(e.message));
}
`;
