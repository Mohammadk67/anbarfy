export const ASSET_VERSION = '20261215-phase2-invoice-df20';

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
  "aiSpark": "<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" />",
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
  "plus": "<path d=\"M5 12h14\" /><path d=\"M12 5v14\" />",
  "pause": "<rect x=\"14\" y=\"4\" width=\"4\" height=\"16\" rx=\"1\" /><rect x=\"6\" y=\"4\" width=\"4\" height=\"16\" rx=\"1\" />",
  "play": "<polygon points=\"6 3 20 12 6 21 6 3\" />",
  "archive": "<rect width=\"20\" height=\"5\" x=\"2\" y=\"3\" rx=\"1\" /><path d=\"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8\" /><path d=\"M10 12h4\" />",
  "camera": "<path d=\"M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z\" /><circle cx=\"12\" cy=\"13\" r=\"3\" />",
  "barcode": "<path d=\"M3 5v14\" /><path d=\"M7 5v14\" /><path d=\"M11 5v14\" /><path d=\"M15 5v14\" /><path d=\"M19 5v14\" />",
  "triangleAlert": "<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\" /><path d=\"M12 9v4\" /><path d=\"M12 17h.01\" />",
  "history": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" /><path d=\"M3 3v5h5\" /><path d=\"M12 7v5l4 2\" />",
  "arrowLeftRight": "<path d=\"M8 3 4 7l4 4\" /><path d=\"M4 7h16\" /><path d=\"m16 21 4-4-4-4\" /><path d=\"M20 17H4\" />",
  "layers": "<path d=\"m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z\" /><path d=\"m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65\" /><path d=\"m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65\" />",
  "users": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /><path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /><circle cx=\"9\" cy=\"7\" r=\"4\" />",
  "ellipsis": "<circle cx=\"12\" cy=\"12\" r=\"1\" /><circle cx=\"19\" cy=\"12\" r=\"1\" /><circle cx=\"5\" cy=\"12\" r=\"1\" />"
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
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=overlays-content">
<meta name="robots" content="noindex,nofollow">
<title>${title} | انبار دیارگستر</title>
<link rel="preload" href="/assets/vazirmatn-arabic.woff2?v=${ASSET_VERSION}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/app.css?v=${ASSET_VERSION}">
</head>
<body data-page="${page}">
<header class="topbar"><a class="brand" href="/">${icon('warehouse')}<span>انبار دیارگستر</span></a></header>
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
      <div class="card admin-card"><div class="row between"><div><h1>مدیر کل</h1><p id="admin-name" class="muted"></p></div><button id="admin-logout" class="button secondary small">${icon('logOut')}<span>خروج</span></button></div>
      <nav class="tabs admin-tabs" aria-label="بخش‌های مدیر کل"><button type="button" data-tab="overview" class="tab active"><span class="nav-disc">${icon('layoutDashboard')}</span><span class="nav-label">نمای کلی</span></button><button type="button" data-tab="registrations" class="tab"><span class="nav-disc">${icon('userPlus')}</span><span class="nav-label">ثبت‌نام‌ها</span></button><button type="button" data-tab="tenants" class="tab"><span class="nav-disc">${icon('store')}</span><span class="nav-label">کسب‌وکارها</span></button><button type="button" data-tab="ai" class="tab"><span class="nav-disc">${icon('aiSpark')}</span><span class="nav-label">هوش مصنوعی</span></button><button type="button" data-tab="audit" class="tab"><span class="nav-disc">${icon('shieldCheck')}</span><span class="nav-label">ممیزی</span></button></nav>
      <section id="admin-overview" class="admin-summary" aria-live="polite"><p class="muted">در حال دریافت نمای کلی عملیات…</p></section>
      <section id="admin-list-section" class="hidden">
      <h2 id="admin-section-title"></h2>
      <form id="admin-search" class="search"><input name="q" placeholder="جست‌وجوی نام، کسب‌وکار، شهر، شماره یا اقدام"><button class="button small">${icon('search')}<span>جست‌وجو</span></button></form>
      <div id="admin-filters" class="admin-filters"></div>
      <div class="actions admin-exports"><a class="button secondary small hidden" data-export-tab="tenants" href="/api/admin/export/tenants.csv">خروجی کسب‌وکارها</a><a class="button secondary small hidden" data-export-tab="registrations" href="/api/admin/export/registrations.csv">خروجی ثبت‌نام‌ها</a><a class="button secondary small hidden" data-export-tab="audit" href="/api/admin/export/audit.csv">خروجی ممیزی</a></div>
      <div id="admin-results"></div></section>
      <p id="admin-message" class="message" role="status"></p></div>
    </section>`);
  return null;
}

export const appCss = `
@font-face{font-family:'Vazirmatn';font-style:normal;font-display:swap;font-weight:100 900;src:url(/assets/vazirmatn-arabic.woff2?v=${ASSET_VERSION}) format('woff2-variations'),url(/assets/vazirmatn-arabic.woff2?v=${ASSET_VERSION}) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC}
@font-face{font-family:'Vazirmatn';font-style:normal;font-display:swap;font-weight:100 900;src:url(/assets/vazirmatn-latin.woff2?v=${ASSET_VERSION}) format('woff2-variations'),url(/assets/vazirmatn-latin.woff2?v=${ASSET_VERSION}) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
*{box-sizing:border-box}html,body{max-width:100%;overflow-x:clip}
body{margin:0;font-family:'Vazirmatn',Tahoma,Arial,sans-serif;background:#f4f6f8;color:#17202a;line-height:1.8}
button,input,select,textarea{font-family:'Vazirmatn',Tahoma,Arial,sans-serif}
a{color:#075e54}.topbar{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 18px;background:#fff;border-bottom:1px solid #dfe5ea}
.brand{display:inline-flex;align-items:center;gap:8px;font-weight:800;color:#17202a;text-decoration:none}.icon{width:20px;height:20px;flex:0 0 auto}.hero-icon{display:flex;justify-content:center;color:#087f6f;margin-bottom:8px}.hero-icon .icon{width:42px;height:42px}.badge{background:#fff3cd;color:#664d03;border-radius:999px;padding:2px 10px;font-size:.85rem;text-align:center}
.wrap{width:min(1100px,100% - 28px);margin:28px auto}.card{background:#fff;border:1px solid #dfe5ea;border-radius:18px;padding:24px;box-shadow:0 8px 28px rgba(20,35,50,.06)}
.narrow{max-width:620px;margin:auto}h1,h2{text-align:center}.card>.muted,.narrow>p{text-align:center}.hero{text-align:center;padding:48px 24px}.hero h1{font-size:clamp(1.8rem,6vw,3rem);line-height:1.4}.eyebrow{color:#087f6f;font-weight:700}.muted{color:#64707c}.actions{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:24px 0}
.button{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:12px;background:#087f6f;color:#fff;padding:11px 20px;font:inherit;font-weight:700;cursor:pointer;text-decoration:none}.button.secondary{background:#e8eef2;color:#17202a}.button.danger{background:#b42318}.button.small{padding:7px 13px}.button:disabled{opacity:.55}
.form{display:grid;gap:14px}.form label{display:grid;gap:5px;font-weight:650}.form input,.form select,.form textarea,.search input{width:100%;border:1px solid #bfcbd5;border-radius:11px;padding:11px 12px;font:inherit;background:#fff}.form input:focus,.form select:focus,.form textarea:focus,.search input:focus{outline:3px solid #bfe8df;border-color:#087f6f}
.message{min-height:28px;text-align:center}.message.error{color:#b42318}.message.ok{color:#087f6f}.row{display:flex;align-items:center;gap:12px}.between{justify-content:space-between}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px}.stat{background:#f7f9fa;border-radius:14px;padding:16px;text-align:center}.stat b{display:block;font-size:1.15rem}.hidden{display:none!important}
.admin-summary{margin:18px 0}.admin-summary h2{margin:0 0 10px}.admin-tabs{position:sticky;top:58px;z-index:4;background:#fff;padding:10px 0;margin:8px 0 14px;border-bottom:1px solid #dfe5ea}.admin-tabs .tab{flex:1 1 130px}.admin-grid{grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}.admin-stat{width:100%;border:1px solid #dfe5ea;color:#17202a;font:inherit;display:grid;justify-items:center;gap:3px;cursor:pointer}.admin-stat .icon{width:30px;height:30px;color:#087f6f}.admin-stat:hover,.admin-stat:focus-visible{border-color:#087f6f;background:#eaf7f3;outline:3px solid #bfe8df}.admin-exports{margin:12px 0}.tabs{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:18px 0}.tab{border:1px solid #bfcbd5;background:#fff;border-radius:999px;padding:7px 15px;font:inherit;cursor:pointer}.tab.active{background:#087f6f;color:#fff;border-color:#087f6f}.search{display:flex;gap:10px;margin-bottom:14px}.search input{flex:1;min-width:0}
.item{border:1px solid #dfe5ea;border-radius:14px;padding:16px;margin:12px 0}.item h3{margin:0 0 6px;text-align:center}.meta{display:flex;gap:8px 18px;flex-wrap:wrap;justify-content:center;color:#4d5a66;text-align:center}.item-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:12px}.pill{display:inline-block;border-radius:999px;background:#e8eef2;padding:1px 9px;font-size:.88rem}.pill.ok{background:#d9f2e7}.pill.warn{background:#fff3cd}.pill.bad{background:#fde3df}.stock-badge{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:3px 10px;font-size:.86rem;font-weight:700;border:1px solid transparent}.stock-badge .stock-dot{width:8px;height:8px;border-radius:50%;display:inline-block}.stock-badge.ok{background:#d9f2e7;color:#065f46;border-color:#a7f3d0}.stock-badge.ok .stock-dot{background:#059669}.stock-badge.warn{background:#fff3cd;color:#92400e;border-color:#fde68a}.stock-badge.warn .stock-dot{background:#d97706}.stock-badge.bad{background:#fde3df;color:#991b1b;border-color:#fecaca}.stock-badge.bad .stock-dot{background:#dc2626}.wiz-head{display:grid;gap:8px;margin:2px 0 12px}.wiz-steps{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}.wiz-step-btn{display:inline-flex;align-items:center;gap:6px;border:1px solid #cbd5e1;background:#fff;color:#475569;border-radius:999px;padding:5px 12px;font:inherit;font-size:.84rem;font-weight:700;cursor:pointer;transition:all .15s}.wiz-step-btn .wiz-num{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:#e2e8f0;color:#334155;font-size:.78rem}.wiz-step-btn.active{background:var(--accent,#087f6f);border-color:var(--accent,#087f6f);color:#fff}.wiz-step-btn.active .wiz-num{background:rgba(255,255,255,.25);color:#fff}.wiz-step-btn.done{border-color:#10b981;background:#ecfdf5;color:#065f46}.wiz-step-btn.done .wiz-num{background:#10b981;color:#fff}.wiz-track{height:5px;border-radius:999px;background:#e2e8f0;overflow:hidden}.wiz-fill{height:100%;background:var(--accent,#087f6f);border-radius:999px;transition:width .2s ease}.wiz-step{display:grid;gap:12px}.wiz-step.hidden{display:none!important}.wiz-nav{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:8px}
pre{white-space:pre-wrap;word-break:break-word;background:#f7f9fa;border-radius:10px;padding:10px;direction:ltr;text-align:left;font-size:.78rem}
.app-nav{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:0 0 18px}.app-nav .tab{display:inline-flex;align-items:center;gap:7px}
.app-nav .tab .nav-disc,.admin-tabs .tab .nav-disc{display:inline-flex;align-items:center;justify-content:center}
.app-nav .tab .nav-label,.admin-tabs .tab .nav-label{display:inline}
.nav-more{display:none}
.more-sheet{display:none}
.more-sheet.open{position:fixed;inset:0;z-index:40;display:flex;align-items:flex-end;justify-content:center}
.more-backdrop{position:absolute;inset:0;background:rgba(15,25,35,.45)}
.more-panel{position:relative;width:min(560px,100%);background:#fff;border-radius:22px 22px 0 0;padding:14px 16px calc(20px + env(safe-area-inset-bottom));box-shadow:0 -10px 32px rgba(10,20,30,.25)}
.more-panel h2{margin:4px 0 10px}
.more-item{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;border:1px solid #dfe5ea;background:#fff;border-radius:14px;padding:10px 14px;margin:8px 0;font:inherit;font-weight:700;color:#17202a;cursor:pointer;text-align:right}
.more-item .icon{width:24px;height:24px;color:var(--nav,#475569)}
.more-item.danger{color:#b42318}.more-item.danger .icon{color:#b42318}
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

.toolbar{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:10px;margin:14px 0}.toolbar input,.toolbar select{width:100%;border:1px solid #bfcbd5;border-radius:11px;padding:10px;font:inherit;background:#fff}
.form-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}.form-grid label{display:grid;gap:5px;font-weight:650}.form-grid input,.form-grid select,.form-grid textarea{width:100%;border:1px solid #bfcbd5;border-radius:11px;padding:10px 12px;font:inherit;background:#fff}
details.panel{border:1px solid #dfe5ea;border-radius:14px;padding:14px;margin:14px 0;background:#fbfcfd}details.panel>summary{cursor:pointer;font-weight:800;text-align:center}
.product-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-top:14px}
.product-card{border:1px solid #dfe5ea;border-radius:16px;padding:16px;text-align:center;background:#fff;min-width:0}
.product-card img{width:100%;height:170px;object-fit:cover;border-radius:12px;background:#eef2f5}
.product-photo-placeholder{height:120px;display:flex;align-items:center;justify-content:center;background:#f0f5f3;border-radius:12px;color:#087f6f}.product-photo-placeholder .icon{width:42px;height:42px}
.stock-list{display:grid;gap:6px;margin:10px 0}.stock-list div{display:flex;justify-content:space-between;gap:10px;background:#f7f9fa;border-radius:9px;padding:6px 10px}
.low{color:#b42318;font-weight:800}.scan-video{width:100%;max-height:320px;border-radius:14px;background:#111}.scan-quick-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0;padding:8px 10px;border:1px solid #cbd5e1;border-radius:12px;background:#f8fafc}.scan-quick-input{flex:1 1 170px;min-width:140px;margin:0}.scan-card{border:1px solid #cbd5e1;border-radius:14px;padding:8px;margin:8px 0;background:#0f172a;color:#fff;display:grid;gap:8px}.scan-bar{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:.82rem;padding:0 4px}.scan-feedback{font-size:.84rem;text-align:center}.bot-card{border:1px solid #cbd5e1;border-radius:14px;padding:12px;background:#fff;display:grid;gap:8px}.bot-card h4{margin:0;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;font-size:.96rem}.bot-steps{margin:0;padding-right:18px;font-size:.81rem;color:#475569;line-height:1.75}.bot-err{margin:0;padding:8px 10px;border-radius:10px;background:#fef2f2;color:#b42318;font-size:.82rem}.jdate-input{cursor:pointer;text-align:center;font-variant-numeric:tabular-nums;letter-spacing:.4px}.jd-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.38);z-index:9998}img,svg,canvas,video{max-width:100%}img{height:auto}.card,.panel,.form,.wiz-step,.form-grid>*,.compact-card,.detail-box{min-width:0}:root{--space-2:8px;--space-3:12px;--space-4:16px;--space-5:24px;--control-h:46px;--radius-card:16px;--radius-control:12px;--content-max:1440px;--sidebar-w:252px}.sale-layout{display:grid;grid-template-columns:1fr;gap:14px}.sale-main,.sale-side{min-width:0;display:grid;gap:12px;align-content:start}.sale-cust-row{display:flex;gap:8px;align-items:flex-end}.sale-cust-row>label{flex:1 1 auto;min-width:0;margin:0}.sale-cust-row>.button{flex-shrink:0;white-space:nowrap}.quick-cust-box{border:1.5px solid #bfdbfe;background:#eff6ff;border-radius:12px;padding:12px;display:grid;gap:10px}.quick-cust-box h4{margin:0;font-size:.9rem;color:#1e3a8a}.sale-checkout-bar{display:grid;gap:8px}@media (min-width:1024px){.sale-layout{grid-template-columns:minmax(0,1.55fr) minmax(300px,1fr);gap:18px;align-items:start}.sale-side{position:sticky;top:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:14px}}@media (max-width:760px){.sale-cust-row{flex-wrap:wrap}.sale-checkout-bar{position:sticky;bottom:70px;z-index:16;background:#fff;border:1.5px solid #cbd5e1;border-radius:14px;padding:10px;box-shadow:0 -6px 20px rgba(15,23,42,.12)}.sale-checkout-bar .sale-total-bar{margin:0}.sale-checkout-bar .sticky-actions{margin:0;padding:0;background:transparent;border:0;box-shadow:none;position:static}}.sidebar-toggle{display:none;align-items:center;gap:6px;min-height:38px;padding:6px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-family:inherit;font-size:.82rem;font-weight:700;cursor:pointer}.sidebar-toggle:hover{background:#e2e8f0}@media (min-width:1024px){body.has-app-shell .wrap{width:min(var(--content-max),calc(100% - 36px));display:grid;grid-template-columns:var(--sidebar-w) minmax(0,1fr);gap:20px;align-items:start}body.has-app-shell.sidebar-collapsed .wrap{grid-template-columns:minmax(0,1fr)}body.has-app-shell .wrap>.app-nav{position:sticky;top:16px;display:flex!important;flex-direction:column!important;gap:6px;background:#fff;border:1px solid #e2e8f0;border-radius:var(--radius-card);padding:12px;box-shadow:0 6px 20px rgba(15,23,42,.06);z-index:20;max-height:calc(100vh - 32px);overflow-y:auto}body.has-app-shell.sidebar-collapsed .wrap>.app-nav{display:none!important}body.has-app-shell .wrap>.app-nav .tab{width:100%;justify-content:flex-start;text-align:right;min-height:44px;padding:10px 12px;border-radius:11px;font-size:.9rem}body.has-app-shell .wrap>.app-nav .tab .nav-label{color:#0f172a!important;white-space:normal}body.has-app-shell .wrap>.app-nav .tab.active .nav-label{color:#fff!important}body.has-app-shell .wrap>.app-nav [data-nav="warehouses"],body.has-app-shell .wrap>.app-nav [data-nav="setup"],body.has-app-shell .wrap>.app-nav .nav-logout,body.has-app-shell .wrap>.app-nav .nav-settings-top{display:flex!important}body.has-app-shell .sidebar-toggle{display:inline-flex}body.has-app-shell .bottom-nav{display:none!important}body.has-app-shell{padding-bottom:24px!important}}@media (max-width:760px){.button,.tab{min-height:44px}body.has-app-shell{padding-bottom:84px!important}}.logo-preview{max-width:min(160px,100%);max-height:96px;width:auto;height:auto;object-fit:contain;display:inline-block;border-radius:10px;border:1px solid #e2e8f0;background:#fff;padding:6px}.stamp-preview{max-width:min(140px,100%);max-height:95px;width:auto;height:auto;object-fit:contain;mix-blend-mode:multiply;display:inline-block}.invoice-logo-box{max-width:100%;overflow:hidden}.invoice-logo{max-width:min(110px,100%)!important;max-height:72px!important;width:auto!important;height:auto!important;object-fit:contain;display:block;margin:0 auto}@media(max-width:640px){.logo-preview{max-width:min(132px,100%);max-height:80px}.stamp-preview{max-width:min(120px,100%);max-height:80px}.invoice-logo{max-width:min(96px,100%)!important;max-height:64px!important}}.jd-pop{position:fixed;z-index:9999;width:296px;max-width:calc(100vw - 24px);background:#fff;border:1px solid #cbd5e1;border-radius:14px;box-shadow:0 18px 40px rgba(15,23,42,.22);padding:12px;direction:rtl;font-family:inherit}.jd-pop.jd-mobile{left:50%!important;top:50%!important;transform:translate(-50%,-50%);width:min(330px,calc(100vw - 24px))}.jd-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:10px}.jd-head select{padding:5px 6px;border:1px solid #cbd5e1;border-radius:8px;font-size:.88rem;font-family:inherit;background:#f8fafc;color:#0f172a;min-width:0}.jd-nav{border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;border-radius:8px;width:32px;height:32px;cursor:pointer;font-size:1.1rem;line-height:1;display:inline-flex;align-items:center;justify-content:center;padding:0;flex-shrink:0}.jd-nav:hover{background:#e2e8f0}.jd-wdays,.jd-days{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}.jd-wdays{margin-bottom:6px;font-size:.78rem;font-weight:700;color:#64748b}.jd-wdays span:last-child{color:#dc2626}.jd-day{border:1px solid transparent;background:transparent;border-radius:8px;height:34px;font-family:inherit;font-size:.9rem;color:#0f172a;cursor:pointer;padding:0}.jd-day:hover{background:#eff6ff;border-color:#bfdbfe}.jd-day.jd-fri{color:#dc2626}.jd-day.jd-today{border-color:#2563eb;font-weight:700;color:#1d4ed8}.jd-day.jd-sel{background:#1d4ed8!important;color:#fff!important;border-color:#1d4ed8!important;font-weight:700}.jd-foot{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:10px;padding-top:8px;border-top:1px solid #e2e8f0}.jd-foot button{border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;border-radius:8px;padding:5px 10px;font-family:inherit;font-size:.82rem;cursor:pointer}.jd-foot button.jd-today-btn{background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe;font-weight:700}.jd-foot button:hover{filter:brightness(.96)}.btn-wa{background:#15803d!important;color:#fff!important;border-color:#15803d!important}.btn-wa:hover{background:#166534!important}.daily-panel{border:1px solid #cbd5e1;border-radius:14px;padding:12px;background:#f8fafc;display:grid;gap:10px;margin-bottom:12px}.daily-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px}.daily-kpi{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:8px 10px;display:grid;gap:2px}.daily-kpi span{font-size:.76rem;color:#64748b}.daily-kpi b{font-size:.92rem;color:#0f172a}.daily-preview{margin:0;padding:10px 12px;border-radius:12px;background:#0f172a;color:#f8fafc;font-family:inherit;font-size:.82rem;line-height:1.75;white-space:pre-wrap;direction:rtl;text-align:right;overflow-x:auto}
.mini-form{display:grid;gap:9px;margin-top:10px;text-align:right}.mini-form label{display:grid;gap:4px;font-weight:650}.mini-form input,.mini-form select{width:100%;border:1px solid #bfcbd5;border-radius:10px;padding:9px;font:inherit}
.stock-box{border:2px solid #087f6f;background:#eaf7f3;border-radius:16px;padding:16px;margin:4px 0}.stock-box h3{text-align:center;margin:0 0 10px}.stock-total{font-size:1.25rem;text-align:center;font-weight:900;color:#075e54}
.quick-category{display:grid;grid-template-columns:1fr auto;gap:9px;align-items:end;margin-top:8px}.quick-category label{display:grid;gap:5px;font-weight:650}
.admin-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:12px 0}.admin-filters label{display:grid;gap:5px;font-weight:650}.admin-filters input,.admin-filters select{width:100%;border:1px solid #bfcbd5;border-radius:11px;padding:10px;font:inherit;background:#fff}
.detail-box{background:#f7f9fa;border-radius:14px;padding:14px;margin-top:12px}.detail-box h4{text-align:center;margin:8px 0}

.purchase-tabs,.sale-tabs{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:14px 0}.purchase-tabs .tab,.sale-tabs .tab{display:inline-flex;align-items:center;gap:7px;min-height:44px}
.line-row{border:1px solid #dfe5ea;border-radius:14px;padding:12px;margin:10px 0;background:#fff}.line-total{text-align:center;font-weight:900;color:#075e54}
.compact-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}.compact-card{border:1px solid #dfe5ea;border-radius:15px;padding:14px;text-align:center;background:#fff;min-width:0}
.sticky-actions{position:sticky;bottom:12px;z-index:3;background:rgba(255,255,255,.96);border:1px solid #dfe5ea;border-radius:14px;padding:10px;box-shadow:0 8px 24px rgba(20,35,50,.12)}
.balance-payable{color:#b42318;font-weight:900}.balance-credit{color:#087f6f;font-weight:900}
details.panel>summary{min-height:44px;display:flex;align-items:center;justify-content:center;gap:8px}
.inv-tabs{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:12px 0}.inv-tabs .tab{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:42px;flex:1 1 110px}
.section-inventory .inv-tabs .tab.active{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:800}
.inv-compact-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0}.inv-compact-stats .stat{padding:10px 6px;border-radius:12px}.inv-compact-stats .stat span{font-size:.8rem;color:#64707c}.inv-compact-stats .stat b{font-size:1.05rem}
.inv-search-bar{display:flex;gap:8px;align-items:center;margin:10px 0}.inv-search-bar input{flex:1;min-width:0;border:1px solid #bfcbd5;border-radius:11px;padding:10px 12px;font:inherit;background:#fff}
.inv-filter-panel{margin:8px 0 12px;padding:10px 12px}.inv-filter-panel>summary{min-height:38px;font-size:.92rem}.inv-filter-panel .toolbar{margin:10px 0 0}
.inv-ops-panel{margin:10px 0 0;padding:8px 10px;background:#f7f9fa}.inv-ops-panel>summary{min-height:38px;font-size:.9rem}.inv-ops-panel details.panel{margin:8px 0;background:#fff;padding:10px}
.home-meta{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 10px;margin:6px 0 14px;font-size:.86rem;color:#475569}
.home-meta .pill{background:#f1f5f9;color:#334155;padding:3px 10px}
.home-quick{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:14px 0}
.home-quick .button{min-height:46px;padding:10px 12px;font-size:.92rem}
.home-alerts{display:grid;gap:10px;margin:14px 0}
.home-alert-btn{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;border:1px solid #dfe5ea;background:#f8fafc;border-radius:14px;padding:12px 14px;font:inherit;color:#17202a;cursor:pointer;text-align:right}
.home-alert-btn:hover{border-color:#1d4ed8;background:#eff6ff}
.home-alert-btn.warn{border-color:#fde68a;background:#fffbeb}
.home-alert-btn.bad{border-color:#fecaca;background:#fef2f2}
.home-low-list{display:grid;gap:6px;margin:8px 0 0}
.home-low-row{display:flex;justify-content:space-between;align-items:center;gap:8px;background:#fff;border:1px solid #fde68a;border-radius:10px;padding:7px 10px;font-size:.88rem}
.sale-line-card{border:1px solid #dfe5ea;border-radius:14px;padding:12px;margin:8px 0;background:#fbfcfd;display:grid;gap:10px}
.sale-line-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.qty-stepper{display:grid;grid-template-columns:38px 1fr 38px;gap:4px;align-items:center}
.qty-stepper button{height:42px;border:1px solid #bfcbd5;border-radius:10px;background:#eef2f5;color:#17202a;font:inherit;font-weight:900;font-size:1.1rem;cursor:pointer}
.qty-stepper input{text-align:center;padding:9px 4px}
.sale-line-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-top:6px;border-top:1px dashed #dfe5ea}
.sale-line-foot .line-total{margin:0;font-weight:800;color:#17202a;font-size:.92rem}
.sale-total-bar{background:#fdf4ff;border:2px solid #e879f9;border-radius:14px;padding:12px 14px;margin:10px 0 4px;display:grid;gap:4px}
.sale-total-row{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:.9rem;color:#475569}
.sale-total-grand{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:1.08rem;font-weight:900;color:#86198f;padding-top:4px;border-top:1px solid #f0abfc}
.pur-total-bar{background:#f0fdf4;border-color:#86efac}
.pur-total-bar .sale-total-grand{color:#166534;border-top-color:#bbf7d0}
.formal-modal{position:fixed;inset:0;z-index:80;background:rgba(15,23,42,.65);display:flex;flex-direction:column;align-items:center;padding:10px;overflow-y:auto}
.formal-modal-box{width:min(860px,100%);background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 18px 48px rgba(0,0,0,.28);margin:auto 0}
.formal-modal-bar{position:sticky;top:0;z-index:2;display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;padding:10px 14px;background:#f8fafc;border-bottom:1px solid #dfe5ea}
.formal-modal-actions{display:flex;gap:8px;flex-wrap:wrap}
.formal-sheet-wrap{padding:14px;background:#fff}
.invoice{border:2px solid #1e3a5f;border-radius:6px;padding:18px;background:#fff;color:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.invoice-head{display:grid;grid-template-columns:110px 1fr 210px;gap:12px;border-bottom:2px solid #1e3a5f;padding-bottom:12px;align-items:center}
.invoice-logo-box{display:flex;align-items:center;justify-content:center;min-height:64px}
.invoice-logo{max-width:105px;max-height:70px;object-fit:contain;display:block}
.invoice-title-box{text-align:center}
.invoice-brand{font-size:1.12rem;font-weight:900;color:#1e3a5f}
.invoice-title{text-align:center;font-size:1.22rem;font-weight:900;color:#0f172a;margin:2px 0}
.invoice-subtitle{font-size:.82rem;color:#475569}
.invoice-meta-box{border:1.5px solid #1e3a5f;border-radius:6px;overflow:hidden;font-size:.82rem;background:#f8fafc}
.invoice-meta-box>div{display:flex;justify-content:space-between;gap:8px;padding:4px 8px;border-bottom:1px solid #cbd5e1}
.invoice-meta-box>div:last-child{border-bottom:0}
.invoice-parties{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}
.invoice-party{border:1px solid #94a3b8;border-radius:6px;overflow:hidden;font-size:.83rem;background:#fff}
.invoice-party h3{margin:0;padding:5px 10px;background:#1e3a5f;color:#fff;font-size:.86rem;text-align:right}
.invoice-party-body{padding:7px 10px;display:grid;gap:3px}
.invoice-party-row{display:flex;flex-wrap:wrap;gap:4px 12px}
.invoice-table-wrap{width:100%;overflow-x:auto;margin:12px 0}
.invoice table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:.82rem}
.invoice th,.invoice td{border:1px solid #94a3b8;padding:6px 5px;text-align:center;word-wrap:break-word;overflow-wrap:anywhere}
.invoice th{background:#1e3a5f;color:#fff;font-weight:700}
.invoice tbody tr:nth-child(even){background:#f8fafc}
.invoice td.desc-col{text-align:right;font-weight:600}
.invoice th.col-row{width:6%}.invoice th.col-desc{width:29%}.invoice th.col-qty{width:8%}.invoice th.col-unit{width:8%}.invoice th.col-price{width:14%}.invoice th.col-disc{width:10%}.invoice th.col-tax{width:10%}.invoice th.col-total{width:15%}
.invoice-mobile-items{display:none;margin:10px 0}
.inv-m-head{background:#1e3a5f;color:#fff;padding:6px 10px;border-radius:6px 6px 0 0;font-size:.85rem;font-weight:700;display:flex;justify-content:space-between;align-items:center}
.inv-m-list{border:1px solid #94a3b8;border-top:0;border-radius:0 0 6px 6px;overflow:hidden;background:#fff}
.inv-m-item{padding:8px 10px;border-bottom:1px solid #e2e8f0;display:grid;gap:4px;font-size:.83rem}
.inv-m-item:last-child{border-bottom:0}
.inv-m-top{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
.inv-m-title{display:flex;align-items:center;gap:6px;font-weight:700;color:#0f172a}
.inv-m-idx{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;border-radius:99px;background:#e2e8f0;color:#1e3a5f;font-size:.74rem;font-weight:800;padding:0 5px}
.inv-m-total{font-weight:800;color:#1e3a5f;white-space:nowrap}
.inv-m-meta{display:flex;flex-wrap:wrap;gap:4px 12px;color:#475569;font-size:.78rem}
.invoice-bottom{display:grid;grid-template-columns:1.15fr .85fr;gap:12px;margin-top:10px;align-items:start}
.invoice-pay-box{border:1px solid #94a3b8;border-radius:6px;padding:9px 11px;background:#f8fafc;font-size:.83rem;display:grid;gap:5px}
.invoice-pay-box h4{margin:0 0 2px;font-size:.86rem;color:#1e3a5f;text-align:right}
.invoice-words{border:1px dashed #1e3a5f;border-radius:6px;padding:6px 9px;background:#fff;font-size:.84rem}
.invoice .totals{border:1.5px solid #1e3a5f;border-radius:6px;overflow:hidden;font-size:.85rem;width:100%}
.invoice .totals div{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #cbd5e1;padding:6px 10px}
.invoice .totals div:last-child{border-bottom:0}
.invoice .totals .grand{font-weight:900;background:#1e3a5f;color:#fff;font-size:.94rem}
.invoice-sign{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:16px;text-align:center}
.invoice-sign .sign-box{border:1px solid #94a3b8;border-radius:6px;padding:8px 10px;min-height:108px;display:flex;flex-direction:column;justify-content:space-between;align-items:center}
.invoice-sign .sign-title{font-size:.84rem;font-weight:700;color:#1e3a5f}
.invoice-stamp{max-width:130px;max-height:76px;object-fit:contain;mix-blend-mode:multiply;margin:4px auto}
.invoice-disclaimer{margin-top:10px;font-size:.76rem;color:#64748b;text-align:center}
.sign-spacer{display:block;height:44px}.sign-name{font-size:.78rem;color:#64748b}
.stamp-preview{max-width:140px;max-height:95px;mix-blend-mode:multiply;display:inline-block}
.standalone-body{background:#f1f5f9;padding:16px;margin:0}
.standalone-wrap{max-width:860px;margin:0 auto}
.standalone-actions{text-align:center;margin:16px}
.pay-status-box{border-radius:10px;padding:10px 12px;margin:8px 0;font-size:.86rem;line-height:1.7;display:grid;gap:6px}
.pay-status-ok{background:#ecfdf5;border:1px solid #10b981;color:#065f46}
.pay-status-warn{background:#fffbeb;border:1px solid #f59e0b;color:#92400e}
.pay-status-bad{background:#fef2f2;border:1px solid #ef4444;color:#991b1b}
.pay-status-meta{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:.82rem}
.pay-cheque-box{border:1px dashed #94a3b8;border-radius:10px;padding:10px 12px;margin:8px 0;background:#f8fafc}
.pay-cheque-box h4{margin:0 0 8px;font-size:.86rem;color:#1e3a5f}
@media screen and (max-width:640px){.sale-line-pair{grid-template-columns:1fr}.formal-sheet-wrap{padding:8px}.invoice{padding:11px;border-width:1.5px}.invoice-head,.invoice-parties,.invoice-bottom{grid-template-columns:1fr;gap:8px}.invoice-logo-box{min-height:0}.invoice-table-wrap{display:none}.invoice-mobile-items{display:block}.invoice-sign{grid-template-columns:1fr 1fr;gap:8px}.invoice-sign .sign-box{min-height:92px;padding:6px}}
@media print{@page{size:A4 portrait;margin:8mm}html,body{height:auto!important;min-height:0!important;overflow:visible!important;background:#fff!important;margin:0!important;padding:0!important}body.printing-formal>*:not(#formal-modal){display:none!important}body.printing-formal #formal-modal,body.printing-formal .formal-modal-box,body.printing-formal .formal-sheet-wrap{position:static!important;inset:auto!important;display:block!important;width:100%!important;max-width:none!important;height:auto!important;max-height:none!important;margin:0!important;padding:0!important;overflow:visible!important;box-shadow:none!important;border:0!important;border-radius:0!important;background:#fff!important}body.printing-formal .formal-modal-bar,.standalone-actions,.print-btn,.invoice-mobile-items{display:none!important}.standalone-wrap{max-width:none!important;margin:0!important;padding:0!important}.invoice{border:1.5px solid #1e3a5f!important;padding:12px!important;overflow:visible!important}.invoice-head{display:grid!important;grid-template-columns:96px 1fr 195px!important;gap:10px!important}.invoice-parties{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px!important}.invoice-table-wrap{display:block!important;overflow:visible!important;width:100%!important;margin:10px 0!important}.invoice table{display:table!important;width:100%!important;min-width:0!important;table-layout:fixed!important;border-collapse:collapse!important;font-size:11px!important}.invoice thead{display:table-header-group!important}.invoice tbody{display:table-row-group!important}.invoice tr{display:table-row!important;break-inside:avoid!important;page-break-inside:avoid!important}.invoice th,.invoice td{display:table-cell!important;padding:5px 4px!important;word-wrap:break-word!important;overflow-wrap:anywhere!important}.invoice-bottom{display:grid!important;grid-template-columns:1.15fr .85fr!important;gap:10px!important;break-inside:avoid!important}.invoice-sign{display:grid!important;grid-template-columns:1fr 1fr!important;gap:12px!important;break-inside:avoid!important}}
@media(max-width:760px){.inv-tabs{gap:6px}.inv-tabs .tab{flex:1 1 30%;padding:7px 6px;font-size:.82rem}.inv-compact-stats{grid-template-columns:repeat(2,1fr)}.inv-search-bar{flex-wrap:wrap}.inv-search-bar input{flex:1 1 100%}}
.ai-card{border:2px solid #087f6f;background:linear-gradient(180deg,#eaf7f3,#fff);border-radius:18px;padding:18px;margin:16px 0;text-align:center}.ai-card h2{margin:4px 0}.ai-card .hero-icon{margin:0}.ai-card .hero-icon .icon{width:46px;height:46px}.ai-summary{white-space:pre-wrap;text-align:center;font-weight:650}.ai-recommendations{text-align:right;margin:12px auto;max-width:760px;padding-right:22px}.ai-recommendations li{margin:7px 0}.ai-status{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:10px 0}.ai-usage-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-items:end;margin-top:12px;text-align:right}.ai-usage-form label{display:grid;gap:5px;font-weight:650}.ai-usage-form input,.ai-usage-form select{width:100%;border:1px solid #bfcbd5;border-radius:10px;padding:10px;font:inherit;background:#fff}

.app-nav .tab,.admin-tabs .tab{--nav:#52606d;--nav-bg:#eef2f5;color:#52606d;transition:background .15s,color .15s,border-color .15s}
.app-nav .tab .icon,.admin-tabs .tab .icon{color:var(--nav);opacity:.62}
.app-nav .tab:hover,.admin-tabs .tab:hover{border-color:var(--nav)}
.app-nav .tab.active,.admin-tabs .tab.active{background:var(--nav-bg);color:var(--nav);border-color:var(--nav);font-weight:800;box-shadow:inset 0 -3px 0 var(--nav)}
.app-nav .tab.active .icon,.admin-tabs .tab.active .icon{opacity:1}
.app-nav [data-nav="home"],.admin-tabs [data-tab="overview"]{--nav:#1d4ed8;--nav-bg:#e2ebfd}
.app-nav [data-nav="inventory"],.admin-tabs [data-tab="tenants"]{--nav:#0f766e;--nav-bg:#d9f2ec}
.app-nav [data-nav="purchases"],.admin-tabs [data-tab="registrations"]{--nav:#b45309;--nav-bg:#fdeeda}
.app-nav [data-nav="ai"],.admin-tabs [data-tab="ai"]{--nav:#6d28d9;--nav-bg:#ede6fd}
.app-nav [data-nav="warehouses"]{--nav:#0369a1;--nav-bg:#e0f0fa}
.app-nav [data-nav="sales"]{--nav:#c026d3;--nav-bg:#fae8ff}
.app-nav [data-nav="setup"],.app-nav [data-nav="settings"],.admin-tabs [data-tab="audit"]{--nav:#475569;--nav-bg:#e8edf2}
.app-nav .nav-logout{--nav:#b42318;--nav-bg:#fde9e7}
.admin-tabs .tab{display:inline-flex;align-items:center;justify-content:center;gap:7px}
.ai-card{border:2px solid #c9b8f5;background:linear-gradient(180deg,#f4f0fe,#fff);text-align:right}
.ai-head{display:flex;align-items:center;gap:12px;justify-content:center;text-align:center}
.ai-head h2{margin:0}.ai-badge{width:52px;height:52px;border-radius:16px;background:#6d28d9;color:#fff;display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.ai-badge .icon{width:27px;height:27px}
.ai-headline{border-radius:14px;padding:13px 16px;margin:14px 0;font-weight:800;text-align:center;background:#ede6fd;color:#3b1470}
.ai-headline.high{background:#fde9e7;color:#7a1d16}.ai-headline.medium{background:#fff3cd;color:#664d03}.ai-headline.low{background:#dcf2ec;color:#075e54}
.ai-charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:14px 0}
.ai-chart{border:1px solid #e2e8f0;border-radius:15px;padding:14px;background:#fff;min-width:0}
.ai-chart h3{margin:0 0 4px;font-size:1rem;text-align:center}.ai-chart .chart-note{text-align:center;color:#64707c;font-size:.88rem;margin:0 0 10px}
.bar-row{display:grid;grid-template-columns:minmax(86px,1fr) 2fr auto;align-items:center;gap:9px;margin:8px 0;font-size:.92rem}
.bar-track{height:14px;background:#edf1f5;border-radius:999px;overflow:hidden}
.bar-fill{height:100%;border-radius:999px;background:#64707c;min-width:0}
.bar-fill.good{background:#0f9d7a}.bar-fill.warn{background:#e8a13a}.bar-fill.bad{background:#d64541}.bar-fill.info{background:#3b82c4}.bar-fill.muted{background:#94a3b8}
.bar-value{font-weight:800;white-space:nowrap}
.trend-row{display:grid;grid-template-columns:minmax(86px,1fr) 2fr;gap:9px;align-items:center;margin:9px 0;font-size:.9rem}
.trend-bars{display:grid;gap:4px}.trend-line{display:grid;grid-template-columns:34px 1fr auto;gap:7px;align-items:center}
.trend-line .bar-track{height:10px}.trend-in{background:#0f9d7a}.trend-out{background:#e8734a}
.ai-findings{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin:12px 0}
.ai-finding{border:1px solid #e2e8f0;border-right:5px solid #94a3b8;border-radius:13px;padding:12px 14px;background:#fff}
.ai-finding.high{border-right-color:#d64541}.ai-finding.medium{border-right-color:#e8a13a}.ai-finding.info{border-right-color:#3b82c4}
.ai-finding b{display:block;margin-bottom:4px}.ai-finding p{margin:0;color:#42505c}
.ai-actions{list-style:none;padding:0;margin:12px auto;max-width:820px;display:grid;gap:10px}
.ai-actions li{display:flex;gap:11px;align-items:flex-start;background:#fff;border:1px solid #e2e8f0;border-radius:13px;padding:12px 14px;text-align:right}
.ai-step{width:30px;height:30px;border-radius:50%;background:#6d28d9;color:#fff;font-weight:900;display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.ai-section-title{text-align:center;margin:18px 0 6px}

/* Stage 5 section accents: home blue, inventory green, purchases orange,
   sales magenta, AI purple, warehouses dark sky blue, settings slate.
   The active nav icon color is the same variable, so the page, its
   colored boxes and the nav icon always agree: the icon background, the
   section page and every box in it use the one section color. */
.section-home{--accent:#1d4ed8;--accent-bg:#e2ebfd}
.section-inventory{--accent:#0f766e;--accent-bg:#d9f2ec}
.section-purchases{--accent:#b45309;--accent-bg:#fdeeda}
.section-sales{--accent:#c026d3;--accent-bg:#fae8ff}
.section-ai{--accent:#6d28d9;--accent-bg:#ede6fd}
.section-warehouses{--accent:#0369a1;--accent-bg:#e0f0fa}
.section-settings{--accent:#475569;--accent-bg:#e8edf2}
[class*="section-"] .hero-icon{background:var(--accent);color:#fff;width:64px;height:64px;border-radius:20px;margin:0 auto 8px;align-items:center}
[class*="section-"] .button:not(.secondary):not(.danger){background:var(--accent)}
[class*="section-"] .stat b{color:var(--accent)}
[class*="section-"] .stock-box{border-color:var(--accent);background:var(--accent-bg)}
[class*="section-"] .stock-total{color:var(--accent)}
[class*="section-"] .line-total{color:var(--accent)}
[class*="section-"] .detail-box{background:var(--accent-bg);border-right:4px solid var(--accent)}
.section-purchases .purchase-tabs .tab.active,.section-sales .sale-tabs .tab.active{background:var(--accent);border-color:var(--accent);color:#fff}
.section-purchases .purchase-tabs .tab.active .icon,.section-sales .sale-tabs .tab.active .icon{color:#fff;opacity:1}
.admin-card{--accent:#1d4ed8;--accent-bg:#e2ebfd}
.admin-registrations{--accent:#b45309;--accent-bg:#fdeeda}
.admin-tenants{--accent:#0f766e;--accent-bg:#d9f2ec}
.admin-ai{--accent:#6d28d9;--accent-bg:#ede6fd}
.admin-audit{--accent:#475569;--accent-bg:#e8edf2}
.admin-card .button:not(.secondary):not(.danger){background:var(--accent)}
.admin-card .admin-stat .icon{background:var(--accent);color:#fff;width:42px;height:42px;border-radius:12px;padding:6px}
.admin-card .admin-stat:hover,.admin-card .admin-stat:focus-visible{border-color:var(--accent);background:var(--accent-bg);outline-color:var(--accent)}
.admin-card .admin-stat b{color:var(--accent)}
.admin-stage5{--accent:#c026d3;--accent-bg:#fae8ff}
.admin-stage5 .stage5-tabs .tab.active{background:var(--accent);border-color:var(--accent);color:#fff}
.admin-stage5 .stage5-tabs .tab.active .icon{color:#fff;opacity:1}
.admin-stage5 .detail-box{background:var(--accent-bg);border-right:4px solid var(--accent)}
.admin-stage5-settings{--accent:#475569;--accent-bg:#e8edf2}

.invoice{border:2px solid #17202a;border-radius:8px;padding:18px;background:#fff;color:#17202a;direction:rtl;text-align:right}
.invoice-head{display:grid;grid-template-columns:1fr auto;gap:14px;align-items:start;border-bottom:2px solid #17202a;padding-bottom:12px}
.invoice-logo{max-width:120px;max-height:90px;object-fit:contain}
.invoice-title{text-align:center;font-size:1.4rem;font-weight:900;margin:4px 0}
.invoice-parties{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:12px 0}
.invoice-party{border:1px solid #bfcbd5;border-radius:10px;padding:10px 12px}
.invoice-party h3{margin:0 0 6px;font-size:1rem;text-align:right}
.invoice table{width:100%;border-collapse:collapse;margin:10px 0}
.invoice th,.invoice td{border:1px solid #bfcbd5;padding:7px 8px;text-align:center}
.invoice th{background:#eef2f5}
.invoice .totals{margin-right:auto;max-width:340px;width:100%}
.invoice .totals div{display:flex;justify-content:space-between;border-bottom:1px dashed #bfcbd5;padding:5px 2px}
.invoice .totals .grand{font-weight:900;border-bottom:2px solid #17202a}
.invoice-sign{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:26px;text-align:center}
.invoice-sign .sign-box{border-top:1px solid #17202a;padding-top:6px;min-height:64px}
.invoice-disclaimer{margin-top:14px;font-size:.85rem;color:#64707c;text-align:center}
@media(max-width:640px){.invoice-parties{grid-template-columns:1fr}.invoice-head{grid-template-columns:1fr;text-align:center}}
@page{size:A4;margin:12mm}
@media print{body{background:#fff}.topbar,.app-nav,.admin-tabs,.more-sheet,.actions,.sticky-actions{display:none!important}.wrap{width:100%;margin:0}.card{border:0;box-shadow:none;padding:0}.invoice{border-width:1.5px;page-break-inside:avoid}.invoice table{page-break-inside:auto}.invoice tr{page-break-inside:avoid}}
@media(max-width:760px){
 .wrap{padding-bottom:calc(92px + env(safe-area-inset-bottom))}
 .app-nav,.admin-tabs{position:fixed;left:0;right:0;bottom:0;top:auto;z-index:30;display:flex;flex-wrap:nowrap;align-items:stretch;gap:2px;margin:0;padding:6px 6px calc(6px + env(safe-area-inset-bottom));background:rgba(30,37,46,.84);-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%);border:0;border-top:1px solid rgba(255,255,255,.14);border-radius:18px 18px 0 0;box-shadow:0 -6px 24px rgba(10,20,30,.22);transform:translateZ(0);will-change:transform;transition:transform .18s ease,opacity .18s ease}
 body.kb-open .app-nav,body.kb-open .admin-tabs{opacity:0;pointer-events:none;transform:translateY(110%)}
 .app-nav .tab,.admin-tabs .tab{flex:1 1 0;min-width:0;min-height:54px;border:0;border-radius:12px;padding:4px 2px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:.69rem;line-height:1.2;background:transparent;color:rgba(255,255,255,.72);position:relative;transition:background-color .16s ease,color .16s ease}
 .app-nav .tab .nav-disc,.admin-tabs .tab .nav-disc{display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9px;color:rgba(255,255,255,.8);background:transparent;transition:background-color .16s ease,color .16s ease}
 .app-nav .tab .nav-disc .icon,.admin-tabs .tab .nav-disc .icon{width:20px;height:20px;color:inherit;opacity:1}
 .app-nav .tab .nav-label,.admin-tabs .tab .nav-label{color:rgba(255,255,255,.72);font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
 .app-nav .tab.active,.admin-tabs .tab.active{background:rgba(255,255,255,.12);box-shadow:inset 0 2px 0 var(--nav);color:#fff}
 .app-nav .tab.active .nav-disc,.admin-tabs .tab.active .nav-disc{background:var(--nav);color:#fff}
 .app-nav .tab.active .nav-label,.admin-tabs .tab.active .nav-label{color:#fff;font-weight:800}
 @media (prefers-reduced-motion:reduce){.app-nav,.admin-tabs,.app-nav .tab,.admin-tabs .tab,.app-nav .tab .nav-disc,.admin-tabs .tab .nav-disc{transition:none}}
 .app-nav .tab:hover,.admin-tabs .tab:hover{border-color:transparent}
 .app-nav [data-nav="warehouses"],.app-nav [data-nav="setup"],.app-nav .nav-logout{display:none}.app-nav .nav-settings-top{display:none}
 .app-nav .nav-more{display:flex}
 .grid,.admin-grid{grid-template-columns:1fr 1fr}.stat{padding:12px 7px}.item,.compact-card{padding:12px 10px}
 .toolbar{grid-template-columns:1fr 1fr}.toolbar>*:first-child{grid-column:1/-1}
 .form-grid{grid-template-columns:1fr 1fr}.form-grid label{min-width:0}
 .purchase-tabs{position:sticky;top:58px;z-index:3;background:#fff;padding:8px 0;border-bottom:1px solid #dfe5ea}
 .purchase-tabs .tab{flex:1 1 42%;padding:7px 4px}
 .sale-tabs{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;padding:8px 4px;-webkit-overflow-scrolling:touch;scrollbar-width:none}
 .sale-tabs::-webkit-scrollbar{display:none}
 .sale-tabs .tab{flex:0 0 auto;white-space:nowrap;padding:7px 12px}
 .sticky-actions{bottom:calc(92px + env(safe-area-inset-bottom))}
 .actions .button{flex:1 1 42%}
 .product-grid{grid-template-columns:1fr}.product-card img{height:140px}
 .admin-filters{grid-template-columns:1fr 1fr}.detail-box{padding:11px 8px}
}
@media(max-width:430px){.form-grid{grid-template-columns:1fr}.admin-filters{grid-template-columns:1fr}.grid,.admin-grid{gap:8px}.app-nav .tab,.admin-tabs .tab{font-size:.69rem}}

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
const groupFa=v=>String(Math.trunc(Number(v)||0)).replace(/\B(?=(\d{3})+(?!\d))/g,'٬');
const faDate=v=>v?new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tehran'}).format(new Date(v)):'—';
function isTextInputEl(el){
  if(!el||!el.tagName)return false;
  const tag=el.tagName.toUpperCase();
  if(tag==='TEXTAREA')return true;
  if(tag==='INPUT'){
    const t=(el.type||'text').toLowerCase();
    return !['checkbox','radio','button','submit','reset','file','range','color','hidden'].includes(t);
  }
  return !!el.isContentEditable;
}
function setupMobileNavGuard(){
  if(typeof window==='undefined'||typeof document==='undefined'||window.__anbarNavGuard)return;
  window.__anbarNavGuard=true;
  let baseH=window.innerHeight||0,blurTimer=0;
  const apply=open=>{if(document.body)document.body.classList.toggle('kb-open',!!open)};
  const check=()=>{
    if(window.innerWidth>760){apply(false);return}
    const vv=window.visualViewport;
    if(vv){
      const focused=isTextInputEl(document.activeElement);
      if(!focused&&vv.height>baseH)baseH=vv.height;
      const shrunk=baseH>0&&(baseH-vv.height>140);
      apply(shrunk);
      return;
    }
    apply(isTextInputEl(document.activeElement));
  };
  document.addEventListener('focusin',e=>{if(isTextInputEl(e.target)){clearTimeout(blurTimer);setTimeout(check,60)}});
  document.addEventListener('focusout',()=>{clearTimeout(blurTimer);blurTimer=setTimeout(check,140)});
  window.addEventListener('orientationchange',()=>{setTimeout(()=>{baseH=window.innerHeight||0;check()},250)});
  if(window.visualViewport)window.visualViewport.addEventListener('resize',check);
}
setupMobileNavGuard();
async function api(path,options={}){const method=(options.method||'GET').toUpperCase();const maxTries=method==='GET'?3:4;for(let attempt=0;attempt<maxTries;attempt++){const headers={'content-type':'application/json',...(options.headers||{})};if(csrf&&method!=='GET')headers['x-csrf-token']=csrf;let r;try{r=await fetch(path,{...options,headers,credentials:'same-origin'})}catch(netErr){if(method==='GET'&&attempt<2){await new Promise(res=>setTimeout(res,400*(attempt+1)));continue}throw new Error('ارتباط با سرور برقرار نشد؛ اتصال اینترنت را بررسی کرده و دوباره تلاش کنید')}let data={};try{data=await r.json()}catch{}if(data.csrfToken)csrf=data.csrfToken;if(r.status===503&&attempt<maxTries-1){await new Promise(res=>setTimeout(res,350*(attempt+1)+Math.floor(Math.random()*200)));continue}if(!r.ok){const err=new Error(data.error?.message||'خطایی رخ داد');err.status=r.status;err.code=data.error?.code;throw err}return data}}
function msg(text,ok=false){const el=$('#message')||$('#admin-message');if(el){el.textContent=text;el.className='message '+(ok?'ok':'error')}}
function jdDiv(a,b){return ~~(a/b)}
function jdMod(a,b){return a-~~(a/b)*b}
function jdG2d(gy,gm,gd){
 let d=jdDiv((gy+jdDiv(gm-8,6)+100100)*1461,4)+jdDiv(153*jdMod(gm+9,12)+2,5)+gd-34840408;
 return d-jdDiv(jdDiv(gy+100100+jdDiv(gm-8,6),100)*3,4)+752;
}
function jdD2g(jdn){
 let j=4*jdn+139361631;
 j=j+jdDiv(jdDiv(4*jdn+183187720,146097)*3,4)*4-3908;
 const i=jdDiv(jdMod(j,1461),4)*5+308;
 const gd=jdDiv(jdMod(i,153),5)+1;
 const gm=jdMod(jdDiv(i,153),12)+1;
 const gy=jdDiv(j,1461)-100100+jdDiv(8-gm,6);
 return [gy,gm,gd];
}
function jdJalCal(jy){
 const breaks=[-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];
 const gy=jy+621;
 let leapJ=-14,jp=breaks[0],jump=0;
 for(let i=1;i<breaks.length;i++){
  const jm=breaks[i];jump=jm-jp;
  if(jy<jm)break;
  leapJ=leapJ+jdDiv(jump,33)*8+jdDiv(jdMod(jump,33),4);
  jp=jm;
 }
 let n=jy-jp;
 leapJ=leapJ+jdDiv(n,33)*8+jdDiv(jdMod(n,33)+3,4);
 if(jdMod(jump,33)===4&&jump-n===4)leapJ+=1;
 const leapG=jdDiv(gy,4)-jdDiv((jdDiv(gy,100)+1)*3,4)-150;
 const march=20+leapJ-leapG;
 if(jump-n<6)n=n-jump+jdDiv(jump+4,33)*33;
 let leap=jdMod(jdMod(n+1,33)-1,4);
 if(leap===-1)leap=4;
 return {leap,gy,march};
}
function jdJ2d(jy,jm,jd){
 const r=jdJalCal(jy);
 return jdG2d(r.gy,3,r.march)+(jm-1)*31-jdDiv(jm,7)*(jm-7)+jd-1;
}
function jdD2j(jdn){
 const gy=jdD2g(jdn)[0];
 let jy=gy-621;
 const r=jdJalCal(jy);
 const jdn1f=jdG2d(gy,3,r.march);
 let k=jdn-jdn1f;
 if(k>=0){
  if(k<=185){return [jy,1+jdDiv(k,31),jdMod(k,31)+1]}
  k-=186;
 }else{
  jy-=1;k+=179;
  if(r.leap===1)k+=1;
 }
 return [jy,7+jdDiv(k,30),jdMod(k,30)+1];
}
function g2j(gy,gm,gd){return jdD2j(jdG2d(gy,gm,gd))}
function j2g(jy,jm,jd){return jdD2g(jdJ2d(jy,jm,jd))}
function isJalaliLeap(jy){return jdJalCal(jy).leap===0}
function jalaliMonthLen(jy,jm){return jm<=6?31:jm<=11?30:(isJalaliLeap(jy)?30:29)}
function enDigits(v){
 let s=String(v||'');
 const fa='۰۱۲۳۴۵۶۷۸۹',ar='٠١٢٣٤٥٦٧٨٩';
 for(let i=0;i<10;i++){s=s.split(fa[i]).join(String(i)).split(ar[i]).join(String(i))}
 return s;
}
function isoToJalali(iso){
 const raw=enDigits(iso).trim();
 if(!raw)return '';
 const m=raw.match(/^([0-9]{4})-([0-9]{2})-([0-9]{2})/);
 if(!m)return raw;
 const y=Number(m[1]),mo=Number(m[2]),d=Number(m[3]);
 if(y<1700)return faDigits(String(y).padStart(4,'0')+'/'+String(mo).padStart(2,'0')+'/'+String(d).padStart(2,'0'));
 const [jy,jm,jd]=g2j(y,mo,d);
 return faDigits(String(jy).padStart(4,'0')+'/'+String(jm).padStart(2,'0')+'/'+String(jd).padStart(2,'0'));
}
function jalaliToIso(input){
 const raw=enDigits(input).trim();
 if(!raw)return '';
 const parts=raw.replaceAll('-','/').replaceAll('.','/').split('/');
 if(parts.length!==3)return null;
 if(!/^[0-9]{4}$/.test(parts[0])||!/^[0-9]{1,2}$/.test(parts[1])||!/^[0-9]{1,2}$/.test(parts[2]))return null;
 const y=Number(parts[0]),mo=Number(parts[1]),d=Number(parts[2]);
 if(y>=1700&&y<=2500){
  if(mo<1||mo>12||d<1||d>31)return null;
  const dt=new Date(Date.UTC(y,mo-1,d));
  if(dt.getUTCFullYear()!==y||dt.getUTCMonth()+1!==mo||dt.getUTCDate()!==d)return null;
  return String(y).padStart(4,'0')+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0');
 }
 if(y<1300||y>1550||mo<1||mo>12)return null;
 if(d<1||d>jalaliMonthLen(y,mo))return null;
 const [gy,gm,gd]=j2g(y,mo,d);
 return String(gy).padStart(4,'0')+'-'+String(gm).padStart(2,'0')+'-'+String(gd).padStart(2,'0');
}
function tehranTodayIso(){
 try{
  const s=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  if(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s))return s;
 }catch{}
 return new Date().toISOString().slice(0,10);
}
function formData(form){
 const d=Object.fromEntries(new FormData(form).entries());
 form.querySelectorAll('input[data-jdate]').forEach(el=>{
  if(!el.name)return;
  const raw=String(el.value||'').trim();
  if(!raw){d[el.name]='';return}
  const iso=jalaliToIso(raw);
  d[el.name]=iso||raw;
 });
 return d;
}
(function initJalaliDatePicker(){
 const MONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
 const WDAYS=['ش','ی','د','س','چ','پ','ج'];
 let pop=null,backdrop=null,activeInput=null,viewY=1405,viewM=1;
 function closePop(){
  if(pop){pop.remove();pop=null}
  if(backdrop){backdrop.remove();backdrop=null}
  activeInput=null;
 }
 function parseCurrentJalali(el){
  const iso=jalaliToIso(el&&el.value);
  if(!iso)return null;
  const [gy,gm,gd]=iso.split('-').map(Number);
  return g2j(gy,gm,gd);
 }
 function todayJalaliParts(){
  const [gy,gm,gd]=tehranTodayIso().split('-').map(Number);
  return g2j(gy,gm,gd);
 }
 function setInputJalali(el,jy,jm,jd){
  el.value=faDigits(String(jy).padStart(4,'0')+'/'+String(jm).padStart(2,'0')+'/'+String(jd).padStart(2,'0'));
  el.setCustomValidity('');
  el.dispatchEvent(new Event('input',{bubbles:true}));
  el.dispatchEvent(new Event('change',{bubbles:true}));
 }
 function positionPop(){
  if(!pop||!activeInput)return;
  const isMob=window.innerWidth<=640;
  pop.classList.toggle('jd-mobile',isMob);
  if(isMob){
   if(!backdrop){
    backdrop=document.createElement('div');
    backdrop.className='jd-backdrop';
    backdrop.addEventListener('click',closePop);
    document.body.appendChild(backdrop);
   }
   return;
  }
  if(backdrop){backdrop.remove();backdrop=null}
  const r=activeInput.getBoundingClientRect();
  const pw=pop.offsetWidth||296,ph=pop.offsetHeight||320;
  let left=r.right-pw;
  if(left<12)left=12;
  if(left+pw>window.innerWidth-12)left=Math.max(12,window.innerWidth-pw-12);
  let top=r.bottom+6;
  if(top+ph>window.innerHeight-12&&r.top-ph-6>12)top=r.top-ph-6;
  pop.style.left=left+'px';
  pop.style.top=Math.max(12,top)+'px';
 }
 function renderPop(){
  if(!pop||!activeInput)return;
  const [ty,tm,td]=todayJalaliParts();
  const sel=parseCurrentJalali(activeInput);
  const [g1,m1,d1]=j2g(viewY,viewM,1);
  const firstWd=(new Date(Date.UTC(g1,m1-1,d1)).getUTCDay()+1)%7;
  const daysLen=jalaliMonthLen(viewY,viewM);
  const minY=Math.min(1390,ty-10,viewY-2),maxY=Math.max(1420,ty+10,viewY+2);
  let yOpts='';
  for(let y=minY;y<=maxY;y++)yOpts+='<option value="'+y+'"'+(y===viewY?' selected':'')+'>'+faDigits(y)+'</option>';
  const mOpts=MONTHS.map((nm,i)=>'<option value="'+(i+1)+'"'+(i+1===viewM?' selected':'')+'>'+nm+'</option>').join('');
  let cells='';
  for(let b=0;b<firstWd;b++)cells+='<span></span>';
  for(let d=1;d<=daysLen;d++){
   const isFri=(firstWd+d-1)%7===6;
   const isToday=viewY===ty&&viewM===tm&&d===td;
   const isSel=sel&&sel[0]===viewY&&sel[1]===viewM&&sel[2]===d;
   cells+='<button type="button" class="jd-day'+(isFri?' jd-fri':'')+(isToday?' jd-today':'')+(isSel?' jd-sel':'')+'" data-jd-day="'+d+'">'+faDigits(d)+'</button>';
  }
  const canClear=!activeInput.required;
  pop.innerHTML='<div class="jd-head">'
   +'<button type="button" class="jd-nav" data-jd-prev aria-label="ماه قبل">›</button>'
   +'<select data-jd-month aria-label="ماه">'+mOpts+'</select>'
   +'<select data-jd-year aria-label="سال">'+yOpts+'</select>'
   +'<button type="button" class="jd-nav" data-jd-next aria-label="ماه بعد">‹</button>'
   +'</div>'
   +'<div class="jd-wdays">'+WDAYS.map(w=>'<span>'+w+'</span>').join('')+'</div>'
   +'<div class="jd-days">'+cells+'</div>'
   +'<div class="jd-foot">'
   +'<button type="button" class="jd-today-btn" data-jd-today>امروز</button>'
   +(canClear?'<button type="button" data-jd-clear>پاک کردن</button>':'')
   +'<button type="button" data-jd-close>بستن</button>'
   +'</div>';
  positionPop();
 }
 function openPop(el){
  if(activeInput===el&&pop){positionPop();return}
  activeInput=el;
  const cur=parseCurrentJalali(el)||todayJalaliParts();
  viewY=cur[0];viewM=cur[1];
  if(!pop){
   pop=document.createElement('div');
   pop.className='jd-pop';
   pop.setAttribute('role','dialog');
   pop.setAttribute('aria-label','انتخاب تاریخ شمسی');
   pop.addEventListener('click',ev=>{
    const dayBtn=ev.target.closest('[data-jd-day]');
    if(dayBtn&&activeInput){
     setInputJalali(activeInput,viewY,viewM,Number(dayBtn.dataset.jdDay));
     closePop();return;
    }
    if(ev.target.closest('[data-jd-prev]')){
     viewM--;if(viewM<1){viewM=12;viewY--}renderPop();return;
    }
    if(ev.target.closest('[data-jd-next]')){
     viewM++;if(viewM>12){viewM=1;viewY++}renderPop();return;
    }
    if(ev.target.closest('[data-jd-today]')&&activeInput){
     const [ty,tm,td]=todayJalaliParts();
     setInputJalali(activeInput,ty,tm,td);
     closePop();return;
    }
    if(ev.target.closest('[data-jd-clear]')&&activeInput){
     activeInput.value='';
     activeInput.setCustomValidity('');
     activeInput.dispatchEvent(new Event('input',{bubbles:true}));
     activeInput.dispatchEvent(new Event('change',{bubbles:true}));
     closePop();return;
    }
    if(ev.target.closest('[data-jd-close]')){closePop()}
   });
   pop.addEventListener('change',ev=>{
    if(ev.target.matches('[data-jd-month]')){viewM=Number(ev.target.value);renderPop()}
    if(ev.target.matches('[data-jd-year]')){viewY=Number(ev.target.value);renderPop()}
   });
   document.body.appendChild(pop);
  }
  renderPop();
 }
 function validateJDateInput(el){
  const raw=String(el.value||'').trim();
  if(!raw){el.setCustomValidity('');return true}
  const iso=jalaliToIso(raw);
  if(!iso){
   el.setCustomValidity('تاریخ شمسی معتبر وارد کنید (مثلاً ۱۴۰۵/۰۹/۲۴)');
   return false;
  }
  el.value=isoToJalali(iso);
  el.setCustomValidity('');
  return true;
 }
 document.addEventListener('focusin',e=>{
  if(e.target&&e.target.matches&&e.target.matches('input[data-jdate]'))openPop(e.target);
 });
 document.addEventListener('click',e=>{
  const inp=e.target&&e.target.closest&&e.target.closest('input[data-jdate]');
  if(inp){openPop(inp);return}
  if(pop&&!pop.contains(e.target))closePop();
 });
 document.addEventListener('focusout',e=>{
  if(e.target&&e.target.matches&&e.target.matches('input[data-jdate]'))validateJDateInput(e.target);
 });
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&pop)closePop();
 });
 document.addEventListener('submit',e=>{
  const form=e.target;
  if(!form||!form.querySelectorAll)return;
  const inputs=[...form.querySelectorAll('input[data-jdate]')];
  for(const el of inputs){
   if(!validateJDateInput(el)){
    e.preventDefault();
    e.stopImmediatePropagation();
    el.reportValidity();
    openPop(el);
    return;
   }
  }
  closePop();
 },true);
 window.addEventListener('resize',positionPop);
})();
const page=document.body.dataset.page;
document.addEventListener('input',e=>{const t=e.target;if(!t||t.tagName!=='INPUT'||t.dataset.jdate||t.getAttribute('inputmode')!=='numeric')return;if(['postalCode','phone'].includes(t.name))return;const digits=t.value.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'');if(!digits){t.value='';return}t.value=faDigits(digits.replace(/\B(?=(\d{3})+(?!\d))/g,'٬'))});
if(page==='register'){$('#register-form').addEventListener('submit',async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{const d=await api('/api/register',{method:'POST',body:JSON.stringify(formData(e.target))});msg(d.message,true);e.target.reset()}catch(err){msg(err.message)}finally{b.disabled=false}})}
if(page==='login'){$('#login-form').addEventListener('submit',async e=>{e.preventDefault();const b=e.target.querySelector('button');if(b)b.disabled=true;try{await api('/api/login',{method:'POST',body:JSON.stringify(formData(e.target))});location.href='/app'}catch(err){msg(err.message);if(b)b.disabled=false}})}
if(page==='app'){document.body.classList.add('has-app-shell');
 const root=$('#app-root');
 let account=null,onboarding=null,catalog=null;
 const state={step:1,tradeId:'',tradeLabel:'',answers:{},preview:null,editing:false};
 function nav(active){document.body.classList.add('has-app-shell');
  const setupTab=onboarding?'':'<button class="tab '+(active==='setup'?'active':'')+'" data-nav="setup"><span class="nav-disc">'+icon('settings')+'</span><span class="nav-label">راه‌اندازی کسب‌وکار</span></button>';
  const moreActive=active==='warehouses'||active==='setup'||active==='settings';
  const moreColor=active==='warehouses'?'#0369a1':'#475569';
  const moreSheet='<div class="more-sheet" id="more-sheet" role="dialog" aria-modal="true" aria-label="بخش‌های بیشتر"><div class="more-backdrop" data-close-more></div><div class="more-panel"><h2>بخش‌های بیشتر</h2>'
   +'<button type="button" class="more-item" data-nav="warehouses" style="--nav:#0369a1">'+icon('warehouse')+'<span>انبارها</span></button>'
   +'<button type="button" class="more-item" data-nav="settings" style="--nav:#475569">'+icon('settings')+'<span>تنظیمات کسب‌وکار و سربرگ فاکتور</span></button>'
   +(onboarding?'':'<button type="button" class="more-item" data-nav="setup" style="--nav:#475569">'+icon('settings')+'<span>راه‌اندازی کسب‌وکار</span></button>')
   +'<button type="button" class="more-item danger" id="logout-sheet">'+icon('logOut')+'<span>خروج</span></button></div></div>';
  const item=(key,ic,label)=>'<button class="tab '+(active===key?'active':'')+'" data-nav="'+key+'"><span class="nav-disc">'+icon(ic)+'</span><span class="nav-label">'+label+'</span></button>';
  return '<nav class="app-nav" aria-label="ناوبری اصلی">'
   +item('home','layoutDashboard','خانه')
   +item('inventory','package','کالا و موجودی')
   +item('purchases','truck','خرید')
   +item('sales','receiptText','فروش')
   +item('ai','aiSpark','تحلیل هوشمند')
   +'<button class="tab '+(active==='warehouses'?'active':'')+'" data-nav="warehouses"><span class="nav-disc">'+icon('warehouse')+'</span><span class="nav-label">انبارها</span></button>'
   +setupTab
   +'<button class="tab nav-settings-top '+(active==='settings'?'active':'')+'" data-nav="settings"><span class="nav-disc">'+icon('settings')+'</span><span class="nav-label">تنظیمات</span></button>'
   +'<button class="tab nav-logout" id="logout"><span class="nav-disc">'+icon('logOut')+'</span><span class="nav-label">خروج</span></button>'
   +'<button type="button" class="tab nav-more '+(moreActive?'active':'')+'" data-nav="more" aria-expanded="false" style="--nav:'+moreColor+'"><span class="nav-disc">'+icon('ellipsis')+'</span><span class="nav-label">بیشتر</span></button>'
   +'</nav>'+moreSheet;
 ;const tbEl=document.querySelector('.topbar,header');if(tbEl&&!tbEl.querySelector('#sidebar-toggle-btn')){const tBtn=document.createElement('button');tBtn.type='button';tBtn.id='sidebar-toggle-btn';tBtn.className='sidebar-toggle';tBtn.textContent='منو';tBtn.addEventListener('click',()=>{document.body.classList.toggle('sidebar-collapsed')});tbEl.prepend(tBtn)}}
 function bindNav(){
  $$('[data-nav]').forEach(b=>b.addEventListener('click',()=>{
   const sheet=$('#more-sheet');if(sheet)sheet.classList.remove('open');
   if(b.dataset.nav==='more'){const s=$('#more-sheet');if(s){s.classList.toggle('open');b.setAttribute('aria-expanded',s.classList.contains('open')?'true':'false')}return}
   if(b.dataset.nav==='settings'){salTab='settings';renderSales();return}
   if(b.dataset.nav==='setup')startSetup(true);else if(b.dataset.nav==='inventory')renderInventory();else if(b.dataset.nav==='purchases')renderPurchases();else if(b.dataset.nav==='sales'){if(salTab==='settings')salTab='invoices';renderSales()}else if(b.dataset.nav==='ai')renderAi();else if(b.dataset.nav==='warehouses')renderWarehouses();else renderDashboard()}));
  const lo=$('#logout');if(lo)lo.addEventListener('click',async()=>{try{await api('/api/logout',{method:'POST',body:'{}'})}finally{location.href='/login'}});
  const loSheet=$('#logout-sheet');if(loSheet)loSheet.addEventListener('click',async()=>{try{await api('/api/logout',{method:'POST',body:'{}'})}finally{location.href='/login'}});
  const bd=$('[data-close-more]');if(bd)bd.addEventListener('click',()=>{const s=$('#more-sheet');if(s)s.classList.remove('open')});
  if(document.body&&!isTextInputEl(document.activeElement))document.body.classList.remove('kb-open');
  initWizards();
 }
 function initWizards(){
  $$('form[data-wizard]').forEach(form=>{
   if(form.dataset.wizReady)return;
   form.dataset.wizReady='1';
   const steps=[...form.querySelectorAll('.wiz-step')];
   if(steps.length<2)return;
   const head=form.querySelector('[data-wiz-head]');
   const submitBox=form.querySelector('[data-wiz-submit]');
   const navBox=form.querySelector('[data-wiz-nav]');
   let cur=0;
   function validateStep(idx){
    const fields=[...steps[idx].querySelectorAll('input,select,textarea')];
    for(const f of fields){
     if(!f.disabled&&typeof f.checkValidity==='function'&&!f.checkValidity()){
      f.reportValidity();
      return false;
     }
    }
    return true;
   }
   function show(idx){
    cur=Math.max(0,Math.min(steps.length-1,idx));
    steps.forEach((s,i)=>s.classList.toggle('hidden',i!==cur));
    if(head){
     const pct=Math.round(((cur+1)/steps.length)*100);
     head.innerHTML='<div class="wiz-steps">'+steps.map((s,i)=>'<button type="button" class="wiz-step-btn '+(i===cur?'active':i<cur?'done':'')+'" data-wiz-go="'+i+'"><span class="wiz-num">'+faDigits(i+1)+'</span><span>'+esc(s.dataset.wizTitle||('مرحله '+faDigits(i+1)))+'</span></button>').join('')+'</div><div class="wiz-track"><div class="wiz-fill" style="width:'+pct+'%"></div></div>';
     [...head.querySelectorAll('[data-wiz-go]')].forEach(b=>b.addEventListener('click',()=>{
      const target=Number(b.dataset.wizGo);
      if(target>cur&&!validateStep(cur))return;
      show(target);
     }));
    }
    if(navBox){
     navBox.innerHTML=(cur>0?'<button type="button" class="button secondary" data-wiz-prev>مرحله قبل</button>':'')
      +(cur<steps.length-1?'<button type="button" class="button" data-wiz-next>مرحله بعد'+icon('arrowLeft')+'</button>':'');
     const prevBtn=navBox.querySelector('[data-wiz-prev]');
     const nextBtn=navBox.querySelector('[data-wiz-next]');
     if(prevBtn)prevBtn.addEventListener('click',()=>show(cur-1));
     if(nextBtn)nextBtn.addEventListener('click',()=>{if(validateStep(cur))show(cur+1)});
    }
    if(submitBox)submitBox.classList.toggle('hidden',cur!==steps.length-1);
   }
   form.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&e.target&&e.target.tagName==='INPUT'&&cur<steps.length-1){
     e.preventDefault();
     if(validateStep(cur))show(cur+1);
    }
   });
   form.addEventListener('submit',e=>{
    if(cur<steps.length-1){
     e.preventDefault();
     e.stopImmediatePropagation();
     if(validateStep(cur))show(cur+1);
     return;
    }
    for(let i=0;i<steps.length;i++){
     const fields=[...steps[i].querySelectorAll('input,select,textarea')];
     for(const f of fields){
      if(!f.disabled&&typeof f.checkValidity==='function'&&!f.checkValidity()){
       e.preventDefault();
       e.stopImmediatePropagation();
       show(i);
       f.reportValidity();
       return;
      }
     }
    }
   },true);
   show(0);
  });
 }

 let aiData=null;

 const faMoney=v=>faDigits(groupFa(v))+' تومان';
 function barChart(title,note,items,format){
  const max=Math.max(0,...items.map(x=>Number(x.value||0)));
  if(!max)return '<div class="ai-chart"><h3>'+esc(title)+'</h3><p class="chart-note">'+esc(note)+'</p><p class="muted" style="text-align:center">هنوز داده‌ای برای این نمودار نیست</p></div>';
  const aria=title+': '+items.map(x=>x.label+' '+(format?format(x.value):faDigits(x.value))).join('، ');
  return '<div class="ai-chart" role="img" aria-label="'+esc(aria)+'"><h3>'+esc(title)+'</h3><p class="chart-note">'+esc(note)+'</p>'
   +items.map(x=>'<div class="bar-row"><span>'+esc(x.label)+'</span><div class="bar-track"><div class="bar-fill '+(x.tone||'muted')+'" style="width:'+(Number(x.value)>0?Math.max(3,Math.round(Number(x.value)/max*100)):0)+'%"></div></div><span class="bar-value">'+esc(format?format(x.value):faDigits(x.value))+'</span></div>').join('')+'</div>';
 }
 function trendChart(title,note,items,inLabel,outLabel){
  const max=Math.max(0,...items.flatMap(x=>[Number(x.inCount||0),Number(x.outCount||0)]));
  if(!max)return '<div class="ai-chart"><h3>'+esc(title)+'</h3><p class="chart-note">'+esc(note)+'</p><p class="muted" style="text-align:center">در سی روز اخیر داده‌ای ثبت نشده است</p></div>';
  const line=(label,value,cls)=>'<div class="trend-line"><span>'+esc(label)+'</span><div class="bar-track"><div class="bar-fill '+cls+'" style="width:'+(Number(value)>0?Math.max(4,Math.round(Number(value)/max*100)):0)+'%"></div></div><span class="bar-value">'+faDigits(value)+'</span></div>';
  const aria=title+': '+items.map(x=>x.label+' '+inLabel+' '+faDigits(x.inCount)+' '+outLabel+' '+faDigits(x.outCount)).join('، ');
  return '<div class="ai-chart" role="img" aria-label="'+esc(aria)+'"><h3>'+esc(title)+'</h3><p class="chart-note">'+esc(note)+'</p>'
   +items.map(x=>'<div class="trend-row"><span>'+esc(x.label)+'</span><div class="trend-bars">'+line(inLabel,x.inCount,'trend-in')+line(outLabel,x.outCount,'trend-out')+'</div></div>').join('')+'</div>';
 }

 function seriesChart(ts){
  if(!ts||!ts.daily||!ts.activeDays)return '<div class="ai-chart"><h3>روند حرکت در سی روز اخیر</h3><p class="chart-note">ستون یعنی حرکت هر روز و خط یعنی میانگین هفت روزه</p><p class="muted" style="text-align:center">هنوز حرکت روزانه کافی برای روند نیست</p></div>';
  const W=300,H=110,pad=8,max=Math.max(1,...ts.daily,...ts.rolling7);
  const x=i=>pad+i*(W-2*pad)/29, y=v=>H-pad-(Number(v)/max)*(H-2*pad-8);
  const bars=ts.daily.map((v,i)=>'<rect x="'+(x(i)-3).toFixed(1)+'" y="'+y(v).toFixed(1)+'" width="6" height="'+Math.max(0,H-pad-y(v)).toFixed(1)+'" rx="2" fill="#b9a7ec"></rect>').join('');
  const line=ts.rolling7.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)).join(' ');
  const fit=ts.r2===null||ts.r2===undefined?'برای گفتن روند قطعی هنوز روز فعال کافی نیست':'کیفیت روند '+faDigits(String(ts.r2).replace('.', '٫'))+' از یک است و '+esc(ts.fitLabel);
  return '<div class="ai-chart" role="img" aria-label="روند حرکت سی روز اخیر، جهت '+esc(ts.direction)+'"><h3>روند حرکت در سی روز اخیر</h3><p class="chart-note">ستون یعنی حرکت هر روز و خط بنفش یعنی میانگین هفت روزه تا بالا و پایین روزانه گمراه نکند</p>'
   +'<svg viewBox="0 0 '+W+' '+H+'" width="100%" height="110" aria-hidden="true" style="direction:ltr">'+bars+'<path d="'+line+'" fill="none" stroke="#6d28d9" stroke-width="2.5" stroke-linejoin="round"></path></svg>'
   +'<div class="meta"><span>سی روز پیش</span><span>جهت: '+esc(ts.direction)+'</span><span>امروز</span></div>'
   +'<p class="muted" style="text-align:center">میانگین هفت روز اخیر '+faDigits(ts.last7Avg)+' حرکت در روز و هفت روز پیش از آن '+faDigits(ts.prev7Avg)+' بوده است؛ '+fit+'</p></div>';
 }
 function insightsHtml(ins){
  if(!ins)return '';
  return '<p class="ai-headline '+esc(ins.priority)+'">'+esc(ins.headline)+'</p>'
   +(ins.findings&&ins.findings.length?'<div class="ai-findings">'+ins.findings.map(f=>'<div class="ai-finding '+esc(f.level)+'"><b>'+esc(f.title)+'</b><p>'+esc(f.detail)+'</p></div>').join('')+'</div>':'')
   +(ins.actions&&ins.actions.length?'<h3 class="ai-section-title">کارهایی که اول باید انجام شود</h3><ol class="ai-actions">'+ins.actions.map((a,i)=>'<li><span class="ai-step">'+faDigits(i+1)+'</span><span><b>'+esc(a.horizon)+': '+esc(a.title)+'</b><br><span class="muted">'+esc(a.why)+'</span></span></li>').join('')+'</ol>':'')
   +(ins.watch&&ins.watch.length?ins.watch.map(w=>'<p class="muted" style="text-align:center">'+esc(w)+'</p>').join(''):'');
 }
 function analysisTextHtml(a){
  if(!a)return '<p class="muted" style="text-align:center">هنوز تفسیر هوش مصنوعی ساخته نشده است؛ نمودارها و اولویت‌های بالا از داده واقعی سامانه محاسبه شده‌اند</p>';
  return '<div class="ai-status"><span class="pill '+(a.source==='ai'?'ok':'warn')+'">'+(a.source==='ai'?'تفسیر هوش مصنوعی':'تحلیل داخلی قطعی')+'</span><span class="pill">آخرین تحلیل: '+esc(faDate(a.createdAt))+'</span></div>'
   +'<p class="ai-summary">'+esc(a.summary)+'</p>'
   +(a.recommendations.length?'<ol class="ai-actions">'+a.recommendations.map((x,i)=>'<li><span class="ai-step">'+faDigits(i+1)+'</span><span>'+esc(x)+'</span></li>').join('')+'</ol>':'');
 }
 function aiCardHtml(d,full){
  const head='<div class="ai-head"><span class="ai-badge">'+icon('aiSpark')+'</span><span><h2>تحلیل هوشمند</h2><span class="muted">نمودار ساده و تصمیم روشن از موجودی، خرید و پرداخت شما</span></span></div>';
  if(!d)return '<section class="ai-card">'+head+'<p class="muted" style="text-align:center">در حال دریافت شاخص‌های تحلیل…</p></section>';
  const m=d.metrics,st=d.settings,u=d.usage,a=d.analysis;
  let body='';
  if(!st.enabled)body='<p class="message error">این ماژول برای حساب شما فعال نیست و در بسته فعلی شما گنجانده نشده است</p><p class="muted" style="text-align:center">برای فعال‌سازی با مدیر سامانه هماهنگ کنید</p>';
  else{
   const ch=m.charts||{};
   const catItems=(ch.categoryCounts||[]).map((x,i)=>({label:(m.chartLabels&&m.chartLabels.categories[i])||x.label,value:x.value,tone:'info'}));
   const whItems=(ch.warehouseStocked||[]).map((x,i)=>({label:(m.chartLabels&&m.chartLabels.warehouses[i])||x.label,value:x.value,tone:'good'}));
   body=insightsHtml(m.insights)
    +'<div class="ai-charts">'
    +barChart('وضعیت قفسه','از هر کالا چقدر سالم، کم یا تمام‌شده است',ch.inventoryHealth||[])
    +trendChart('حرکت انبار در سی روز اخیر','ورود یعنی کالا به انبار آمده و خروج یعنی از انبار کم شده است',ch.movementTrend30d||m.movementTrend30d||[],'ورود','خروج')
    +(full?seriesChart(m.movementTimeSeries)+barChart('پرداخت‌های پیش رو','مانده خرید باز بر اساس زمان سررسید',ch.payableTimeline||[],faMoney)
      +barChart('کالا در هر دسته','تعداد کالای فعال هر دسته',catItems)
      +barChart('کالای موجود در هر انبار','تعداد کالایی که در هر انبار موجودی دارد',whItems):'')
    +'</div>'
    +(full?'':'<p class="muted" style="text-align:center">نمودار پرداخت، دسته و انبار در بخش کامل تحلیل هست</p>')
    +'<h3 class="ai-section-title">تفسیر و تصمیم</h3>'+analysisTextHtml(a);
   if(!d.serviceAvailable)body+='<p style="text-align:center"><span class="pill warn">سرویس هوش مصنوعی فعلاً در دسترس نیست و تحلیل داخلی قطعی جای آن را می‌گیرد</span></p>';
   body+='<div class="actions"><button class="button" id="ai-generate">'+icon('aiSpark')+(a?'به‌روزرسانی تحلیل':'ساخت تحلیل هوشمند')+'</button>'+(full?'':'<button class="button secondary" id="ai-open">باز کردن بخش تحلیل</button>')+'</div>'
    +'<p class="muted" style="text-align:center">سهمیه امروز: '+faDigits(u.requestsToday)+' از '+faDigits(st.dailyQuota)+' و این ماه: '+faDigits(u.requestsMonth)+' از '+faDigits(st.monthlyQuota)+'</p><p id="ai-message" class="message" role="status"></p>';
  }
  if(full)body+='<details class="panel"><summary>عددهای قطعی مبنای تحلیل</summary><div class="meta"><span>کالای فعال '+faDigits(m.activeProducts)+'</span><span>انبار فعال '+faDigits(m.activeWarehouses)+'</span><span>دسته فعال '+faDigits(m.activeCategories)+'</span><span>حرکت سی روز اخیر '+faDigits(m.movements30d)+'</span><span>خرید نهایی سی روز اخیر '+faDigits(m.purchases30d)+'</span><span>تأمین‌کننده فعال '+faDigits(m.activeSuppliers)+'</span><span>پیش‌نویس خرید '+faDigits(m.draftPurchases)+'</span><span>پرداخت سی روز اخیر '+faDigits(m.payments30d)+'</span><span>برگشت خرید نهایی '+faDigits(m.finalizedReturns)+'</span></div><p class="muted" style="text-align:center">عددها و نمودارها از داده واقعی سامانه محاسبه می‌شوند و مدل فقط آن‌ها را تفسیر می‌کند؛ نام اشخاص، کالا، دسته، انبار و تأمین‌کننده برای مدل فرستاده نمی‌شود</p></details>';
  return '<section class="ai-card" aria-label="ماژول تحلیل هوشمند">'+head+body+'</section>';
 }
 function bindAiCard(full){
  const open=$('#ai-open');if(open)open.addEventListener('click',()=>renderAi());
  const btn=$('#ai-generate');if(!btn)return;
  btn.addEventListener('click',async()=>{
   btn.disabled=true;btn.textContent='در حال ساخت تحلیل…';
   try{const d=await api('/api/ai/analysis',{method:'POST',body:JSON.stringify({refresh:true})});aiData=d;
    const box=$('#ai-card-box');if(box){box.innerHTML=aiCardHtml(aiData,full);bindAiCard(full);const m=$('#ai-message');if(m){m.textContent=d.message;m.className='message ok'}}
   }catch(e){btn.disabled=false;btn.innerHTML=icon('aiSpark')+'تلاش دوباره برای تحلیل';const m=$('#ai-message');if(m){m.textContent=e.code==='ai_quota_exceeded'?'سهمیه تحلیل این دوره تمام شده است و تحلیل قبلی همچنان در دسترس است':e.message;m.className='message error'}}
  });
 }
 async function renderAi(){
  root.innerHTML='<section class="card">'+nav('ai')+'<p class="message">در حال دریافت تحلیل هوشمند…</p></section>';bindNav();
  try{aiData=await api('/api/ai/overview');
   root.innerHTML='<section class="card section-ai">'+nav('ai')+'<div id="ai-card-box">'+aiCardHtml(aiData,true)+'</div></section>';bindNav();bindAiCard(true);
  }catch(e){root.innerHTML='<section class="card">'+nav('ai')+'<p class="message error">'+esc(e.message)+'</p></section>';bindNav()}
 }
 async function renderDashboard(){
  const a=account,o=onboarding;
  root.innerHTML='<section class="card section-home">'+nav('home')+'<p class="message">در حال آماده‌سازی خانه…</p></section>';bindNav();
  const [invRes,salRes]=await Promise.allSettled([
   o?loadInv():Promise.resolve(null),
   api('/api/sales/bootstrap')
  ]);
  const s=o&&invRes.status==='fulfilled'&&inv?inv.summary:null;
  const ss=salRes.status==='fulfilled'&&salRes.value?salRes.value.summary:null;
  const alerts=[];
  if(s&&s.lowStockCount>0){
   const previewRows=(s.lowStock||[]).slice(0,5).map(p=>'<div class="home-low-row"><span>'+esc(p.name)+'</span><b class="low">'+qtyFa(p.totalQtyMilli)+' '+esc(p.unitName)+'</b></div>').join('');
   alerts.push('<div class="item" style="border-color:#fde68a;background:#fffbeb;margin:0"><button type="button" class="home-alert-btn warn" id="home-alert-low" style="border:0;padding:0;background:transparent"><span>'+icon('triangleAlert')+' <b>'+faDigits(s.lowStockCount)+' کالای کم‌موجود</b></span><span class="pill warn">مشاهده در کالاها</span></button>'+ (previewRows?'<div class="home-low-list">'+previewRows+'</div>':'') +'</div>');
  }
  if(ss&&ss.pendingCheques>0){
   alerts.push('<button type="button" class="home-alert-btn warn" id="home-alert-cheques"><span>'+icon('clipboardList')+' چک در انتظار وصول</span><b>'+faDigits(ss.pendingCheques)+' فقره — '+moneyFa(ss.pendingChequesTotalToman)+'</b></button>');
  }
  if(ss&&ss.openSalesInvoices>0){
   alerts.push('<button type="button" class="home-alert-btn" id="home-alert-invoices"><span>'+icon('receiptText')+' فاکتور فروش باز</span><b>'+faDigits(ss.openSalesInvoices)+' مورد — '+moneyFa(ss.openSalesToman)+'</b></button>');
  }
  if(ss&&ss.customerBalanceToman!==0){
   alerts.push('<button type="button" class="home-alert-btn '+(ss.customerBalanceToman>0?'bad':'')+'" id="home-alert-customers"><span>'+icon('users')+' مانده مشتریان</span><b>'+(ss.customerBalanceToman>0?'<span class="balance-payable">'+moneyFa(ss.customerBalanceToman)+'</span>':'<span class="balance-credit">طلب مشتری '+moneyFa(Math.abs(ss.customerBalanceToman))+'</span>')+'</b></button>');
  }
  const alertsHtml=alerts.length
   ?'<div class="home-alerts">'+alerts.join('')+'</div>'
   :'<p style="text-align:center;margin:14px 0"><span class="pill ok">همه‌چیز مرتب است؛ هشدار فوری ندارید</span></p>';
  root.innerHTML='<section class="card section-home">'+nav('home')
   +'<div class="hero-icon">'+icon('warehouse')+'</div><h1>'+esc(a.businessName)+'</h1>'
   +'<div class="home-meta"><span class="pill">'+esc(o?o.tradeLabel:'راه‌اندازی نشده')+'</span><span class="pill">'+esc(a.accessLabel)+' تا '+esc(faDate(a.accessUntil))+'</span><span class="pill">مالک: '+esc(a.ownerName)+'</span></div>'
   +'<div class="home-quick">'
   +'<button type="button" class="button" id="home-quick-sale">'+icon('receiptText')+'فاکتور فروش جدید</button>'
   +'<button type="button" class="button secondary" id="home-quick-product">'+icon('plus')+'افزودن کالا</button>'
   +'<button type="button" class="button secondary" id="home-quick-purchase">'+icon('truck')+'ثبت خرید</button>'
   +'<button type="button" class="button secondary" id="home-quick-ai">'+icon('aiSpark')+'تحلیل هوشمند</button>'
   +'</div>'
   +alertsHtml
   +(o?'<details class="panel"><summary>'+icon('settings')+' مشخصات و راه‌اندازی کسب‌وکار</summary><ul class="preview-list">'+o.preview.map(x=>'<li>'+icon('check')+'<span>'+esc(x)+'</span></li>').join('')+'</ul><div class="actions"><button class="button secondary" id="edit-setup">'+icon('pencil')+'تغییر راه‌اندازی</button></div></details>':'')
   +'</section>';
  bindNav();
  const qs=$('#home-quick-sale');if(qs)qs.addEventListener('click',()=>{salTab='invoices';saleFormOpen=true;editingSale=null;renderSales()});
  const qp=$('#home-quick-product');if(qp)qp.addEventListener('click',()=>{invTab='products';invFormOpen=true;editingProduct=null;renderInventory()});
  const qpur=$('#home-quick-purchase');if(qpur)qpur.addEventListener('click',()=>{purTab='invoices';purFormOpen=true;editingInvoice=null;renderPurchases()});
  const qai=$('#home-quick-ai');if(qai)qai.addEventListener('click',()=>renderAi());
  const al=$('#home-alert-low');if(al)al.addEventListener('click',()=>{invTab='products';invFilter.lowStock=true;renderInventory()});
  const ac=$('#home-alert-cheques');if(ac)ac.addEventListener('click',()=>{salTab='cheques';renderSales()});
  const ai=$('#home-alert-invoices');if(ai)ai.addEventListener('click',()=>{salTab='invoices';renderSales()});
  const acu=$('#home-alert-customers');if(acu)acu.addEventListener('click',()=>{salTab='customers';renderSales()});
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
 let inv=null, invProducts=[], editingProduct=null, editingCategory=null, editingUnit=null, editingWarehouse=null, productRequestId='';
 const invFilter={q:'',categoryId:'',warehouseId:'',status:'',lowStock:false};
 const qtyFa=m=>faDigits(String(m/1000).replace(/\.?0+$/,'')||'0');
 const statusFa=s=>({active:'فعال',paused:'متوقف',archived:'بایگانی'})[s]||s;
 const movementFa=t=>({opening:'موجودی اول دوره',adjustment_in:'اصلاح افزایشی',adjustment_out:'اصلاح کاهشی',transfer_in:'انتقال ورودی',transfer_out:'انتقال خروجی',purchase_in:'رسید خرید',purchase_return_out:'برگشت خرید',purchase_cancel_out:'لغو فاکتور خرید'})[t]||t;
 async function loadInv(){inv=await api('/api/inventory/bootstrap');return inv}
 function warehouseOptions(selected,activeOnly){return inv.warehouses.filter(w=>!activeOnly||w.status==='active').map(w=>'<option value="'+esc(w.id)+'"'+(w.id===selected?' selected':'')+'>'+esc(w.name)+(w.isDefault?' (پیش‌فرض)':'')+' - '+statusFa(w.status)+'</option>').join('')}
 function categoryOptions(selected){return '<option value="">بدون دسته</option>'+inv.categories.map(c=>'<option value="'+esc(c.id)+'"'+(c.id===selected?' selected':'')+'>'+esc(c.name)+' - '+statusFa(c.status)+'</option>').join('')}
 function unitOptions(selected){return inv.units.map(u=>'<option value="'+esc(u.id)+'"'+(u.id===selected?' selected':'')+'>'+esc(u.name)+(u.symbol?' ('+esc(u.symbol)+')':'')+' - '+statusFa(u.status)+'</option>').join('')}
 function recentHtml(items){
  if(!items||!items.length)return '<p class="muted" style="text-align:center">هنوز حرکت موجودی ثبت نشده است</p>';
  return '<div>'+items.map(m=>'<article class="item"><h3>'+esc(m.productName)+'</h3><div class="meta"><span>'+esc(movementFa(m.type))+'</span><span>'+esc(m.warehouseName)+'</span><span>'+(m.qtyDeltaMilli>0?'+':'-')+qtyFa(Math.abs(m.qtyDeltaMilli))+' '+esc(m.unitName)+'</span><span>موجودی پس از ثبت: '+qtyFa(m.balanceAfterMilli)+'</span><span>'+esc(faDate(m.createdAt))+'</span></div><p style="text-align:center">'+esc(m.reason)+'</p></article>').join('')+'</div>';
 }
 let activeScanStop=null;
 function stopActiveScan(){if(activeScanStop){const fn=activeScanStop;activeScanStop=null;fn()}}
 function beepScanOk(){
  try{if(navigator.vibrate)navigator.vibrate(55)}catch{}
  try{
   const AC=window.AudioContext||window.webkitAudioContext;
   if(!AC)return;
   const c=new AC();const o=c.createOscillator();const g=c.createGain();
   o.type='sine';o.frequency.value=1046;g.gain.value=0.07;o.connect(g);g.connect(c.destination);
   o.start();setTimeout(()=>{try{o.stop();c.close()}catch{}},95);
  }catch{}
 }
 function normalizeScanCode(v){
  return String(v||'').replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1728)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).trim().toLowerCase();
 }
 function findProductByScan(products,rawCode){
  const norm=normalizeScanCode(rawCode);
  if(!norm)return {product:null,inactive:null};
  const list=Array.isArray(products)?products:[];
  const byBarcode=list.find(p=>p.status==='active'&&normalizeScanCode(p.barcode)===norm);
  if(byBarcode)return {product:byBarcode,inactive:null};
  const byCode=list.find(p=>p.status==='active'&&normalizeScanCode(p.code)===norm);
  if(byCode)return {product:byCode,inactive:null};
  const inactive=list.find(p=>p.status!=='active'&&(normalizeScanCode(p.barcode)===norm||normalizeScanCode(p.code)===norm))||null;
  return {product:null,inactive};
 }
 async function openBarcodeScanner(opts){
  const box=$(opts.boxSelector);if(!box)return;
  stopActiveScan();
  if(!('BarcodeDetector' in window)||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
   box.innerHTML='<p class="message error">اسکن دوربین در این مرورگر در دسترس نیست و بارکد را دستی وارد کنید یا با بارکدخوان بزنید</p>';
   return;
  }
  let stream=null;let stopped=false;let lastCode="";let lastAt=0;
  const cleanup=()=>{
   if(stopped)return;stopped=true;
   if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
   if(activeScanStop===cleanup)activeScanStop=null;
  };
  activeScanStop=cleanup;
  try{
   stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}});
   if(stopped){cleanup();return}
   box.innerHTML='<div class="scan-card"><video class="scan-video" autoplay playsinline muted></video><div class="scan-bar"><span>'+(opts.continuous?'اسکن پیوسته فعال است؛ بارکدها را یکی‌یکی جلوی دوربین بگیرید':'بارکد را جلوی دوربین بگیرید')+'</span><button type="button" class="button danger small" data-stop-scan>بستن دوربین</button></div><div class="scan-feedback" data-scan-feedback></div></div>';
   const video=box.querySelector('video');
   const fb=box.querySelector('[data-scan-feedback]');
   const stopBtn=box.querySelector('[data-stop-scan]');
   if(stopBtn)stopBtn.addEventListener('click',()=>{cleanup();box.innerHTML=''});
   video.srcObject=stream;await video.play();
   const detector=new BarcodeDetector();
   const maxLoops=opts.continuous?3600:140;
   for(let i=0;i<maxLoops&&!stopped;i++){
    if(!document.body.contains(video))break;
    try{
     const codes=await detector.detect(video);
     if(codes.length&&codes[0].rawValue){
      const raw=String(codes[0].rawValue).trim();
      const nowTs=Date.now();
      if(!opts.continuous||raw!==lastCode||(nowTs-lastAt)>1600){
       lastCode=raw;lastAt=nowTs;
       const res=opts.onCode?opts.onCode(raw):{ok:true,text:"بارکد خوانده شد"};
       if(res&&res.ok)beepScanOk();
       if(opts.continuous){
        if(fb)fb.innerHTML='<p class="message '+(res&&res.ok?'ok':'error')+'" style="margin:0">'+esc(res&&res.text?res.text:raw)+'</p>';
       }else{
        cleanup();
        box.innerHTML='<p class="message '+(res&&res.ok?'ok':'error')+'">'+esc(res&&res.text?res.text:'بارکد خوانده شد')+'</p>';
        return;
       }
      }
     }
    }catch{}
    await new Promise(r=>setTimeout(r,220));
   }
  }catch(e){if(box)box.innerHTML='<p class="message error">دوربین باز نشد و بارکد را دستی وارد کنید (دسترسی دوربین مرورگر را بررسی کنید)</p>'}
  finally{cleanup()}
 }
 async function scanBarcode(inputId){
  const input=document.getElementById(inputId);
  await openBarcodeScanner({boxSelector:'#scan-box',continuous:false,onCode:raw=>{
   if(input){input.value=raw;input.dispatchEvent(new Event('input',{bubbles:true}))}
   return {ok:true,text:'بارکد «'+raw+'» خوانده شد'};
  }});
 }
 function productFormHtml(){
  const p=editingProduct||{};
  const attrs=p.attributes||{};
  const activeWarehouses=inv.warehouses.filter(w=>w.status==='active');
  const defaultWarehouse=(activeWarehouses.find(w=>w.isDefault)||activeWarehouses[0]||{}).id||'';
  const stockBox=editingProduct
   ? '<section class="stock-box"><h3>'+icon('package')+' تعداد موجودی فعلی این کالا</h3><p class="stock-total">موجودی کل: '+qtyFa(p.totalQtyMilli)+' '+esc(p.unitName)+'</p>'
     +'<div class="stock-list">'+(p.stock&&p.stock.length?p.stock.map(x=>'<div><span>'+esc(x.warehouseName)+'</span><b>'+qtyFa(x.qtyMilli)+' '+esc(p.unitName)+'</b></div>').join(''):'<div><span>در هیچ انباری موجودی ثبت نشده است</span><b>'+faDigits(0)+' '+esc(p.unitName)+'</b></div>')+'</div>'
     +'<p class="muted" style="text-align:center">تغییر تعداد فقط با اصلاح موجودی و دلیل ثبت می‌شود تا سابقه آن در دفتر موجودی و ممیزی بماند</p><div class="form-grid">'
     +'<label>انبار اصلاح موجودی<select name="adjustmentWarehouseId">'+warehouseOptions(defaultWarehouse,true)+'</select></label>'
     +'<label>جهت اصلاح<select name="adjustmentDirection"><option value="in">افزایش موجودی</option><option value="out">کاهش موجودی</option></select></label>'
     +'<label>مقدار اصلاح موجودی<input name="adjustmentQuantity" inputmode="decimal" placeholder="اگر تغییری نیست خالی بماند"></label>'
     +'<label>دلیل اصلاح موجودی<input name="adjustmentReason" maxlength="300" placeholder="مثلاً شمارش انبار"></label></div></section>'
   : '<section class="stock-box"><h3>'+icon('package')+' تعداد موجودی فعلی</h3><div class="form-grid">'
     +'<label>چقدر از این کالا دارید؟<input name="openingQuantity" inputmode="decimal" placeholder="مثلاً ۱۰" value="0"></label>'
     +'<label>این موجودی در کدام انبار است؟<select name="openingWarehouseId" required>'+warehouseOptions(defaultWarehouse,true)+'</select></label></div>'
     +'<p class="muted" style="text-align:center">اگر هنوز موجودی ندارید صفر بماند و اگر عددی بنویسید همان لحظه در دفتر موجودی همان انبار ثبت می‌شود</p></section>';
  return '<details class="panel" id="product-panel" '+(editingProduct||invFormOpen?'open':'')+'><summary>'+icon(editingProduct?'pencil':'plus')+' '+(editingProduct?'ویرایش کالا و موجودی':'افزودن کالا و موجودی')+'</summary>'
  +'<form id="product-form" class="form" data-wizard="3" style="margin-top:14px"><div class="wiz-head" data-wiz-head></div>'
  +'<div class="wiz-step" data-wiz-title="مشخصات اصلی"><div class="form-grid">'
  +'<label>نام کالا<input name="name" required maxlength="160" value="'+esc(p.name||'')+'"></label>'
  +'<label>دسته کالا<select id="product-category" name="categoryId">'+categoryOptions(p.categoryId||'')+'</select></label>'
  +'<label>واحد<select name="unitId" required>'+unitOptions(p.unitId||'')+'</select></label>'
  +'</div><div class="quick-category"><label>دسته تازه‌ای لازم دارید؟ نام آن را اینجا بنویسید<input id="quick-category-name" maxlength="100" placeholder="مثلاً لنت و ترمز"></label><button class="button secondary" type="button" id="quick-add-category">'+icon('plus')+'افزودن دسته و انتخاب آن</button></div><p id="quick-category-message" class="message" role="status"></p></div>'
  +'<div class="wiz-step hidden" data-wiz-title="موجودی و قیمت">'+stockBox+'<div class="form-grid">'
  +'<label>قیمت خرید به تومان<input name="purchasePriceToman" inputmode="numeric" value="'+esc(p.purchasePriceToman??'')+'"></label>'
  +'<label>قیمت فروش به تومان<input name="salePriceToman" inputmode="numeric" value="'+esc(p.salePriceToman??'')+'"></label>'
  +'<label>حد هشدار کمبود<input name="lowStockThreshold" inputmode="decimal" value="'+esc(editingProduct?String(p.lowStockThresholdMilli/1000):'0')+'"></label>'
  +'</div></div>'
  +'<div class="wiz-step hidden" data-wiz-title="کد، بارکد و جزئیات"><div class="form-grid">'
  +'<label>کد کالا<input name="code" maxlength="64" value="'+esc(p.code||'')+'"></label>'
  +'<label>بارکد<input id="product-barcode" name="barcode" maxlength="64" inputmode="numeric" value="'+esc(p.barcode||'')+'"></label>'
  +inv.fields.map(f=>'<label>'+esc(f.label)+'<input name="attr_'+esc(f.key)+'" type="'+(f.type==='date'?'date':'text')+'" maxlength="200" value="'+esc(attrs[f.key]||'')+'"></label>').join('')
  +'</div><div class="actions" style="margin:6px 0"><button class="button secondary" type="button" id="scan-product-barcode">'+icon('barcode')+'اسکن بارکد با دوربین</button></div><div id="scan-box"></div>'
  +'<label>توضیح<textarea name="description" maxlength="500" rows="2">'+esc(p.description||'')+'</textarea></label></div>'
  +'<div class="wiz-nav" data-wiz-nav></div><div class="actions" data-wiz-submit>'
  +'<button class="button" type="submit">'+icon('check')+(editingProduct?'ثبت ویرایش کالا':'ثبت کالا و موجودی')+'</button></div>'
  +(editingProduct?'<div class="actions" style="margin-top:4px"><button class="button secondary" type="button" id="cancel-edit-product">لغو ویرایش</button></div>':'')+'</form></details>';
 }
 let invTab='products',invFormOpen=false;
 function managementHtml(){
  const categoryList=inv.categories.length?inv.categories.map(x=>'<article class="item"><h3>'+esc(x.name)+' <span class="pill '+(x.status==='active'?'ok':'warn')+'">'+statusFa(x.status)+'</span></h3><div class="meta"><span>کالای این دسته: '+faDigits(x.productCount||0)+'</span><span>کالای فعال: '+faDigits(x.activeProductCount||0)+'</span>'+(x.description?'<span>'+esc(x.description)+'</span>':'')+'</div><div class="item-actions"><button class="button secondary small" data-edit-category="'+esc(x.id)+'">ویرایش دسته</button>'
   +(x.status==='active'?'<button class="button danger small" data-status-category="'+esc(x.id)+'" data-next="archived">بایگانی دسته</button>':'<button class="button small" data-status-category="'+esc(x.id)+'" data-next="active">فعال‌سازی دوباره</button>')+'</div></article>').join(''):'<p class="message">هنوز دسته‌ای نساخته‌اید و از فرم بالا یا همین بخش می‌توانید نخستین دسته را اضافه کنید</p>';
  const unitList=inv.units.length?inv.units.map(x=>'<article class="item"><h3>'+esc(x.name)+' <span class="pill '+(x.status==='active'?'ok':'warn')+'">'+statusFa(x.status)+'</span></h3><div class="item-actions"><button class="button secondary small" data-edit-unit="'+esc(x.id)+'">ویرایش واحد</button>'
   +(x.status==='active'?'<button class="button danger small" data-status-unit="'+esc(x.id)+'" data-next="archived">بایگانی واحد</button>':'<button class="button small" data-status-unit="'+esc(x.id)+'" data-next="active">فعال‌سازی دوباره</button>')+'</div></article>').join(''):'<p>موردی نیست</p>';
  return '<details class="panel" id="category-panel" open><summary>'+icon('layers')+' مدیریت دسته‌های کالا</summary>'
  +'<p class="muted" style="text-align:center">دسته‌هایی که اینجا می‌سازید همان لحظه در فهرست کشویی دسته کالا دیده می‌شوند</p>'
  +'<form id="category-form" class="form"><div class="form-grid"><label>نام دسته تازه<input name="name" required maxlength="100" value="'+esc(editingCategory?editingCategory.name:'')+'" placeholder="مثلاً لنت و ترمز"></label><label>توضیح دسته<input name="description" maxlength="300" value="'+esc(editingCategory?editingCategory.description||'':'')+'"></label></div><div class="actions"><button class="button">'+icon(editingCategory?'check':'plus')+(editingCategory?'ثبت ویرایش دسته':'افزودن دسته')+'</button>'+(editingCategory?'<button class="button secondary" type="button" id="cancel-edit-category">لغو ویرایش</button>':'')+'</div></form>'+categoryList
  +'<p class="muted" style="text-align:center">دسته حذف نمی‌شود و فقط بایگانی یا دوباره فعال می‌شود تا سابقه کالاها حفظ شود</p></details>'
  +'<details class="panel" '+(editingUnit?'open':'')+'><summary>'+icon('layers')+' واحدهای کالا</summary>'
  +'<form id="unit-form" class="form"><div class="form-grid"><label>نام واحد<input name="name" required maxlength="60" value="'+esc(editingUnit?editingUnit.name:'')+'"></label><label>نماد<input name="symbol" maxlength="20" value="'+esc(editingUnit?editingUnit.symbol||'':'')+'"></label></div><div class="actions"><button class="button small">'+(editingUnit?'ثبت ویرایش واحد':'افزودن واحد')+'</button>'+(editingUnit?'<button class="button secondary small" type="button" id="cancel-edit-unit">لغو ویرایش</button>':'')+'</div></form>'+unitList+'</details>';
 }
 function productCard(p){
  const activeWarehouses=inv.warehouses.filter(w=>w.status==='active');
  const whSelect=warehouseOptions((activeWarehouses.find(w=>w.isDefault)||activeWarehouses[0]||{}).id,true);
  return '<article class="product-card">'
  +(p.hasPhoto?'<img src="/api/inventory/products/'+encodeURIComponent(p.id)+'/photo?v='+faDigits(p.version)+'" alt="عکس '+esc(p.name)+'">':'<div class="product-photo-placeholder">'+icon('package')+'</div>')
  +'<h3>'+esc(p.name)+'</h3><div class="meta"><span class="pill '+(p.status==='active'?'ok':'warn')+'">'+statusFa(p.status)+'</span>'
  +(p.categoryName?'<span>'+esc(p.categoryName)+'</span>':'')+(p.code?'<span>کد '+esc(faDigits(p.code))+'</span>':'')+(p.barcode?'<span>بارکد '+esc(faDigits(p.barcode))+'</span>':'')+'</div>'
  +(Object.keys(p.attributes).length?'<div class="meta">'+inv.fields.filter(f=>p.attributes[f.key]).map(f=>'<span>'+esc(f.label)+': '+esc(faDigits(p.attributes[f.key]))+'</span>').join('')+'</div>':'')
  +'<p><span class="stock-badge '+(Number(p.totalQtyMilli||0)<=0?'bad':p.lowStock?'warn':'ok')+'"><span class="stock-dot"></span>'+(Number(p.totalQtyMilli||0)<=0?'ناموجود':p.lowStock?'کم‌موجود ('+qtyFa(p.totalQtyMilli)+' '+esc(p.unitName)+')':'موجود ('+qtyFa(p.totalQtyMilli)+' '+esc(p.unitName)+')')+'</span></p>'
  +'<div class="stock-list">'+(p.stock.length?p.stock.map(s=>'<div><span>'+esc(s.warehouseName)+'</span><b>'+qtyFa(s.qtyMilli)+' '+esc(p.unitName)+'</b></div>').join(''):'<div><span>هنوز موجودی ثبت نشده است</span><b>'+faDigits(0)+'</b></div>')+'</div>'
  +(p.salePriceToman!==null?'<p class="muted">قیمت فروش: '+moneyFa(p.salePriceToman)+'</p>':'')
  +'<div class="item-actions"><button class="button secondary small" data-edit-product="'+esc(p.id)+'">'+icon('pencil')+'ویرایش</button>'
  +(p.status==='active'?'<button class="button secondary small" data-product-status="'+esc(p.id)+'" data-next="paused">'+icon('pause')+'توقف</button><button class="button danger small" data-product-status="'+esc(p.id)+'" data-next="archived">'+icon('archive')+'بایگانی</button>':'<button class="button small" data-product-status="'+esc(p.id)+'" data-next="active">'+icon('play')+'فعال‌سازی دوباره</button>')
  +'</div>'
  +'<details class="panel inv-ops-panel"><summary>'+icon('arrowLeftRight')+' عملیات موجودی و عکس</summary>'
  +'<details class="panel"><summary>موجودی اول دوره</summary><form class="mini-form" data-opening="'+esc(p.id)+'"><label>انبار<select name="warehouseId">'+whSelect+'</select></label><label>مقدار<input name="quantity" required inputmode="decimal"></label><button class="button small">ثبت موجودی اول دوره</button></form></details>'
  +'<details class="panel"><summary>اصلاح موجودی با دلیل</summary><form class="mini-form" data-adjustment="'+esc(p.id)+'"><label>انبار<select name="warehouseId">'+whSelect+'</select></label><label>جهت<select name="direction"><option value="in">افزایش</option><option value="out">کاهش</option></select></label><label>مقدار<input name="quantity" required inputmode="decimal"></label><label>دلیل اصلاح<input name="reason" required maxlength="300" placeholder="مثلاً شمارش انبار"></label><button class="button small">ثبت اصلاح</button></form></details>'
  +'<details class="panel"><summary>'+icon('arrowLeftRight')+' انتقال بین انبارها</summary><form class="mini-form" data-transfer="'+esc(p.id)+'"><label>از انبار<select name="fromWarehouseId">'+whSelect+'</select></label><label>به انبار<select name="toWarehouseId">'+whSelect+'</select></label><label>مقدار<input name="quantity" required inputmode="decimal"></label><label>دلیل<input name="reason" maxlength="300" placeholder="اختیاری"></label><button class="button small">ثبت انتقال</button></form></details>'
  +'<details class="panel"><summary>'+icon('camera')+' عکس کالا</summary><form class="mini-form" data-photo="'+esc(p.id)+'"><label>انتخاب عکس<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required></label><p class="muted">عکس پیش از ارسال کوچک می‌شود و حداکثر حجم نهایی ۳۰۰ کیلوبایت است</p><button class="button small">ثبت عکس</button></form></details>'
  +'</details></article>';
 }
 async function renderInventory(messageText){
  root.innerHTML='<section class="card">'+nav('inventory')+'<p class="message">در حال دریافت کالا و موجودی…</p></section>';bindNav();
  try{
   await loadInv();
   if(invTab==='products'){
    const params=new URLSearchParams();
    if(invFilter.q)params.set('q',invFilter.q);if(invFilter.categoryId)params.set('categoryId',invFilter.categoryId);
    if(invFilter.warehouseId)params.set('warehouseId',invFilter.warehouseId);if(invFilter.status)params.set('status',invFilter.status);
    if(invFilter.lowStock)params.set('lowStock','1');
    invProducts=(await api('/api/inventory/products?'+params.toString())).items;
   }
   const s=inv.summary;
   const hasAdvFilter=!!(invFilter.categoryId||invFilter.warehouseId||invFilter.status||invFilter.lowStock);
   const invTabsHtml='<div class="inv-tabs" role="tablist" aria-label="بخش‌های کالا و موجودی">'
    +'<button type="button" class="tab '+(invTab==='products'?'active':'')+'" data-inv-tab="products">'+icon('package')+'کالاها ('+faDigits(s.activeProducts)+')</button>'
    +'<button type="button" class="tab '+(invTab==='manage'?'active':'')+'" data-inv-tab="manage">'+icon('layers')+'دسته‌ها و واحدها ('+faDigits(s.activeCategories)+')</button>'
    +'<button type="button" class="tab '+(invTab==='history'?'active':'')+'" data-inv-tab="history">'+icon('history')+'گردش موجودی</button>'
    +'</div>';
   let bodyHtml='';
   if(invTab==='products'){
    bodyHtml='<div class="inv-compact-stats"><div class="stat"><span>کالای فعال</span><b>'+faDigits(s.activeProducts)+'</b></div><div class="stat"><span>کم‌موجود</span><b>'+faDigits(s.lowStockCount)+'</b></div><div class="stat"><span>انبار فعال</span><b>'+faDigits(s.activeWarehouses)+'</b></div><div class="stat"><span>دسته فعال</span><b>'+faDigits(s.activeCategories)+'</b></div></div>'
     +'<form id="inventory-filter"><div class="inv-search-bar"><input id="filter-q" placeholder="جست‌وجوی نام، کد یا بارکد" value="'+esc(invFilter.q)+'"><button class="button small">'+icon('search')+'جست‌وجو</button><button class="button secondary small" type="button" id="scan-search-barcode">'+icon('barcode')+'بارکد</button></div>'
     +'<details class="panel inv-filter-panel" '+(hasAdvFilter?'open':'')+'><summary>فیلترهای پیشرفته'+(hasAdvFilter?' (فعال)':'')+'</summary><div class="toolbar">'
     +'<select id="filter-category">'+categoryOptions(invFilter.categoryId)+'</select>'
     +'<select id="filter-warehouse"><option value="">همه انبارها</option>'+warehouseOptions(invFilter.warehouseId,false)+'</select>'
     +'<select id="filter-status"><option value="">همه وضعیت‌ها</option><option value="active"'+(invFilter.status==='active'?' selected':'')+'>فعال</option><option value="paused"'+(invFilter.status==='paused'?' selected':'')+'>متوقف</option><option value="archived"'+(invFilter.status==='archived'?' selected':'')+'>بایگانی</option></select>'
     +'<label><input type="checkbox" id="filter-low" '+(invFilter.lowStock?'checked':'')+'> فقط کم‌موجود</label>'
     +'</div></details></form><div id="scan-box"></div>'
     +productFormHtml()
     +(invProducts.length?'<div class="product-grid">'+invProducts.map(productCard).join('')+'</div><p class="muted" style="text-align:center;margin-top:12px">کالا حذف نمی‌شود تا سابقه و لاگ موجودی حفظ شود</p>':'<p class="message">کالایی با این جست‌وجو پیدا نشد</p>');
   }else if(invTab==='manage'){
    bodyHtml=managementHtml();
   }else{
    bodyHtml='<h2 style="margin-top:6px">'+icon('history')+' آخرین حرکت‌های موجودی</h2>'+recentHtml(inv.recentMovements);
   }
   root.innerHTML='<section class="card section-inventory">'+nav('inventory')+'<div class="hero-icon">'+icon('package')+'</div><h1>کالا و موجودی</h1>'
   +invTabsHtml
   +'<p id="message" class="message" role="status"></p>'
   +bodyHtml+'</section>';
   bindNav();bindInventory();
   if(messageText)msg(messageText,true);
  }catch(e){root.innerHTML='<section class="card">'+nav('inventory')+'<p class="message error">'+esc(e.message)+'</p></section>';bindNav()}
 }
 async function photoBase64(file){
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,900/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
  for(const quality of [0.85,0.7,0.55,0.4]){
   const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',quality));
   if(blob&&blob.size<=307200){
    const bytes=new Uint8Array(await blob.arrayBuffer());let bin='';
    for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(bin);
   }
  }
  throw new Error('حجم عکس پس از کوچک‌سازی هم بیش از ۳۰۰ کیلوبایت است');
 }
 function bindInventory(){
  $$('[data-inv-tab]').forEach(b=>b.addEventListener('click',()=>{
   const next=b.dataset.invTab;if(next===invTab)return;
   invTab=next;if(next!=='products'){invFormOpen=false;editingProduct=null}
   renderInventory();
  }));
  const flt=$('#inventory-filter');
  if(flt)flt.addEventListener('submit',e=>{e.preventDefault();invFilter.q=$('#filter-q').value.trim();invFilter.categoryId=$('#filter-category').value;invFilter.warehouseId=$('#filter-warehouse').value;invFilter.status=$('#filter-status').value;invFilter.lowStock=$('#filter-low').checked;renderInventory()});
  const scanSearch=$('#scan-search-barcode');if(scanSearch)scanSearch.addEventListener('click',()=>scanBarcode('filter-q'));
  const scanBtn=$('#scan-product-barcode');if(scanBtn)scanBtn.addEventListener('click',()=>scanBarcode('product-barcode'));
  const quickCategory=$('#quick-add-category');
  if(quickCategory)quickCategory.addEventListener('click',async()=>{
   const input=$('#quick-category-name');const name=input.value.trim();const note=$('#quick-category-message');
   if(!name){note.textContent='نام دسته تازه را بنویسید';note.className='message error';input.focus();return}
   quickCategory.disabled=true;
   try{
    const d=await api('/api/inventory/categories',{method:'POST',body:JSON.stringify({name})});
    const item=d.item||{id:d.id,name,status:'active',productCount:0,activeProductCount:0};
    inv.categories.push(item);inv.categories.sort((a,b)=>a.name.localeCompare(b.name,'fa'));
    const select=$('#product-category');select.innerHTML=categoryOptions(item.id);select.value=item.id;
    input.value='';note.textContent='دسته ساخته و برای همین کالا انتخاب شد';note.className='message ok';
   }catch(err){
    const existing=inv.categories.find(c=>c.name.trim()===name);
    if(existing&&existing.status==='active'){const select=$('#product-category');select.value=existing.id;note.textContent='این دسته از قبل وجود داشت و برای همین کالا انتخاب شد';note.className='message ok'}
    else{note.textContent=err.message;note.className='message error'}
   }finally{quickCategory.disabled=false}
  });
  const prodForm=$('#product-form');
  if(prodForm)prodForm.addEventListener('submit',async e=>{
   e.preventDefault();const btn=e.target.querySelector('button[type="submit"]');if(btn)btn.disabled=true;
   const data=formData(e.target);const attributes={};
   inv.fields.forEach(f=>{if(data['attr_'+f.key])attributes[f.key]=data['attr_'+f.key];delete data['attr_'+f.key]});
   const openingWarehouseId=data.openingWarehouseId,openingQuantity=data.openingQuantity;delete data.openingWarehouseId;delete data.openingQuantity;
   const adjustmentWarehouseId=data.adjustmentWarehouseId,adjustmentDirection=data.adjustmentDirection,adjustmentQuantity=data.adjustmentQuantity,adjustmentReason=data.adjustmentReason;
   delete data.adjustmentWarehouseId;delete data.adjustmentDirection;delete data.adjustmentQuantity;delete data.adjustmentReason;
   data.attributes=attributes;if(!data.categoryId)delete data.categoryId;
   try{
    let d;
    if(editingProduct){
     if(adjustmentQuantity&&String(adjustmentQuantity).trim()!=='')data.stockAdjustment={warehouseId:adjustmentWarehouseId,direction:adjustmentDirection,quantity:adjustmentQuantity,reason:adjustmentReason};
     d=await api('/api/inventory/products/'+editingProduct.id,{method:'PUT',body:JSON.stringify(data)});
    }else{
     if(!productRequestId)productRequestId=(crypto.randomUUID?crypto.randomUUID():'req-'+Date.now()+'-'+Math.random().toString(16).slice(2));
     data.clientRequestId=productRequestId;
     if(openingQuantity!==undefined&&String(openingQuantity).trim()!=='')data.openingStock={warehouseId:openingWarehouseId,quantity:openingQuantity};
     d=await api('/api/inventory/products',{method:'POST',body:JSON.stringify(data)});
     productRequestId='';
    }
    editingProduct=null;invFormOpen=false;await renderInventory(d.message);
   }catch(err){msg(err.message);if(btn)btn.disabled=false}
  });
  const cancel=$('#cancel-edit-product');if(cancel)cancel.addEventListener('click',()=>{editingProduct=null;invFormOpen=false;renderInventory()});
  const cancelCategory=$('#cancel-edit-category');if(cancelCategory)cancelCategory.addEventListener('click',()=>{editingCategory=null;renderInventory()});
  const cancelUnit=$('#cancel-edit-unit');if(cancelUnit)cancelUnit.addEventListener('click',()=>{editingUnit=null;renderInventory()});
  $$('[data-edit-product]').forEach(b=>b.addEventListener('click',()=>{editingProduct=invProducts.find(p=>p.id===b.dataset.editProduct);invTab='products';invFormOpen=true;renderInventory().then(()=>{const el=$('#product-panel');if(el)el.scrollIntoView({behavior:'smooth'})})}));
  $$('[data-product-status]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('وضعیت کالا تغییر کند؟ سابقه کالا حفظ می‌شود'))return;b.disabled=true;try{const d=await api('/api/inventory/products/'+b.dataset.productStatus+'/status',{method:'POST',body:JSON.stringify({status:b.dataset.next})});await renderInventory(d.message)}catch(e){msg(e.message);b.disabled=false}}));
  const catForm=$('#category-form');if(catForm)catForm.addEventListener('submit',async e=>{e.preventDefault();const btn=e.target.querySelector('button');if(btn)btn.disabled=true;try{const d=await api('/api/inventory/categories'+(editingCategory?'/'+editingCategory.id:''),{method:editingCategory?'PUT':'POST',body:JSON.stringify(formData(e.target))});editingCategory=null;await renderInventory(d.message)}catch(err){msg(err.message);if(btn)btn.disabled=false}});
  const unitForm=$('#unit-form');if(unitForm)unitForm.addEventListener('submit',async e=>{e.preventDefault();const btn=e.target.querySelector('button');if(btn)btn.disabled=true;try{const d=await api('/api/inventory/units'+(editingUnit?'/'+editingUnit.id:''),{method:editingUnit?'PUT':'POST',body:JSON.stringify(formData(e.target))});editingUnit=null;await renderInventory(d.message)}catch(err){msg(err.message);if(btn)btn.disabled=false}});
  $$('[data-edit-category]').forEach(b=>b.addEventListener('click',()=>{editingCategory=inv.categories.find(x=>x.id===b.dataset.editCategory);invTab='manage';renderInventory()}));
  $$('[data-edit-unit]').forEach(b=>b.addEventListener('click',()=>{editingUnit=inv.units.find(x=>x.id===b.dataset.editUnit);invTab='manage';renderInventory()}));
  $$('[data-status-category]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('وضعیت دسته تغییر کند؟ سابقه آن حفظ می‌شود'))return;b.disabled=true;try{const d=await api('/api/inventory/categories/'+b.dataset.statusCategory+'/status',{method:'POST',body:JSON.stringify({status:b.dataset.next})});await renderInventory(d.message)}catch(e){msg(e.message);b.disabled=false}}));
  $$('[data-status-unit]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('وضعیت واحد تغییر کند؟ سابقه آن حفظ می‌شود'))return;b.disabled=true;try{const d=await api('/api/inventory/units/'+b.dataset.statusUnit+'/status',{method:'POST',body:JSON.stringify({status:b.dataset.next})});await renderInventory(d.message)}catch(e){msg(e.message);b.disabled=false}}));
  $$('form[data-opening]').forEach(f=>f.addEventListener('submit',async e=>{e.preventDefault();const btn=f.querySelector('button');if(btn)btn.disabled=true;try{const d=await api('/api/inventory/products/'+f.dataset.opening+'/opening-stock',{method:'POST',body:JSON.stringify(formData(f))});await renderInventory(d.message)}catch(err){msg(err.message);if(btn)btn.disabled=false}}));
  $$('form[data-adjustment]').forEach(f=>f.addEventListener('submit',async e=>{e.preventDefault();const btn=f.querySelector('button');if(btn)btn.disabled=true;try{const d=await api('/api/inventory/products/'+f.dataset.adjustment+'/adjustment',{method:'POST',body:JSON.stringify(formData(f))});await renderInventory(d.message)}catch(err){msg(err.message);if(btn)btn.disabled=false}}));
  $$('form[data-transfer]').forEach(f=>f.addEventListener('submit',async e=>{e.preventDefault();const btn=f.querySelector('button');if(btn)btn.disabled=true;const data=formData(f);data.productId=f.dataset.transfer;try{const d=await api('/api/inventory/transfers',{method:'POST',body:JSON.stringify(data)});await renderInventory(d.message)}catch(err){msg(err.message);if(btn)btn.disabled=false}}));
  $$('form[data-photo]').forEach(f=>f.addEventListener('submit',async e=>{e.preventDefault();const btn=f.querySelector('button');if(btn)btn.disabled=true;try{const file=f.querySelector('input[type=file]').files[0];if(!file)throw new Error('عکس را انتخاب کنید');const dataBase64=await photoBase64(file);const d=await api('/api/inventory/products/'+f.dataset.photo+'/photo',{method:'POST',body:JSON.stringify({dataBase64,mimeType:'image/jpeg'})});await renderInventory(d.message)}catch(err){msg(err.message);if(btn)btn.disabled=false}}));
 }
 let pur=null,purTab='invoices',purSuppliers=[],purInvoices=[],purPayments=[],purReturns=[];
 let editingSupplier=null,supplierDetail=null,editingCatalog=null;
 let editingInvoice=null,invoiceLines=[{productId:'',quantity:'1',unitPriceToman:'',lineDiscountToman:'0'}];
 let editingReturn=null,returnInvoiceDetail=null,returnLines=[{originalItemId:'',quantity:'1'}];
 let supplierRequestId='',invoiceRequestId='',paymentRequestId='',returnRequestId='';
 const purFilter={q:'',status:'',supplierId:'',balance:''};
 const moneyFa=v=>faDigits(groupFa(v))+' تومان';
 const balanceHtml=v=>v>0?'<span class="balance-payable">بدهی ما '+moneyFa(v)+'</span>':v<0?'<span class="balance-credit">طلب ما '+moneyFa(Math.abs(v))+'</span>':'<span>تسویه</span>';
 const docStatusFa=s=>({draft:'پیش‌نویس',finalized:'نهایی‌شده',cancelled:'لغوشده',active:'فعال',archived:'بایگانی',posted:'ثبت‌شده',reversed:'برگشت‌خورده'})[s]||s;
 const methodFa=s=>({cash:'نقدی',card:'کارت',transfer:'انتقال بانکی',cheque:'چک',other:'سایر'})[s]||s;
 const deliveryFa=s=>({at_supplier:'تحویل در محل تأمین‌کننده',by_supplier:'ارسال توسط تأمین‌کننده',two_way:'تحویل دوطرفه'})[s]||s;
 const todayInput=()=>new Date().toISOString().slice(0,10);
 const newRequestId=()=>crypto.randomUUID?crypto.randomUUID():'req-'+Date.now()+'-'+Math.random().toString(16).slice(2);
 const numInput=v=>Number(String(v??'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^0-9.]/g,''))||0;
 let purFormOpen=false;
 function purAllSuppliers(){return pur&&Array.isArray(pur.suppliers)&&pur.suppliers.length?pur.suppliers:purSuppliers}
 function purSupplierOptions(selected,activeOnly){
  const src=activeOnly?purAllSuppliers().filter(x=>x.status==='active'):purAllSuppliers();
  return src.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===selected?' selected':'')+'>'+esc(x.name)+(!activeOnly&&x.status!=='active'?' - '+docStatusFa(x.status):'')+'</option>').join('');
 }
 function purWarehouseOptions(selected){return pur.warehouses.filter(x=>x.status==='active').map(x=>'<option value="'+esc(x.id)+'"'+(x.id===selected?' selected':'')+'>'+esc(x.name)+(x.isDefault?' (پیش‌فرض)':'')+'</option>').join('')}
 function purProductOptions(selected){return '<option value="">انتخاب کالا</option>'+pur.products.filter(x=>x.status==='active').map(x=>'<option value="'+esc(x.id)+'"'+(x.id===selected?' selected':'')+'>'+esc(x.name)+' (موجودی: '+qtyFa(x.totalQtyMilli)+' '+esc(x.unitName)+')</option>').join('')}
 function updatePurchaseTotals(){
  const form=$('#invoice-form');if(!form)return;
  $$('[data-invoice-line]').forEach(row=>{
   const q=numInput(row.querySelector('[name=quantity]').value),p=numInput(row.querySelector('[name=unitPriceToman]').value),d=numInput(row.querySelector('[name=lineDiscountToman]').value);
   const el=row.querySelector('[data-line-total]');
   if(el)el.textContent='جمع ردیف: '+moneyFa(Math.max(0,Math.round(q*p)-d));
  });
  const t=calcSaleTotals(readInvoiceLines(),form.querySelector('[name=documentDiscountToman]')?.value,form.querySelector('[name=taxPercent]')?.value,form.querySelector('[name=shippingToman]')?.value,form.querySelector('[name=otherChargesToman]')?.value);
  const box=$('#pur-total-bar');if(!box)return;
  const extras=[];
  if(t.lineDisc+t.docDisc>0)extras.push('<div class="sale-total-row"><span>جمع تخفیف</span><b>− '+moneyFa(t.lineDisc+t.docDisc)+'</b></div>');
  if(t.tax>0)extras.push('<div class="sale-total-row"><span>مالیات</span><b>+ '+moneyFa(t.tax)+'</b></div>');
  if(t.ship+t.other>0)extras.push('<div class="sale-total-row"><span>حمل و سایر هزینه‌ها</span><b>+ '+moneyFa(t.ship+t.other)+'</b></div>');
  box.innerHTML=(extras.length?'<div class="sale-total-row"><span>جمع اقلام</span><b>'+moneyFa(t.sub)+'</b></div>'+extras.join(''):'')+'<div class="sale-total-grand"><span>مبلغ نهایی فاکتور خرید</span><b>'+moneyFa(t.grand)+'</b></div>';
 }
 function invoiceLineRows(){
  return invoiceLines.map((l,i)=>'<div class="sale-line-card" data-invoice-line="'+i+'">'
   +'<label>کالا<select name="productId" required>'+purProductOptions(l.productId)+'</select></label>'
   +'<div class="sale-line-pair"><label>تعداد / مقدار<div class="qty-stepper"><button type="button" data-pur-qty-step="-1" aria-label="کاهش">−</button><input name="quantity" required inputmode="decimal" value="'+esc(faDigits(l.quantity))+'"><button type="button" data-pur-qty-step="1" aria-label="افزایش">+</button></div></label>'
   +'<label>قیمت خرید واحد (تومان)<input name="unitPriceToman" required inputmode="numeric" value="'+esc(faDigits(l.unitPriceToman))+'" placeholder="خودکار از کالا"></label></div>'
   +'<div class="sale-line-foot"><label style="margin:0;flex:1 1 150px">تخفیف ردیف (تومان)<input name="lineDiscountToman" inputmode="numeric" value="'+esc(faDigits(l.lineDiscountToman||0))+'"></label>'
   +'<p class="line-total" data-line-total>جمع ردیف: '+moneyFa(Math.max(0,Math.round(numInput(l.quantity)*numInput(l.unitPriceToman))-numInput(l.lineDiscountToman)))+'</p>'
   +(invoiceLines.length>1?'<button type="button" class="button danger small" data-remove-invoice-line="'+i+'">حذف ردیف</button>':'')
   +'</div></div>').join('');
 }
 function readInvoiceLines(){
  return $$('[data-invoice-line]').map(row=>({
   productId:row.querySelector('[name=productId]').value,
   quantity:cleanNumStr(row.querySelector('[name=quantity]').value),
   unitPriceToman:cleanNumStr(row.querySelector('[name=unitPriceToman]').value),
   lineDiscountToman:cleanNumStr(row.querySelector('[name=lineDiscountToman]').value)||'0'
  }));
 }
 function invoicesHtml(){
  const e=editingInvoice||{};
  const defaultWarehouseObj=pur.warehouses.find(x=>x.isDefault&&x.status==='active')||pur.warehouses.find(x=>x.status==='active')||{};
  const selectedWarehouseId=e.warehouseId||defaultWarehouseObj.id||'';
  const selectedWarehouseName=(pur.warehouses.find(x=>x.id===selectedWarehouseId)||defaultWarehouseObj).name||'';
  const hasExtras=!!(e.dueDate||e.supplierInvoiceNumber||e.documentDiscountToman||e.taxBps||e.shippingToman||e.otherChargesToman||e.notes);
  const t=calcSaleTotals(invoiceLines,e.documentDiscountToman||0,e.taxBps?e.taxBps/100:0,e.shippingToman||0,e.otherChargesToman||0);
  const form='<details class="panel" id="invoice-panel" '+(editingInvoice||purFormOpen||!purInvoices.length?'open':'')+'><summary>'+icon(editingInvoice?'pencil':'plus')+' '+(editingInvoice?'ویرایش پیش‌نویس فاکتور خرید':'ثبت فاکتور خرید جدید')+'</summary>'
  +'<form id="invoice-form" class="form" style="margin-top:12px"><div class="form-grid">'
  +'<label>تأمین‌کننده<select name="supplierId" required>'+purSupplierOptions(e.supplierId,true)+'</select></label>'
  +'<label>تاریخ فاکتور<input name="invoiceDate" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" required value="'+esc(isoToJalali(e.invoiceDate||todayInput()))+'"></label></div>'
  +'<div class="scan-quick-bar">'
  +'<input type="text" id="pur-barcode-input" class="scan-quick-input" placeholder="بارکد یا کد کالا را اسکن یا وارد کنید..." autocomplete="off">'
  +'<button type="button" class="button secondary small" id="pur-barcode-add">افزودن</button>'
  +'<button type="button" class="button small" id="pur-barcode-camera">'+icon('barcode')+'اسکن با دوربین</button></div>'
  +'<div id="pur-scan-box"></div>'
  +'<div id="invoice-lines">'+invoiceLineRows()+'</div>'
  +'<div class="actions" style="margin:6px 0"><button type="button" class="button secondary small" id="add-invoice-line">'+icon('plus')+'افزودن قلم دیگر</button></div>'
  +'<details class="panel" '+(hasExtras?'open':'')+'><summary>تنظیمات تکمیلی، انبار، تخفیف و مالیات'+(selectedWarehouseName?' ('+esc(selectedWarehouseName)+')':'')+'</summary><div class="form-grid" style="margin-top:10px">'
  +'<label>انبار مقصد<select name="warehouseId" required>'+purWarehouseOptions(selectedWarehouseId)+'</select></label>'
  +'<label>شماره فاکتور تأمین‌کننده<input name="supplierInvoiceNumber" maxlength="80" value="'+esc(faDigits(e.supplierInvoiceNumber||''))+'"></label>'
  +'<label>تاریخ سررسید<input name="dueDate" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" value="'+esc(isoToJalali(e.dueDate||''))+'"></label>'
  +'<label>تخفیف کلی (تومان)<input name="documentDiscountToman" inputmode="numeric" value="'+esc(faDigits(e.documentDiscountToman||0))+'"></label>'
  +'<label>درصد مالیات<input name="taxPercent" inputmode="decimal" value="'+esc(faDigits(e.taxBps?e.taxBps/100:0))+'"></label>'
  +'<label>هزینه حمل (تومان)<input name="shippingToman" inputmode="numeric" value="'+esc(faDigits(e.shippingToman||0))+'"></label>'
  +'<label>سایر هزینه‌ها (تومان)<input name="otherChargesToman" inputmode="numeric" value="'+esc(faDigits(e.otherChargesToman||0))+'"></label></div>'
  +'<label style="margin-top:10px">توضیح<textarea name="notes" maxlength="1000" rows="2">'+esc(e.notes||'')+'</textarea></label></details>'
  +'<div id="pur-total-bar" class="sale-total-bar pur-total-bar"><div class="sale-total-grand"><span>مبلغ نهایی فاکتور خرید</span><b>'+moneyFa(t.grand)+'</b></div></div>'
  +'<p class="muted" style="text-align:center;margin:2px 0;font-size:.82rem">این سند داخلی انبار است و صورت‌حساب رسمی مالیاتی نیست</p>'
  +'<div class="actions sticky-actions"><button class="button secondary" type="submit" data-finalize="0">ثبت پیش‌نویس</button><button class="button" type="submit" data-finalize="1">'+icon('check')+'ثبت و نهایی‌سازی</button>'+(editingInvoice?'<button class="button secondary" type="button" id="cancel-edit-invoice">لغو ویرایش</button>':'')+'</div></form></details>';
  const list=purInvoices.length?'<div class="compact-grid">'+purInvoices.map(x=>'<article class="compact-card"><h3>'+esc(x.displayNumber)+' <span class="pill '+(x.status==='finalized'?'ok':x.status==='cancelled'?'bad':'warn')+'">'+docStatusFa(x.status)+'</span></h3><div class="meta"><span>'+esc(x.supplierName)+'</span><span>'+esc(x.warehouseName)+'</span><span>'+esc(faDigits(x.invoiceDate))+'</span></div><p><b>'+moneyFa(x.totalToman)+'</b></p>'+(x.status==='finalized'?'<p>مانده باز فاکتور: <b>'+moneyFa(x.openToman)+'</b></p>':'')+'<div class="item-actions"><button class="button secondary small" data-invoice-detail="'+esc(x.id)+'">جزئیات</button>'+(x.status==='draft'?'<button class="button secondary small" data-edit-invoice="'+esc(x.id)+'">ویرایش</button><button class="button small" data-finalize-invoice="'+esc(x.id)+'">نهایی‌سازی</button>':'')+(x.status==='finalized'?'<button class="button secondary small" data-return-invoice="'+esc(x.id)+'">برگشت خرید</button><button class="button secondary small" data-pay-supplier="'+esc(x.supplierId)+'">ثبت پرداخت</button>':'')+(x.status!=='cancelled'?'<button class="button danger small" data-cancel-invoice="'+esc(x.id)+'">لغو با دلیل</button>':'')+'</div><div id="invoice-detail-'+esc(x.id)+'"></div></article>').join('')+'</div>':'<p class="message">فاکتور خریدی با این جست‌وجو پیدا نشد</p>';
  return form+list;
 }
 function suppliersHtml(){
  const e=editingSupplier||{};
  const form='<details class="panel" id="supplier-panel" '+(editingSupplier||!purSuppliers.length?'open':'')+'><summary>'+icon(editingSupplier?'pencil':'plus')+' '+(editingSupplier?'ویرایش تأمین‌کننده':'افزودن تأمین‌کننده')+'</summary><form id="supplier-form" class="form"><div class="form-grid">'
  +'<label>نام تأمین‌کننده<input name="name" required maxlength="160" value="'+esc(e.name||'')+'"></label>'
  +'<label>تلفن<input name="phone" inputmode="tel" maxlength="30" value="'+esc(faDigits(e.phone||''))+'"></label>'
  +'<label>شهر<input name="city" maxlength="80" value="'+esc(e.city||'')+'"></label>'
  +'<label>نام تحویل‌دهنده<input name="delivererName" maxlength="120" value="'+esc(e.delivererName||'')+'"></label>'
  +'<label>روش تحویل<select name="deliveryMethod"><option value="at_supplier"'+(e.deliveryMethod==='at_supplier'?' selected':'')+'>تحویل در محل تأمین‌کننده</option><option value="by_supplier"'+(e.deliveryMethod==='by_supplier'?' selected':'')+'>ارسال توسط تأمین‌کننده</option><option value="two_way"'+(e.deliveryMethod==='two_way'?' selected':'')+'>تحویل دوطرفه</option></select></label>'
  +'<label>هزینه حمل پیش‌فرض به تومان<input name="freightCostToman" inputmode="numeric" value="'+esc(faDigits(e.freightCostToman||0))+'"></label></div>'
  +'<details class="panel"><summary>نشانی و شناسه‌ها</summary><div class="form-grid"><label>نشانی<textarea name="address" maxlength="500" rows="2">'+esc(e.address||'')+'</textarea></label>'
  +'<label>کد اقتصادی<input name="economicCode" maxlength="30" value="'+esc(faDigits(e.economicCode||''))+'"></label>'
  +'<label>شناسه ملی<input name="nationalId" maxlength="30" value="'+esc(faDigits(e.nationalId||''))+'"></label></div></details>'
  +'<details class="panel" open><summary>پیام‌رسان‌ها برای ارسال مستقیم فاکتور (اختیاری)</summary><div class="form-grid">'
  +''
  +'</div></details>'
  +(!editingSupplier?'<label>مانده اول دوره به تومان<input name="openingBalanceToman" inputmode="numeric" value="۰"><span class="muted">عدد مثبت یعنی بدهی ما و عدد منفی یعنی طلب ما از تأمین‌کننده</span></label>':'')
  +'<label>توضیح<textarea name="notes" maxlength="1000" rows="2">'+esc(e.notes||'')+'</textarea></label>'
  +'<div class="actions sticky-actions"><button class="button">'+icon('check')+(editingSupplier?'ثبت ویرایش':'ثبت تأمین‌کننده')+'</button>'+(editingSupplier?'<button class="button secondary" type="button" id="cancel-edit-supplier">لغو ویرایش</button>':'')+'</div></form></details>';
  const list=purSuppliers.length?'<div class="compact-grid">'+purSuppliers.map(x=>'<article class="compact-card"><h3>'+esc(x.name)+' <span class="pill '+(x.status==='active'?'ok':'warn')+'">'+docStatusFa(x.status)+'</span></h3><p>'+balanceHtml(x.balanceToman)+'</p><div class="meta">'+(x.phone?'<span dir="ltr">'+esc(faDigits(x.phone))+'</span>':'')+(x.city?'<span>'+esc(x.city)+'</span>':'')+'<span>خرید نهایی '+faDigits(x.finalizedPurchases)+'</span><span>کاتالوگ '+faDigits(x.catalogCount)+'</span></div><div class="item-actions"><button class="button secondary small" data-supplier-detail="'+esc(x.id)+'">جزئیات و سابقه</button><button class="button secondary small" data-edit-supplier="'+esc(x.id)+'">ویرایش</button>'+(x.status==='active'?'<button class="button danger small" data-supplier-status="'+esc(x.id)+'" data-next="archived">بایگانی</button>':'<button class="button small" data-supplier-status="'+esc(x.id)+'" data-next="active">فعال‌سازی دوباره</button>')+'</div></article>').join('')+'</div>':'<p class="message">تأمین‌کننده‌ای با این جست‌وجو پیدا نشد</p>';
  return form+supplierDetailHtml()+list;
 }
 function supplierDetailHtml(){
  if(!supplierDetail)return '';
  const x=supplierDetail.item,c=editingCatalog||{};
  const catalogForm='<details class="panel" '+(editingCatalog?'open':'')+'><summary>'+icon(editingCatalog?'pencil':'plus')+' '+(editingCatalog?'ویرایش کالای کاتالوگ':'افزودن به کاتالوگ تأمین‌کننده')+'</summary><form id="catalog-form" class="form"><div class="form-grid">'
  +'<label>نام کالا<input name="name" required maxlength="160" value="'+esc(c.name||'')+'"></label><label>کد<input name="code" maxlength="64" value="'+esc(faDigits(c.code||''))+'"></label>'
  +'<label>دسته<input name="categoryText" maxlength="100" value="'+esc(c.categoryText||'')+'"></label><label>رنگ<input name="color" maxlength="60" value="'+esc(c.color||'')+'"></label>'
  +'<label>ابعاد یا اندازه<input name="dimensions" maxlength="120" value="'+esc(c.dimensions||'')+'"></label><label>واحد<input name="unitName" maxlength="60" value="'+esc(c.unitName||'')+'"></label>'
  +'<label>قیمت خرید به تومان<input name="purchasePriceToman" inputmode="numeric" value="'+esc(faDigits(c.purchasePriceToman??''))+'"></label>'
  +'<label>تعداد در کارتن<input name="qtyPerCarton" inputmode="decimal" value="'+esc(c.qtyPerCartonMilli?faDigits(c.qtyPerCartonMilli/1000):'')+'"></label>'
  +'<label>قیمت کارتن به تومان<input name="cartonPriceToman" inputmode="numeric" value="'+esc(faDigits(c.cartonPriceToman??''))+'"></label></div>'
  +'<label>توضیح<textarea name="notes" maxlength="500" rows="2">'+esc(c.notes||'')+'</textarea></label><p class="muted" style="text-align:center">کاتالوگ تأمین‌کننده موجودی انبار را تغییر نمی‌دهد</p>'
  +'<div class="actions"><button class="button small">'+(editingCatalog?'ثبت ویرایش کاتالوگ':'ثبت کالای کاتالوگ')+'</button>'+(editingCatalog?'<button class="button secondary small" type="button" id="cancel-edit-catalog">لغو ویرایش</button>':'')+'</div></form></details>';
  return '<section class="detail-box" id="supplier-detail"><h2>'+esc(x.name)+'</h2><p style="text-align:center">'+balanceHtml(x.balanceToman)+'</p><div class="meta">'
  +(x.phone?'<span dir="ltr">'+esc(faDigits(x.phone))+'</span>':'')+(x.city?'<span>'+esc(x.city)+'</span>':'')+(x.address?'<span>'+esc(x.address)+'</span>':'')
  +'<span>'+esc(deliveryFa(x.deliveryMethod))+'</span>'+(x.delivererName?'<span>تحویل‌دهنده: '+esc(x.delivererName)+'</span>':'')
  +(x.economicCode?'<span>کد اقتصادی '+esc(faDigits(x.economicCode))+'</span>':'')+(x.nationalId?'<span>شناسه ملی '+esc(faDigits(x.nationalId))+'</span>':'')+'</div>'
  +(x.notes?'<p style="text-align:center">'+esc(x.notes)+'</p>':'')
  +'<details class="panel"><summary>فاکتورهای خرید این تأمین‌کننده</summary>'+(supplierDetail.invoices.length?supplierDetail.invoices.map(i=>'<article class="item"><h3>'+esc(i.displayNumber)+' - '+docStatusFa(i.status)+'</h3><div class="meta"><span>'+esc(faDigits(i.invoiceDate))+'</span><span>'+moneyFa(i.totalToman)+'</span><span>باز '+moneyFa(i.openToman)+'</span></div></article>').join(''):'<p>فاکتوری نیست</p>')+'</details>'
  +'<details class="panel"><summary>پرداخت‌های این تأمین‌کننده</summary>'+(supplierDetail.payments.length?supplierDetail.payments.map(i=>'<article class="item"><h3>'+moneyFa(i.amountToman)+' - '+docStatusFa(i.status)+'</h3><div class="meta"><span>'+esc(methodFa(i.method))+'</span><span>'+esc(faDigits(i.paymentDate))+'</span>'+(i.reference?'<span>پیگیری '+esc(faDigits(i.reference))+'</span>':'')+'</div></article>').join(''):'<p>پرداختی نیست</p>')+'</details>'
  +'<details class="panel"><summary>برگشت‌های خرید این تأمین‌کننده</summary>'+(supplierDetail.returns.length?supplierDetail.returns.map(i=>'<article class="item"><h3>'+esc(i.displayNumber)+' - '+docStatusFa(i.status)+'</h3><div class="meta"><span>فاکتور اصلی '+esc(i.originalDisplayNumber)+'</span><span>'+moneyFa(i.totalToman)+'</span><span>'+esc(i.reason)+'</span></div></article>').join(''):'<p>برگشتی نیست</p>')+'</details>'
  +'<details class="panel"><summary>دفتر مانده تأمین‌کننده</summary>'+(supplierDetail.ledger.length?supplierDetail.ledger.map(i=>'<article class="item"><h3>'+esc({opening:'مانده اول دوره',purchase:'خرید',purchase_return:'برگشت خرید',payment:'پرداخت',payment_reversal:'برگشت پرداخت',purchase_cancellation:'لغو خرید'}[i.entryType]||i.entryType)+'</h3><div class="meta"><span>'+esc(faDigits(i.occurredDate))+'</span><span>'+(i.signedAmountToman>0?'افزایش بدهی ':'کاهش بدهی ')+moneyFa(Math.abs(i.signedAmountToman))+'</span></div></article>').join(''):'<p>گردشی نیست</p>')+'</details>'
  +'<details class="panel" open><summary>کاتالوگ کالاهای این تأمین‌کننده</summary>'+catalogForm+(supplierDetail.catalog.length?supplierDetail.catalog.map(i=>'<article class="item"><h3>'+esc(i.name)+' <span class="pill '+(i.status==='active'?'ok':'warn')+'">'+docStatusFa(i.status)+'</span></h3><div class="meta">'+(i.code?'<span>کد '+esc(faDigits(i.code))+'</span>':'')+(i.categoryText?'<span>'+esc(i.categoryText)+'</span>':'')+(i.color?'<span>'+esc(i.color)+'</span>':'')+(i.dimensions?'<span>'+esc(i.dimensions)+'</span>':'')+(i.purchasePriceToman!==null?'<span>قیمت خرید '+moneyFa(i.purchasePriceToman)+'</span>':'')+(i.qtyPerCartonMilli?'<span>در کارتن '+qtyFa(i.qtyPerCartonMilli)+'</span>':'')+(i.cartonPriceToman!==null?'<span>قیمت کارتن '+moneyFa(i.cartonPriceToman)+'</span>':'')+'</div><div class="item-actions"><button class="button secondary small" data-edit-catalog="'+esc(i.id)+'">ویرایش</button>'+(i.status==='active'?'<button class="button danger small" data-catalog-status="'+esc(i.id)+'" data-next="archived">بایگانی</button>':'<button class="button small" data-catalog-status="'+esc(i.id)+'" data-next="active">فعال‌سازی دوباره</button>')+'</div></article>').join(''):'<p>کاتالوگ خالی است</p>')+'</details></section>';
 }
 function paymentsHtml(){
  const open=purInvoices.filter(x=>x.status==='finalized'&&x.openToman>0);
  const form='<details class="panel" open><summary>'+icon('plus')+' ثبت پرداخت به تأمین‌کننده</summary><form id="payment-form" class="form"><div class="form-grid">'
  +'<label>تأمین‌کننده<select name="supplierId" required>'+purSupplierOptions('',false)+'</select></label>'
  +'<label>مبلغ پرداخت به تومان<input name="amountToman" required inputmode="numeric"></label>'
  +'<label>روش پرداخت<select name="method"><option value="transfer">انتقال بانکی</option><option value="cash">نقدی</option><option value="card">کارت</option><option value="cheque">چک</option><option value="other">سایر</option></select></label>'
  +'<label>تاریخ پرداخت<input name="paymentDate" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" required value="'+isoToJalali(todayInput())+'"></label>'
  +'<label>شماره پیگیری<input name="reference" maxlength="120"></label></div>'
  +'<details class="panel"><summary>تخصیص به یک فاکتور مشخص</summary><div class="form-grid"><label>فاکتور باز<select name="allocationInvoiceId"><option value="">خودکار از قدیمی‌ترین فاکتور باز</option>'+open.map(x=>'<option value="'+esc(x.id)+'" data-supplier="'+esc(x.supplierId)+'">'+esc(x.supplierName)+' - '+esc(x.displayNumber)+' - باز '+moneyFa(x.openToman)+'</option>').join('')+'</select></label>'
  +'<label>مبلغ تخصیص به همان فاکتور<input name="allocationAmountToman" inputmode="numeric" placeholder="اگر خالی باشد کل پرداخت تا سقف مانده فاکتور"></label></div><p class="muted" style="text-align:center">پرداخت اضافه از بدهی، به صورت طلب شما از تأمین‌کننده در مانده می‌ماند</p></details>'
  +'<label>توضیح<textarea name="notes" maxlength="1000" rows="2"></textarea></label>'
  +'<div class="actions sticky-actions"><button class="button">'+icon('check')+'ثبت پرداخت</button></div></form></details>';
  const list=purPayments.length?'<div class="compact-grid">'+purPayments.map(x=>'<article class="compact-card"><h3>'+esc(x.supplierName)+' <span class="pill '+(x.status==='posted'?'ok':'warn')+'">'+(x.kind==='reversal'?'سند برگشت پرداخت':docStatusFa(x.status))+'</span></h3><p><b>'+moneyFa(x.amountToman)+'</b></p><div class="meta"><span>'+esc(methodFa(x.method))+'</span><span>'+esc(faDigits(x.paymentDate))+'</span>'+(x.reference?'<span>پیگیری '+esc(faDigits(x.reference))+'</span>':'')+'<span>تخصیص فعال '+moneyFa(x.allocatedToman)+'</span></div>'+(x.reversalReason?'<p>'+esc(x.reversalReason)+'</p>':'')+(x.kind==='payment'&&x.status==='posted'?'<div class="item-actions"><button class="button danger small" data-reverse-payment="'+esc(x.id)+'">برگشت پرداخت با دلیل</button></div>':'')+'</article>').join('')+'</div>':'<p class="message">پرداختی ثبت نشده است</p>';
  return form+list;
 }
 function returnLineRows(){
  if(!returnInvoiceDetail)return '<p class="muted" style="text-align:center">اول فاکتور اصلی را انتخاب کنید تا اقلام قابل برگشت بیاید</p>';
  const items=returnInvoiceDetail.items.filter(x=>x.remainingQtyMilli>0||returnLines.some(l=>l.originalItemId===x.id));
  return returnLines.map((l,i)=>'<div class="line-row" data-return-line="'+i+'"><div class="form-grid"><label>قلم فاکتور اصلی<select name="originalItemId" required><option value="">انتخاب قلم</option>'+items.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===l.originalItemId?' selected':'')+'>'+esc(x.productName)+' - باقی‌مانده '+qtyFa(x.remainingQtyMilli)+' '+esc(x.unitName)+' - قیمت اصلی '+moneyFa(x.unitPriceToman)+'</option>').join('')+'</select></label><label>مقدار برگشت<input name="quantity" required inputmode="decimal" value="'+esc(faDigits(l.quantity))+'"></label></div>'+(returnLines.length>1?'<div class="actions"><button type="button" class="button danger small" data-remove-return-line="'+i+'">حذف این ردیف از پیش‌نویس</button></div>':'')+'</div>').join('');
 }
 function readReturnLines(){return $$('[data-return-line]').map(row=>({originalItemId:row.querySelector('[name=originalItemId]').value,quantity:row.querySelector('[name=quantity]').value}))}
 function returnsHtml(){
  const e=editingReturn||{};
  const finalized=purInvoices.filter(x=>x.status==='finalized');
  const selectedInvoice=e.originalInvoiceId||(returnInvoiceDetail?returnInvoiceDetail.item.id:'');
  const form='<details class="panel" id="return-panel" '+(editingReturn||!purReturns.length?'open':'')+'><summary>'+icon(editingReturn?'pencil':'plus')+' '+(editingReturn?'ویرایش پیش‌نویس برگشت خرید':'ثبت برگشت خرید')+'</summary><form id="return-form" class="form"><div class="form-grid">'
  +'<label>فاکتور خرید اصلی<select name="originalInvoiceId" id="return-invoice" required><option value="">انتخاب فاکتور نهایی</option>'+finalized.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===selectedInvoice?' selected':'')+'>'+esc(x.supplierName)+' - '+esc(x.displayNumber)+' - '+moneyFa(x.totalToman)+'</option>').join('')+'</select></label>'
  +'<label>انبار خروج برگشت<select name="warehouseId" required>'+purWarehouseOptions(e.warehouseId||(returnInvoiceDetail?returnInvoiceDetail.item.warehouseId:''))+'</select></label>'
  +'<label>تاریخ برگشت<input name="returnDate" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" required value="'+esc(isoToJalali(e.returnDate||todayInput()))+'"></label>'
  +'<label>دلیل برگشت<input name="reason" required maxlength="500" value="'+esc(e.reason||'')+'" placeholder="مثلاً کالای آسیب‌دیده"></label></div>'
  +'<h3 style="text-align:center">اقلام برگشتی با قیمت فاکتور اصلی</h3><div id="return-lines">'+returnLineRows()+'</div><div class="actions"><button type="button" class="button secondary" id="add-return-line">'+icon('plus')+'افزودن قلم برگشت</button></div>'
  +'<details class="panel"><summary>اصلاح تخفیف، مالیات و حمل برگشت</summary><div class="form-grid">'
  +'<label>تخفیف کلی برگشت به تومان<input name="documentDiscountToman" inputmode="numeric" value="'+esc(faDigits(e.documentDiscountToman||0))+'"></label>'
  +'<label>مالیات برگشت به تومان<input name="taxToman" inputmode="numeric" value="'+esc(faDigits(e.taxToman||0))+'"></label>'
  +'<label>هزینه حمل برگشت به تومان<input name="shippingToman" inputmode="numeric" value="'+esc(faDigits(e.shippingToman||0))+'"></label></div></details>'
  +'<label>توضیح<textarea name="notes" maxlength="1000" rows="2">'+esc(e.notes||'')+'</textarea></label>'
  +'<p class="muted" style="text-align:center">برگشت نهایی موجودی را کم می‌کند و اگر موجودی کافی نباشد سند ثبت نمی‌شود</p>'
  +'<div class="actions sticky-actions"><button class="button secondary" type="submit" data-finalize="0">ثبت پیش‌نویس</button><button class="button" type="submit" data-finalize="1">'+icon('check')+'ثبت و نهایی‌سازی</button>'+(editingReturn?'<button class="button secondary" type="button" id="cancel-edit-return">لغو ویرایش</button>':'')+'</div></form></details>';
  const list=purReturns.length?'<div class="compact-grid">'+purReturns.map(x=>'<article class="compact-card"><h3>'+esc(x.displayNumber)+' <span class="pill '+(x.status==='finalized'?'ok':x.status==='cancelled'?'bad':'warn')+'">'+docStatusFa(x.status)+'</span></h3><div class="meta"><span>'+esc(x.supplierName)+'</span><span>اصلی '+esc(x.originalDisplayNumber)+'</span><span>'+esc(faDigits(x.returnDate))+'</span></div><p><b>'+moneyFa(x.totalToman)+'</b></p><p>'+esc(x.reason)+'</p><div class="item-actions"><button class="button secondary small" data-return-detail="'+esc(x.id)+'">جزئیات</button>'+(x.status==='draft'?'<button class="button secondary small" data-edit-return="'+esc(x.id)+'">ویرایش</button><button class="button small" data-finalize-return="'+esc(x.id)+'">نهایی‌سازی</button><button class="button danger small" data-cancel-return="'+esc(x.id)+'">لغو پیش‌نویس</button>':'')+'</div><div id="return-detail-'+esc(x.id)+'"></div></article>').join('')+'</div>':'<p class="message">برگشت خریدی ثبت نشده است</p>';
  return form+list;
 }
 async function loadPurchases(){
  const invoiceParams=new URLSearchParams();if(purFilter.q)invoiceParams.set('q',purFilter.q);if(purFilter.status)invoiceParams.set('status',purFilter.status);if(purFilter.supplierId)invoiceParams.set('supplierId',purFilter.supplierId);
  const supplierParams=new URLSearchParams();if(purFilter.q)supplierParams.set('q',purFilter.q);if(purFilter.status)supplierParams.set('status',purFilter.status);if(purFilter.balance)supplierParams.set('balance',purFilter.balance);
  const [boot,suppliers,invoices,payments,returns]=await Promise.all([
   api('/api/purchases/bootstrap'),api('/api/purchases/suppliers?'+supplierParams.toString()),
   api('/api/purchases/invoices?'+invoiceParams.toString()),api('/api/purchases/payments'),api('/api/purchases/returns')]);
  pur=boot;purSuppliers=suppliers.items;purInvoices=invoices.items;purPayments=payments.items;purReturns=returns.items;
  if(purTab==='suppliers'&&supplierDetail){
   try{supplierDetail=await api('/api/purchases/suppliers/'+supplierDetail.item.id)}catch{supplierDetail=null}
  }
 }
 async function renderPurchases(messageText){
  root.innerHTML='<section class="card">'+nav('purchases')+'<p class="message">در حال دریافت خرید و تأمین‌کننده…</p></section>';bindNav();
  try{
   await loadPurchases();
   const s=pur.summary;
   const tabs=[['invoices','receiptText','فاکتور خرید'],['suppliers','truck','تأمین‌کننده'],['payments','check','پرداخت'],['returns','history','برگشت خرید']];
   const filterHtml=purTab==='invoices'||purTab==='suppliers'
    ?'<form id="purchase-filter" class="toolbar"><input id="pur-q" placeholder="جست‌وجو" value="'+esc(purFilter.q)+'"><select id="pur-status"><option value="">همه وضعیت‌ها</option>'+(purTab==='invoices'?'<option value="draft">پیش‌نویس</option><option value="finalized">نهایی‌شده</option><option value="cancelled">لغوشده</option>':'<option value="active">فعال</option><option value="archived">بایگانی</option>')+'</select>'
      +(purTab==='invoices'?'<select id="pur-supplier"><option value="">همه تأمین‌کننده‌ها</option>'+purSupplierOptions(purFilter.supplierId,false)+'</select>':'<select id="pur-balance"><option value="">همه مانده‌ها</option><option value="payable">بدهی ما</option><option value="credit">طلب ما</option><option value="zero">تسویه</option></select>')
      +'<button class="button small">'+icon('search')+'جست‌وجو</button></form>':'';
   const body=purTab==='invoices'?invoicesHtml():purTab==='suppliers'?suppliersHtml():purTab==='payments'?paymentsHtml():returnsHtml();
   root.innerHTML='<section class="card section-purchases">'+nav('purchases')+'<div class="hero-icon">'+icon('truck')+'</div><h1>خرید و تأمین‌کننده</h1>'
   +'<div class="grid"><div class="stat"><span>مانده خالص تأمین‌کنندگان</span><b>'+balanceHtml(s.netBalanceToman)+'</b></div><div class="stat"><span>فاکتور باز</span><b>'+faDigits(s.openInvoices)+' - '+moneyFa(s.openToman)+'</b></div><div class="stat"><span>پیش‌نویس خرید</span><b>'+faDigits(s.draftInvoices)+'</b></div><div class="stat"><span>تأمین‌کننده فعال</span><b>'+faDigits(s.activeSuppliers)+'</b></div></div>'
   +'<nav class="purchase-tabs" aria-label="بخش‌های خرید">'+tabs.map(t=>'<button type="button" class="tab '+(purTab===t[0]?'active':'')+'" data-pur-tab="'+t[0]+'">'+icon(t[1])+t[2]+'</button>').join('')+'</nav>'
   +'<p id="message" class="message" role="status"></p>'+filterHtml+body+'</section>';
   bindNav();bindPurchases();
   const statusEl=$('#pur-status');if(statusEl)statusEl.value=purFilter.status;
   const balanceEl=$('#pur-balance');if(balanceEl)balanceEl.value=purFilter.balance;
   if(messageText)msg(messageText,true);
  }catch(e){root.innerHTML='<section class="card">'+nav('purchases')+'<p class="message error">'+esc(e.message)+'</p></section>';bindNav()}
 }
 function bindPurchases(){
  $$('[data-pur-tab]').forEach(b=>b.addEventListener('click',()=>{purTab=b.dataset.purTab;purFilter.status='';renderPurchases()}));
  const filter=$('#purchase-filter');
  if(filter)filter.addEventListener('submit',e=>{e.preventDefault();purFilter.q=$('#pur-q').value.trim();purFilter.status=$('#pur-status').value;const sup=$('#pur-supplier');purFilter.supplierId=sup?sup.value:'';const bal=$('#pur-balance');purFilter.balance=bal?bal.value:'';renderPurchases()});
  const invoiceForm=$('#invoice-form');
  if(invoiceForm){
   const addScannedPurchaseProduct=raw=>{
    const {product,inactive}=findProductByScan(pur.products,raw);
    if(inactive)return {ok:false,text:'کالای «'+inactive.name+'» غیرفعال است و نمی‌تواند به فاکتور اضافه شود'};
    if(!product)return {ok:false,text:'کالایی با بارکد یا کد «'+raw+'» پیدا نشد'};
    invoiceLines=readInvoiceLines();
    const existing=invoiceLines.find(l=>l.productId===product.id);
    let nextQty=1;
    if(existing){
     nextQty=Math.round((Math.max(0,numInput(existing.quantity))+1)*1000)/1000;
     existing.quantity=String(nextQty);
    }else{
     const emptyRow=invoiceLines.find(l=>!l.productId);
     const priceStr=product.purchasePriceToman!==null&&product.purchasePriceToman!==undefined?String(product.purchasePriceToman):'';
     if(emptyRow){emptyRow.productId=product.id;emptyRow.quantity='1';emptyRow.unitPriceToman=priceStr;emptyRow.lineDiscountToman='0'}
     else{invoiceLines.push({productId:product.id,quantity:'1',unitPriceToman:priceStr,lineDiscountToman:'0'})}
    }
    $('#invoice-lines').innerHTML=invoiceLineRows();bindInvoiceLineButtons();updatePurchaseTotals();
    return {ok:true,text:existing?'«'+product.name+'» در فاکتور بود؛ تعداد به '+faDigits(nextQty)+' افزایش یافت':'«'+product.name+'» به فاکتور خرید اضافه شد'};
   };
   const runPurManualScan=()=>{
    const inp=$('#pur-barcode-input');if(!inp)return;
    const raw=inp.value.trim();if(!raw)return;
    const res=addScannedPurchaseProduct(raw);
    if(res.ok){beepScanOk();inp.value=""}
    const box=$('#pur-scan-box');
    if(box&&!box.querySelector('video'))box.innerHTML='<p class="message '+(res.ok?'ok':'error')+'">'+esc(res.text)+'</p>';
    else msg(res.text);
   };
   const purScanAdd=$('#pur-barcode-add');if(purScanAdd)purScanAdd.addEventListener('click',runPurManualScan);
   const purScanInp=$('#pur-barcode-input');if(purScanInp)purScanInp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runPurManualScan()}});
   const purScanCam=$('#pur-barcode-camera');if(purScanCam)purScanCam.addEventListener('click',()=>openBarcodeScanner({boxSelector:'#pur-scan-box',continuous:true,onCode:addScannedPurchaseProduct}));
   $('#add-invoice-line').addEventListener('click',()=>{invoiceLines=readInvoiceLines();invoiceLines.push({productId:'',quantity:'1',unitPriceToman:'',lineDiscountToman:'0'});$('#invoice-lines').innerHTML=invoiceLineRows();bindInvoiceLineButtons();updatePurchaseTotals()});
   bindInvoiceLineButtons();updatePurchaseTotals();
   invoiceForm.addEventListener('input',updatePurchaseTotals);
   invoiceForm.addEventListener('submit',async e=>{
    e.preventDefault();
    const btns=Array.from(invoiceForm.querySelectorAll('button[type="submit"]'));
    btns.forEach(b=>{b.disabled=true});
    const finalize=e.submitter&&e.submitter.dataset.finalize==='1';
    const data=formData(invoiceForm);
    delete data.productId;delete data.quantity;delete data.unitPriceToman;delete data.lineDiscountToman;
    data.documentDiscountToman=cleanNumStr(data.documentDiscountToman)||'0';
    data.taxPercent=cleanNumStr(data.taxPercent)||'0';
    data.shippingToman=cleanNumStr(data.shippingToman)||'0';
    data.otherChargesToman=cleanNumStr(data.otherChargesToman)||'0';
    data.items=readInvoiceLines();data.finalize=finalize;
    if(!data.dueDate)delete data.dueDate;
    try{
     let d;
     if(editingInvoice){delete data.finalize;d=await api('/api/purchases/invoices/'+editingInvoice.id,{method:'PUT',body:JSON.stringify(data)});if(finalize)d=await api('/api/purchases/invoices/'+editingInvoice.id+'/finalize',{method:'POST',body:'{}'})}
     else{if(!invoiceRequestId)invoiceRequestId=newRequestId();data.clientRequestId=invoiceRequestId;d=await api('/api/purchases/invoices',{method:'POST',body:JSON.stringify(data)});invoiceRequestId=''}
     stopActiveScan();editingInvoice=null;purFormOpen=false;invoiceLines=[{productId:'',quantity:'1',unitPriceToman:'',lineDiscountToman:'0'}];await renderPurchases(d.message);
    }catch(err){
     if(err&&!/fetch|network|شبکه/i.test(String(err.message||'')))invoiceRequestId='';
     msg(err.message);
     btns.forEach(b=>{b.disabled=false});
    }
   });
   const cancel=$('#cancel-edit-invoice');if(cancel)cancel.addEventListener('click',()=>{stopActiveScan();editingInvoice=null;purFormOpen=false;invoiceLines=[{productId:'',quantity:'1',unitPriceToman:'',lineDiscountToman:'0'}];renderPurchases()});
  }
  $$('[data-invoice-detail]').forEach(b=>b.addEventListener('click',async()=>{
   const box=document.getElementById('invoice-detail-'+b.dataset.invoiceDetail);
   if(box.innerHTML){box.innerHTML='';return}
   try{const d=await api('/api/purchases/invoices/'+b.dataset.invoiceDetail);box.innerHTML='<div class="detail-box">'+d.items.map(x=>'<div class="stock-list"><div><span>'+esc(x.productName)+' - '+qtyFa(x.qtyMilli)+' '+esc(x.unitName)+' × '+moneyFa(x.unitPriceToman)+'</span><b>'+moneyFa(x.lineTotalToman)+'</b></div></div>').join('')+'<div class="meta"><span>جمع '+moneyFa(d.item.subtotalToman)+'</span><span>تخفیف ردیف '+moneyFa(d.item.lineDiscountToman)+'</span><span>تخفیف کلی '+moneyFa(d.item.documentDiscountToman)+'</span><span>مالیات '+moneyFa(d.item.taxToman)+'</span><span>حمل '+moneyFa(d.item.shippingToman)+'</span><span>سایر '+moneyFa(d.item.otherChargesToman)+'</span><span>نهایی '+moneyFa(d.item.totalToman)+'</span></div></div>'}catch(e){msg(e.message)}
  }));
  $$('[data-edit-invoice]').forEach(b=>b.addEventListener('click',async()=>{try{const d=await api('/api/purchases/invoices/'+b.dataset.editInvoice);editingInvoice=d.item;invoiceLines=d.items.map(x=>({productId:x.productId,quantity:String(x.qtyMilli/1000),unitPriceToman:String(x.unitPriceToman),lineDiscountToman:String(x.lineDiscountToman)}));await renderPurchases();const el=$('#invoice-panel');if(el)el.scrollIntoView({behavior:'smooth'})}catch(e){msg(e.message)}}));
  $$('[data-finalize-invoice]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('فاکتور نهایی شود؟ موجودی و مانده تأمین‌کننده ثبت می‌شود و ویرایش مستقیم آن ممکن نیست'))return;try{const d=await api('/api/purchases/invoices/'+b.dataset.finalizeInvoice+'/finalize',{method:'POST',body:'{}'});await renderPurchases(d.message)}catch(e){msg(e.message)}}));
  $$('[data-cancel-invoice]').forEach(b=>b.addEventListener('click',async()=>{const reason=prompt('دلیل لغو فاکتور را بنویسید');if(!reason)return;try{const d=await api('/api/purchases/invoices/'+b.dataset.cancelInvoice+'/cancel',{method:'POST',body:JSON.stringify({reason})});await renderPurchases(d.message)}catch(e){msg(e.message)}}));
  $$('[data-return-invoice]').forEach(b=>b.addEventListener('click',async()=>{try{returnInvoiceDetail=await api('/api/purchases/invoices/'+b.dataset.returnInvoice);editingReturn=null;returnLines=[{originalItemId:'',quantity:'1'}];purTab='returns';await renderPurchases()}catch(e){msg(e.message)}}));
  $$('[data-pay-supplier]').forEach(b=>b.addEventListener('click',async()=>{purTab='payments';await renderPurchases();const sel=document.querySelector('#payment-form [name=supplierId]');if(sel)sel.value=b.dataset.paySupplier}));
  const supplierForm=$('#supplier-form');
  if(supplierForm)supplierForm.addEventListener('submit',async e=>{
   e.preventDefault();const data=formData(supplierForm);
   try{
    let d;
    if(editingSupplier)d=await api('/api/purchases/suppliers/'+editingSupplier.id,{method:'PUT',body:JSON.stringify(data)});
    else{if(!supplierRequestId)supplierRequestId=newRequestId();data.clientRequestId=supplierRequestId;d=await api('/api/purchases/suppliers',{method:'POST',body:JSON.stringify(data)});supplierRequestId=''}
    editingSupplier=null;await renderPurchases(d.message);
   }catch(err){msg(err.message)}
  });
  const cancelSupplier=$('#cancel-edit-supplier');if(cancelSupplier)cancelSupplier.addEventListener('click',()=>{editingSupplier=null;renderPurchases()});
  $$('[data-edit-supplier]').forEach(b=>b.addEventListener('click',()=>{editingSupplier=purSuppliers.find(x=>x.id===b.dataset.editSupplier);renderPurchases().then(()=>{const el=$('#supplier-panel');if(el)el.scrollIntoView({behavior:'smooth'})})}));
  $$('[data-supplier-status]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('وضعیت تأمین‌کننده تغییر کند؟ مانده و سابقه او حفظ می‌شود'))return;try{const d=await api('/api/purchases/suppliers/'+b.dataset.supplierStatus+'/status',{method:'POST',body:JSON.stringify({status:b.dataset.next})});await renderPurchases(d.message)}catch(e){msg(e.message)}}));
  $$('[data-supplier-detail]').forEach(b=>b.addEventListener('click',async()=>{try{supplierDetail=await api('/api/purchases/suppliers/'+b.dataset.supplierDetail);editingCatalog=null;await renderPurchases();const el=$('#supplier-detail');if(el)el.scrollIntoView({behavior:'smooth'})}catch(e){msg(e.message)}}));
  const catalogForm=$('#catalog-form');
  if(catalogForm)catalogForm.addEventListener('submit',async e=>{
   e.preventDefault();const data=formData(catalogForm);
   try{
    const d=editingCatalog?await api('/api/purchases/suppliers/'+supplierDetail.item.id+'/catalog/'+editingCatalog.id,{method:'PUT',body:JSON.stringify(data)})
     :await api('/api/purchases/suppliers/'+supplierDetail.item.id+'/catalog',{method:'POST',body:JSON.stringify(data)});
    editingCatalog=null;await renderPurchases(d.message);
   }catch(err){msg(err.message)}
  });
  const cancelCatalog=$('#cancel-edit-catalog');if(cancelCatalog)cancelCatalog.addEventListener('click',()=>{editingCatalog=null;renderPurchases()});
  $$('[data-edit-catalog]').forEach(b=>b.addEventListener('click',()=>{editingCatalog=supplierDetail.catalog.find(x=>x.id===b.dataset.editCatalog);renderPurchases()}));
  $$('[data-catalog-status]').forEach(b=>b.addEventListener('click',async()=>{try{const d=await api('/api/purchases/suppliers/'+supplierDetail.item.id+'/catalog/'+b.dataset.catalogStatus+'/status',{method:'POST',body:JSON.stringify({status:b.dataset.next})});await renderPurchases(d.message)}catch(e){msg(e.message)}}));
  const paymentForm=$('#payment-form');
  if(paymentForm)paymentForm.addEventListener('submit',async e=>{
   e.preventDefault();const data=formData(paymentForm);const allocationInvoiceId=data.allocationInvoiceId,allocationAmount=data.allocationAmountToman;
   delete data.allocationInvoiceId;delete data.allocationAmountToman;
   if(allocationInvoiceId)data.allocations=[{invoiceId:allocationInvoiceId,amountToman:allocationAmount||data.amountToman}];
   try{if(!paymentRequestId)paymentRequestId=newRequestId();data.clientRequestId=paymentRequestId;const d=await api('/api/purchases/payments',{method:'POST',body:JSON.stringify(data)});paymentRequestId='';await renderPurchases(d.message)}catch(err){msg(err.message)}
  });
  $$('[data-reverse-payment]').forEach(b=>b.addEventListener('click',async()=>{const reason=prompt('دلیل برگشت پرداخت را بنویسید');if(!reason)return;try{const d=await api('/api/purchases/payments/'+b.dataset.reversePayment+'/reverse',{method:'POST',body:JSON.stringify({reason})});await renderPurchases(d.message)}catch(e){msg(e.message)}}));
  const returnForm=$('#return-form');
  if(returnForm){
   const invoiceSelect=$('#return-invoice');
   invoiceSelect.addEventListener('change',async()=>{if(!invoiceSelect.value){returnInvoiceDetail=null;returnLines=[{originalItemId:'',quantity:'1'}];$('#return-lines').innerHTML=returnLineRows();return}try{returnInvoiceDetail=await api('/api/purchases/invoices/'+invoiceSelect.value);returnLines=[{originalItemId:'',quantity:'1'}];$('#return-lines').innerHTML=returnLineRows();bindReturnLineButtons()}catch(e){msg(e.message)}});
   $('#add-return-line').addEventListener('click',()=>{returnLines=readReturnLines();returnLines.push({originalItemId:'',quantity:'1'});$('#return-lines').innerHTML=returnLineRows();bindReturnLineButtons()});
   bindReturnLineButtons();
   returnForm.addEventListener('submit',async e=>{
    e.preventDefault();const finalize=e.submitter&&e.submitter.dataset.finalize==='1';const data=formData(returnForm);delete data.originalItemId;delete data.quantity;data.items=readReturnLines();data.finalize=finalize;
    try{
     let d;
     if(editingReturn){delete data.finalize;d=await api('/api/purchases/returns/'+editingReturn.id,{method:'PUT',body:JSON.stringify(data)});if(finalize)d=await api('/api/purchases/returns/'+editingReturn.id+'/finalize',{method:'POST',body:'{}'})}
     else{if(!returnRequestId)returnRequestId=newRequestId();data.clientRequestId=returnRequestId;d=await api('/api/purchases/returns',{method:'POST',body:JSON.stringify(data)});returnRequestId=''}
     editingReturn=null;returnInvoiceDetail=null;returnLines=[{originalItemId:'',quantity:'1'}];await renderPurchases(d.message);
    }catch(err){msg(err.message)}
   });
   const cancel=$('#cancel-edit-return');if(cancel)cancel.addEventListener('click',()=>{editingReturn=null;returnInvoiceDetail=null;returnLines=[{originalItemId:'',quantity:'1'}];renderPurchases()});
  }
  $$('[data-return-detail]').forEach(b=>b.addEventListener('click',async()=>{
   const box=document.getElementById('return-detail-'+b.dataset.returnDetail);if(box.innerHTML){box.innerHTML='';return}
   try{const d=await api('/api/purchases/returns/'+b.dataset.returnDetail);box.innerHTML='<div class="detail-box">'+d.items.map(x=>'<div class="stock-list"><div><span>'+esc(x.productName)+' - '+qtyFa(x.qtyMilli)+' '+esc(x.unitName)+'</span><b>'+moneyFa(x.lineTotalToman)+'</b></div></div>').join('')+'</div>'}catch(e){msg(e.message)}
  }));
  $$('[data-edit-return]').forEach(b=>b.addEventListener('click',async()=>{try{const d=await api('/api/purchases/returns/'+b.dataset.editReturn);editingReturn=d.item;returnInvoiceDetail=await api('/api/purchases/invoices/'+d.item.originalInvoiceId);returnLines=d.items.map(x=>({originalItemId:x.originalItemId,quantity:String(x.qtyMilli/1000)}));await renderPurchases();const el=$('#return-panel');if(el)el.scrollIntoView({behavior:'smooth'})}catch(e){msg(e.message)}}));
  $$('[data-finalize-return]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('برگشت خرید نهایی شود؟ موجودی و مانده تأمین‌کننده کم می‌شود'))return;try{const d=await api('/api/purchases/returns/'+b.dataset.finalizeReturn+'/finalize',{method:'POST',body:'{}'});await renderPurchases(d.message)}catch(e){msg(e.message)}}));
  $$('[data-cancel-return]').forEach(b=>b.addEventListener('click',async()=>{const reason=prompt('دلیل لغو پیش‌نویس برگشت را بنویسید');if(!reason)return;try{const d=await api('/api/purchases/returns/'+b.dataset.cancelReturn+'/cancel',{method:'POST',body:JSON.stringify({reason})});await renderPurchases(d.message)}catch(e){msg(e.message)}}));
 }
 function bindInvoiceLineButtons(){
  $$('[data-remove-invoice-line]').forEach(b=>b.addEventListener('click',()=>{invoiceLines=readInvoiceLines();invoiceLines.splice(Number(b.dataset.removeInvoiceLine),1);$('#invoice-lines').innerHTML=invoiceLineRows();bindInvoiceLineButtons();updatePurchaseTotals()}));
  $$('[data-invoice-line] [data-pur-qty-step]').forEach(b=>b.addEventListener('click',()=>{
   const row=b.closest('[data-invoice-line]');const inp=row.querySelector('[name=quantity]');
   const cur=numInput(inp.value);const delta=Number(b.dataset.purQtyStep);
   const next=Math.max(1,Math.round((cur+delta)*1000)/1000);
   inp.value=faDigits(next);updatePurchaseTotals();
  }));
  $$('[data-invoice-line] select[name=productId]').forEach(sel=>sel.addEventListener('change',()=>{
   const product=pur.products.find(x=>x.id===sel.value);const row=sel.closest('[data-invoice-line]');const price=row.querySelector('[name=unitPriceToman]');
   if(product&&product.purchasePriceToman!==null)price.value=faDigits(product.purchasePriceToman);
   updatePurchaseTotals();
  }));
 }
 function bindReturnLineButtons(){
  $$('[data-remove-return-line]').forEach(b=>b.addEventListener('click',()=>{returnLines=readReturnLines();returnLines.splice(Number(b.dataset.removeReturnLine),1);$('#return-lines').innerHTML=returnLineRows();bindReturnLineButtons()}));
 }
 let sal=null,salTab='invoices',salInvoices=[],salProformas=[],salCustomers=[],salReceipts=[],salCheques=[],salReturns=[],salReminders=[],salSettings=null;
 let salDailyReport=null;
 let editingCustomer=null,customerDetail=null,editingSale=null,saleLines=[{productId:'',quantity:'1',unitPriceToman:'',lineDiscountToman:'0'}];
 let editingProforma=null;
 let editingSaleReturn=null,saleReturnDetail=null,saleReturnLines=[{originalItemId:'',quantity:'1'}];
 let customerRequestId='',saleRequestId='',proformaRequestId='',receiptRequestId='',chequeRequestId='',saleReturnRequestId='';
 const salFilter={q:'',status:'',customerId:''};
 const saleBalanceHtml=v=>v>0?'<span class="balance-payable">طلب ما از مشتری '+moneyFa(v)+'</span>':v<0?'<span class="balance-credit">طلب مشتری از ما '+moneyFa(Math.abs(v))+'</span>':'<span>تسویه</span>';
 const chequeStatusFa=s=>({pending:'در انتظار وصول',cleared:'وصول‌شده',bounced:'برگشت‌خورده'})[s]||s;
 let saleFormOpen=false,activeFormalDoc=null;
 const cleanNumStr=v=>String(v??'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٬،\s]/g,'');
 function salAllCustomers(){return sal&&Array.isArray(sal.customers)&&sal.customers.length?sal.customers:salCustomers}
 function defaultSaleCustomerId(){
  const list=salAllCustomers().filter(x=>x.status==='active');
  return (list.find(x=>x.isSystemDefault)||list[0]||{}).id||'';
 }
 function salCustomerOptions(selected,activeOnly){
  const src=activeOnly?salAllCustomers().filter(x=>x.status==='active'):salAllCustomers();
  return src.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===selected?' selected':'')+'>'+esc(x.name)+(x.isSystemDefault?' (پیش‌فرض)':(!activeOnly&&x.status!=='active'?' - '+docStatusFa(x.status):''))+'</option>').join('');
 }
 function salWarehouseOptions(selected){return sal.warehouses.filter(x=>x.status==='active').map(x=>'<option value="'+esc(x.id)+'"'+(x.id===selected?' selected':'')+'>'+esc(x.name)+(x.isDefault?' (پیش‌فرض)':'')+'</option>').join('')}
 function salProductOptions(selected){return '<option value="">انتخاب کالا</option>'+sal.products.filter(x=>x.status==='active').map(x=>'<option value="'+esc(x.id)+'"'+(x.id===selected?' selected':'')+'>'+esc(x.name)+' (موجودی: '+qtyFa(x.totalQtyMilli)+' '+esc(x.unitName)+')</option>').join('')}
 function calcSaleTotals(lines,docDiscount,taxPct,shipping,otherCharges){
  let sub=0,lineDisc=0;
  for(const l of lines){
   const q=numInput(l.quantity),p=numInput(l.unitPriceToman),d=numInput(l.lineDiscountToman);
   sub+=Math.round(q*p);lineDisc+=d;
  }
  const afterDisc=Math.max(0,sub-lineDisc-numInput(docDiscount));
  const tax=Math.round((afterDisc*numInput(taxPct))/100);
  const grand=Math.max(0,afterDisc+tax+numInput(shipping)+numInput(otherCharges));
  return {sub,lineDisc,docDisc:numInput(docDiscount),tax,ship:numInput(shipping),other:numInput(otherCharges),grand};
 }
 function updateSalePaymentUi(grand){
  const form=$('#sale-form');if(!form)return;
  const pm=form.querySelector('[name=paymentMethod]')?.value||'instant_cash';
  const custId=form.querySelector('[name=customerId]')?.value||'';
  const cust=salCustomers.find(x=>x.id===custId)||null;
  const box=$('#sale-payment-status');
  const chBox=$('#sale-cheque-fields');
  if(chBox)chBox.classList.toggle('hidden',pm!=='cheque');
  if(!box)return;
  const isInstant=pm==='instant_cash'||pm==='instant_card'||pm==='instant_transfer';
  if(isInstant){
   box.innerHTML='<div class="pay-status-box pay-status-ok"><b>پرداخت و تسویه آنی در محل:</b> پس از نهایی‌سازی، دریافت وجه به‌صورت خودکار ثبت می‌شود، مانده این فاکتور صفر خواهد بود و سقف اعتبار مشتری اشغال نمی‌شود.</div>';
   return;
  }
  if(!cust){box.innerHTML='';return}
  if(cust.isSystemDefault){
   box.innerHTML='<div class="pay-status-box pay-status-bad"><b>فروش نسیه یا چکی برای «مشتری عمومی (گذری)» مجاز نیست.</b><span>برای فروش گذری روش پرداخت را روی «پرداخت و تسویه آنی در محل» بگذارید یا یک مشتری ثبت‌شده انتخاب کنید.</span></div>';
   return;
  }
  const curBal=Number(cust.balanceToman||0);
  const limit=Number(cust.creditLimitToman||0);
  const afterBal=curBal+Number(grand||0);
  const meta='<div class="pay-status-meta"><span>مانده فعلی مشتری: <b>'+moneyFa(curBal)+'</b></span><span>سقف مجاز اعتبار: <b>'+(limit>0?moneyFa(limit):'تعیین‌نشده')+'</b></span><span>مانده پس از این فاکتور: <b>'+moneyFa(afterBal)+'</b></span></div>';
  if(limit>0&&afterBal>limit){
   const over=afterBal-limit;
   box.innerHTML='<div class="pay-status-box pay-status-bad"><b>هشدار عبور از سقف مجاز مشتری ('+(pm==='cheque'?'فروش چکی':'فروش نسیه')+'):</b>'+meta+'<span>مبلغ <b>'+moneyFa(over)+'</b> بیش از سقف مجاز این مشتری است؛ برای نهایی‌سازی ابتدا سقف اعتبار مشتری را اصلاح کنید یا روش پرداخت را به تسویه آنی تغییر دهید.</span><div class="actions"><button type="button" class="button small secondary" data-goto-customer-limit="'+esc(cust.id)+'">رفتن به پرونده و اصلاح سقف مجاز مشتری</button></div></div>';
  }else if(limit>0){
   const rem=Math.max(0,limit-afterBal);
   box.innerHTML='<div class="pay-status-box pay-status-ok"><b>اعتبار مشتری کافی است ('+(pm==='cheque'?'فروش چکی':'فروش نسیه')+'):</b>'+meta+'<span>باقیمانده سقف مجاز پس از این فاکتور: <b>'+moneyFa(rem)+'</b></span><div class="actions"><button type="button" class="button small secondary" data-goto-customer-limit="'+esc(cust.id)+'">مشاهده / ویرایش سقف مجاز مشتری</button></div></div>';
  }else{
   box.innerHTML='<div class="pay-status-box pay-status-warn"><b>سقف مجاز مشتری تعیین نشده است ('+(pm==='cheque'?'فروش چکی':'فروش نسیه')+'):</b>'+meta+'<span>برای کنترل خودکار بدهی می‌توانید همین الان سقف اعتبار این مشتری را مشخص کنید.</span><div class="actions"><button type="button" class="button small secondary" data-goto-customer-limit="'+esc(cust.id)+'">تعیین سقف مجاز در پرونده مشتری</button></div></div>';
  }
 }
 function updateSaleTotals(){
  const form=$('#sale-form');if(!form)return;
  $$('[data-sale-line]').forEach(row=>{
   const q=numInput(row.querySelector('[name=quantity]').value),p=numInput(row.querySelector('[name=unitPriceToman]').value),d=numInput(row.querySelector('[name=lineDiscountToman]').value);
   const el=row.querySelector('[data-line-total]');
   if(el)el.textContent='جمع ردیف: '+moneyFa(Math.max(0,Math.round(q*p)-d));
  });
  const t=calcSaleTotals(readSaleLines(),form.querySelector('[name=documentDiscountToman]')?.value,form.querySelector('[name=taxPercent]')?.value,form.querySelector('[name=shippingToman]')?.value,form.querySelector('[name=otherChargesToman]')?.value);
  const box=$('#sale-total-bar');if(!box)return;
  const extras=[];
  if(t.lineDisc+t.docDisc>0)extras.push('<div class="sale-total-row"><span>جمع تخفیف</span><b>− '+moneyFa(t.lineDisc+t.docDisc)+'</b></div>');
  if(t.tax>0)extras.push('<div class="sale-total-row"><span>مالیات</span><b>+ '+moneyFa(t.tax)+'</b></div>');
  if(t.ship+t.other>0)extras.push('<div class="sale-total-row"><span>حمل و سایر هزینه‌ها</span><b>+ '+moneyFa(t.ship+t.other)+'</b></div>');
  box.innerHTML=(extras.length?'<div class="sale-total-row"><span>جمع اقلام</span><b>'+moneyFa(t.sub)+'</b></div>'+extras.join(''):'')+'<div class="sale-total-grand"><span>مبلغ نهایی قابل پرداخت</span><b>'+moneyFa(t.grand)+'</b></div>';
  updateSalePaymentUi(t.grand);
 }
 function saleLineRows(lines){
  return lines.map((l,i)=>'<div class="sale-line-card" data-sale-line="'+i+'">'
   +'<label>کالا<select name="productId" required>'+salProductOptions(l.productId)+'</select></label>'
   +'<div class="sale-line-pair"><label>تعداد / مقدار<div class="qty-stepper"><button type="button" data-qty-step="-1" aria-label="کاهش">−</button><input name="quantity" required inputmode="decimal" value="'+esc(faDigits(l.quantity))+'"><button type="button" data-qty-step="1" aria-label="افزایش">+</button></div></label>'
   +'<label>قیمت واحد (تومان)<input name="unitPriceToman" required inputmode="numeric" value="'+esc(faDigits(l.unitPriceToman))+'" placeholder="مثلاً ۳۰۰٬۰۰۰"></label></div>'
   +'<div class="sale-line-foot"><label style="margin:0;flex:1 1 150px">تخفیف ردیف (تومان)<input name="lineDiscountToman" inputmode="numeric" value="'+esc(faDigits(l.lineDiscountToman||0))+'"></label>'
   +'<p class="line-total" data-line-total>جمع ردیف: '+moneyFa(Math.max(0,Math.round(numInput(l.quantity)*numInput(l.unitPriceToman))-numInput(l.lineDiscountToman)))+'</p>'
   +(lines.length>1?'<button type="button" class="button danger small" data-remove-sale-line="'+i+'">حذف ردیف</button>':'')
   +'</div></div>').join('');
 }
 function readSaleLines(){
  return $$('[data-sale-line]').map(row=>({
   productId:row.querySelector('[name=productId]').value,
   quantity:cleanNumStr(row.querySelector('[name=quantity]').value),
   unitPriceToman:cleanNumStr(row.querySelector('[name=unitPriceToman]').value),
   lineDiscountToman:cleanNumStr(row.querySelector('[name=lineDiscountToman]').value)||'0'
  }));
 }
 function formalHtml(f){
  const seller=f.seller||{},buyer=f.buyer||{};
  const lines=Array.isArray(f.lines)?f.lines:[];
  const nFa=v=>moneyFa(v).replace(/\s*تومان$/,'');
  const party=(title,p)=>'<div class="invoice-party"><h3>'+esc(title)+'</h3><div class="invoice-party-body">'
   +'<div><b>'+esc(p.brandName||p.displayName||p.name||'-')+'</b>'+(p.displayName&&p.brandName&&p.displayName!==p.brandName?' ('+esc(p.displayName)+')':'')+'</div>'
   +'<div class="invoice-party-row">'
   +(p.ownerName?'<span>مسئول: '+esc(p.ownerName)+'</span>':'')
   +(p.phone?'<span>تلفن: <b dir="ltr">'+esc(faDigits(p.phone))+'</b></span>':'')
   +'</div>'
   +((p.nationalId||p.economicCode)?'<div class="invoice-party-row">'+(p.nationalId?'<span>شناسه ملی: <b dir="ltr">'+esc(faDigits(p.nationalId))+'</b></span>':'')+(p.economicCode?'<span>کد اقتصادی: <b dir="ltr">'+esc(faDigits(p.economicCode))+'</b></span>':'')+'</div>':'')
   +((p.province||p.city||p.postalCode)?'<div class="invoice-party-row">'+((p.province||p.city)?'<span>'+esc(p.province||'')+(p.province&&p.city?'، ':'')+esc(p.city||'')+'</span>':'')+(p.postalCode?'<span>کد پستی: <b dir="ltr">'+esc(faDigits(p.postalCode))+'</b></span>':'')+'</div>':'')
   +(p.address?'<div>نشانی: '+esc(p.address)+'</div>':'')
   +'</div></div>';
  const mobileCards='<div class="invoice-mobile-items"><div class="inv-m-head"><span>اقلام فاکتور</span><span>'+faDigits(lines.length)+' ردیف</span></div><div class="inv-m-list">'
   +lines.map(x=>'<div class="inv-m-item"><div class="inv-m-top"><span class="inv-m-title"><span class="inv-m-idx">'+faDigits(x.row)+'</span><span>'+esc(x.productName)+'</span></span><span class="inv-m-total">'+moneyFa(x.lineTotalToman)+'</span></div>'
    +'<div class="inv-m-meta"><span>مقدار: <b>'+esc(x.qtyText)+' '+esc(x.unitName)+'</b></span><span>فی: <b>'+moneyFa(x.unitPriceToman)+'</b></span>'
    +(Number(x.lineDiscountToman)?'<span>تخفیف: '+moneyFa(x.lineDiscountToman)+'</span>':'')
    +(Number(x.lineTaxToman)?'<span>مالیات: '+moneyFa(x.lineTaxToman)+'</span>':'')
    +'</div></div>').join('')
   +'</div></div>';
  return '<div class="invoice">'
   +'<div class="invoice-head">'
   +'<div class="invoice-logo-box">'+(seller.logoDataUrl?'<img class="invoice-logo" src="'+seller.logoDataUrl+'" alt="لوگوی شرکت">':'')+'</div>'
   +'<div class="invoice-title-box">'
   +(seller.brandName||seller.displayName?'<div class="invoice-brand">'+esc(seller.brandName||seller.displayName)+'</div>':'')
   +'<div class="invoice-title">'+esc(f.title)+'</div>'
   +'<div class="invoice-subtitle">'+esc(f.documentTypeLabel)+'</div></div>'
   +'<div class="invoice-meta-box">'
   +'<div><span>شماره فاکتور:</span><b dir="ltr">'+esc(f.displayNumber)+'</b></div>'
   +'<div><span>تاریخ صدور:</span><b>'+esc(f.jalaliIssueDate)+'</b></div>'
   +(f.jalaliDueDate?'<div><span>سررسید:</span><b>'+esc(f.jalaliDueDate)+'</b></div>':'')
   +(f.jalaliValidUntil?'<div><span>اعتبار تا:</span><b>'+esc(f.jalaliValidUntil)+'</b></div>':'')
   +'<div><span>وضعیت:</span><b>'+esc(docStatusFa(f.status))+'</b></div>'
   +(f.paymentMethodLabel?'<div><span>نحوه پرداخت:</span><b>'+esc(f.paymentMethodLabel)+'</b></div>':'')
   +'</div></div>'
   +'<div class="invoice-parties">'+party('مشخصات فروشنده',seller)+party('مشخصات خریدار',buyer)+'</div>'
   +mobileCards
   +'<div class="invoice-table-wrap"><table><thead><tr><th class="col-row">ردیف</th><th class="col-desc">شرح کالا / خدمات</th><th class="col-qty">مقدار</th><th class="col-unit">واحد</th><th class="col-price">مبلغ واحد (تومان)</th><th class="col-disc">تخفیف</th><th class="col-tax">مالیات</th><th class="col-total">مبلغ کل (تومان)</th></tr></thead><tbody>'
   +lines.map(x=>'<tr><td>'+faDigits(x.row)+'</td><td class="desc-col">'+esc(x.productName)+'</td><td>'+esc(x.qtyText)+'</td><td>'+esc(x.unitName)+'</td><td>'+nFa(x.unitPriceToman)+'</td><td>'+nFa(x.lineDiscountToman)+'</td><td>'+nFa(x.lineTaxToman)+'</td><td><b>'+nFa(x.lineTotalToman)+'</b></td></tr>').join('')
   +'</tbody></table></div>'
   +'<div class="invoice-bottom">'
   +'<div class="invoice-pay-box">'
   +'<div class="invoice-words"><span>مبلغ به حروف: </span><b>'+esc(f.totalInWords)+'</b></div>'
   +((f.paymentTerms||f.bankAccount||f.sheba)?'<h4>اطلاعات پرداخت و حساب بانکی</h4>'
     +(f.paymentTerms?'<div>شرایط پرداخت: '+esc(f.paymentTerms)+'</div>':'')
     +(f.bankAccount?'<div>شماره حساب: <b dir="ltr">'+esc(faDigits(f.bankAccount))+'</b></div>':'')
     +(f.sheba?'<div>شماره شبا: <b dir="ltr">'+esc(faDigits(f.sheba))+'</b></div>':'')
     :'')
   +(f.notes?'<div>توضیحات: '+esc(f.notes)+'</div>':'')
   +'</div>'
   +'<div class="totals">'
   +'<div><span>جمع کل اقلام</span><b>'+moneyFa(f.subtotalToman)+'</b></div>'
   +(f.lineDiscountToman?'<div><span>تخفیف ردیف‌ها</span><b>− '+moneyFa(f.lineDiscountToman)+'</b></div>':'')
   +(f.documentDiscountToman?'<div><span>تخفیف کلی</span><b>− '+moneyFa(f.documentDiscountToman)+'</b></div>':'')
   +(f.taxToman?'<div><span>مالیات بر ارزش افزوده</span><b>+ '+moneyFa(f.taxToman)+'</b></div>':'')
   +(f.shippingToman?'<div><span>هزینه حمل</span><b>+ '+moneyFa(f.shippingToman)+'</b></div>':'')
   +(f.otherChargesToman?'<div><span>سایر هزینه‌ها</span><b>+ '+moneyFa(f.otherChargesToman)+'</b></div>':'')
   +'<div class="grand"><span>مبلغ نهایی قابل پرداخت</span><b>'+moneyFa(f.totalToman)+'</b></div>'
   +'</div></div>'
   +'<div class="invoice-sign">'
   +'<div class="sign-box"><span class="sign-title">مهر و امضای فروشنده</span>'+(seller.stampDataUrl?'<img class="invoice-stamp" src="'+seller.stampDataUrl+'" alt="مهر شرکت">':'<span class="sign-spacer"></span>')+'<span class="sign-name">'+esc(seller.brandName||seller.displayName||'')+'</span></div>'
   +'<div class="sign-box"><span class="sign-title">مهر و امضای خریدار</span><span class="sign-spacer"></span><span class="sign-name">'+esc(buyer.name||'')+'</span></div>'
   +'</div>'
   +'<p class="invoice-disclaimer">'+esc(f.disclaimer)+'</p></div>';
 }
 function closeFormalModal(){
  const m=document.getElementById('formal-modal');if(m)m.remove();
  document.body.classList.remove('printing-formal');
  activeFormalDoc=null;
 }
 function openFormalStandalone(f){
  const origin=location.origin;
  const w=window.open('','_blank');
  if(!w){msg('مرورگر پنجره جداگانه را بست؛ از دکمه چاپ / ذخیره PDF همین صفحه استفاده کنید');return}
  w.document.open();
  w.document.write('<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(f.title+' '+f.displayNumber)+'</title><link rel="stylesheet" href="'+origin+'/assets/app.css?v=${ASSET_VERSION}"></head><body class="standalone-body"><div class="standalone-wrap">'+formalHtml(f)+'<div class="standalone-actions"><button type="button" class="button print-btn" id="standalone-print-btn">چاپ / ذخیره PDF (A4)</button></div></div></body></html>');
  w.document.close();
  const pb=w.document.getElementById('standalone-print-btn');
  if(pb)pb.addEventListener('click',()=>{w.focus();w.print()});
 }
 function normalizeWaPhone(raw){
  let s=String(raw||'').trim();
  const fa='۰۱۲۳۴۵۶۷۸۹',ar='٠١٢٣٤٥٦٧٨٩';
  for(let i=0;i<10;i++){s=s.split(fa[i]).join(String(i)).split(ar[i]).join(String(i))}
  let d='';
  for(let i=0;i<s.length;i++){const c=s[i];if(c>='0'&&c<='9')d+=c}
  if(d.startsWith('0098'))d=d.slice(2);
  if(d.startsWith('98')&&d.length===12&&d[2]==='9')return d;
  if(d.startsWith('09')&&d.length===11)return '98'+d.slice(1);
  if(d.startsWith('9')&&d.length===10)return '98'+d;
  return '';
 }
 function buildInvoiceShareText(f){
  const NL=String.fromCharCode(10);
  const seller=f.seller||{},buyer=f.buyer||{};
  const lines=Array.isArray(f.lines)?f.lines:[];
  const t=f.totals||{};
  const grand=Number(t.totalToman!==undefined?t.totalToman:(f.totalToman!==undefined?f.totalToman:lines.reduce((a,x)=>a+Number(x.lineTotalToman||0),0)));
  const out=[
   (f.title||'فاکتور فروش')+' '+String(f.displayNumber||''),
   'فروشنده: '+(seller.brandName||seller.displayName||''),
   'خریدار: '+(buyer.name||buyer.displayName||'-'),
   'تاریخ صدور: '+(f.jalaliIssueDate||'')
  ];
  if(f.paymentMethodLabel)out.push('نحوه پرداخت: '+f.paymentMethodLabel);
  if(f.jalaliDueDate)out.push('تاریخ سررسید: '+f.jalaliDueDate);
  if(f.jalaliValidUntil)out.push('اعتبار پیش‌فاکتور تا: '+f.jalaliValidUntil);
  if(lines.length){
   out.push('────────────────');
   lines.slice(0,12).forEach(x=>{
    out.push(faDigits(x.row)+'. '+x.productName+' ('+x.qtyText+' '+x.unitName+') — '+moneyFa(x.lineTotalToman));
   });
   if(lines.length>12)out.push('… و '+faDigits(lines.length-12)+' قلم دیگر');
  }
  out.push('────────────────');
  out.push('مبلغ قابل پرداخت: '+moneyFa(grand));
  if(f.totalInWords)out.push('به حروف: '+f.totalInWords);
  if(f.bankAccount)out.push('شماره حساب: '+faDigits(f.bankAccount));
  if(f.sheba)out.push('شبا: '+faDigits(f.sheba));
  return out.join(NL);
 }
 function buildPdfFromJpegs(pages){
  const NL=String.fromCharCode(10);
  const enc=new TextEncoder();
  const parts=[];
  let pos=0;
  const pushStr=s=>{const b=enc.encode(s);parts.push(b);pos+=b.length};
  const pushBytes=b=>{parts.push(b);pos+=b.length};
  const offsets=[0];
  const totalObjs=2+pages.length*3;
  const kids=[];
  for(let i=0;i<pages.length;i++)kids.push((3+i*3+2)+' 0 R');
  pushStr('%PDF-1.4'+NL+'%'+String.fromCharCode(226,227,207,211)+NL);
  offsets[1]=pos;
  pushStr('1 0 obj'+NL+'<< /Type /Catalog /Pages 2 0 R >>'+NL+'endobj'+NL);
  offsets[2]=pos;
  pushStr('2 0 obj'+NL+'<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pages.length+' >>'+NL+'endobj'+NL);
  for(let i=0;i<pages.length;i++){
   const pg=pages[i];
   const imgId=3+i*3,cntId=imgId+1,pageId=imgId+2;
   offsets[imgId]=pos;
   pushStr(imgId+' 0 obj'+NL+'<< /Type /XObject /Subtype /Image /Width '+pg.w+' /Height '+pg.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+pg.bytes.length+' >>'+NL+'stream'+NL);
   pushBytes(pg.bytes);
   pushStr(NL+'endstream'+NL+'endobj'+NL);
   const streamStr='q'+NL+'595.28 0 0 841.89 0 0 cm'+NL+'/Im0 Do'+NL+'Q'+NL;
   const streamBytes=enc.encode(streamStr);
   offsets[cntId]=pos;
   pushStr(cntId+' 0 obj'+NL+'<< /Length '+streamBytes.length+' >>'+NL+'stream'+NL);
   pushBytes(streamBytes);
   pushStr('endstream'+NL+'endobj'+NL);
   offsets[pageId]=pos;
   pushStr(pageId+' 0 obj'+NL+'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+imgId+' 0 R >> >> /Contents '+cntId+' 0 R >>'+NL+'endobj'+NL);
  }
  const xrefPos=pos;
  pushStr('xref'+NL+'0 '+(totalObjs+1)+NL+'0000000000 65535 f '+NL);
  for(let i=1;i<=totalObjs;i++){
   pushStr(String(offsets[i]).padStart(10,'0')+' 00000 n '+NL);
  }
  pushStr('trailer'+NL+'<< /Size '+(totalObjs+1)+' /Root 1 0 R >>'+NL+'startxref'+NL+xrefPos+NL+'%%EOF');
  const out=new Uint8Array(pos);
  let off=0;
  for(const p of parts){out.set(p,off);off+=p.length}
  return out;
 }
 function loadImgOptional(src){
  return new Promise(res=>{
   if(!src){res(null);return}
   const im=new Image();
   im.onload=()=>res(im);
   im.onerror=()=>res(null);
   im.src=src;
  });
 }
 function canvasWrapText(ctx,text,maxW,maxLines){
  const raw=String(text||'').trim();
  if(!raw)return [];
  const words=raw.split(' ').filter(Boolean);
  const res=[];let cur='';
  for(const w of words){
   const next=cur?cur+' '+w:w;
   if(ctx.measureText(next).width<=maxW){cur=next}
   else{if(cur)res.push(cur);cur=w}
  }
  if(cur)res.push(cur);
  if(maxLines&&res.length>maxLines){
   const cut=res.slice(0,maxLines);
   cut[maxLines-1]=cut[maxLines-1]+'…';
   return cut;
  }
  return res;
 }
 async function generateFormalPdfFile(f){
  try{
   if(document.fonts&&document.fonts.ready){
    try{await Promise.all([document.fonts.load('400 20px Vazirmatn'),document.fonts.load('700 24px Vazirmatn')])}catch{}
    await document.fonts.ready;
   }
  }catch{}
  const seller=f.seller||{},buyer=f.buyer||{};
  const lines=Array.isArray(f.lines)?f.lines:[];
  const t=f.totals||{};
  const numOf=(k,fb)=>Number(t[k]!==undefined?t[k]:(f[k]!==undefined?f[k]:fb));
  const subTotal=numOf('subtotalToman',lines.reduce((a,x)=>a+Number(x.lineTotalToman||0),0));
  const lineDisc=numOf('lineDiscountToman',0);
  const docDisc=numOf('documentDiscountToman',0);
  const taxToman=numOf('taxToman',0);
  const shipToman=numOf('shippingToman',0);
  const otherToman=numOf('otherChargesToman',0);
  const grandTotal=numOf('totalToman',subTotal);
  const nFa=v=>moneyFa(v).replace(' تومان','').trim();
  const [logoImg,stampImg]=await Promise.all([
   loadImgOptional(seller.logoDataUrl||''),
   loadImgOptional(seller.stampDataUrl||f.stampDataUrl||'')
  ]);

  const W=1240,H=1754,M=48,INNER=W-M*2;
  const FONT='Vazirmatn, Tahoma, sans-serif';
  const pages=[];
  let cv=null,ctx=null,y=0,pageNum=0;

  const startPage=isCont=>{
   pageNum++;
   cv=document.createElement('canvas');cv.width=W;cv.height=H;
   ctx=cv.getContext('2d');
   ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);
   ctx.strokeStyle='#cbd5e1';ctx.lineWidth=2;ctx.strokeRect(M-8,M-8,INNER+16,H-(M-8)*2);
   ctx.direction='rtl';ctx.textBaseline='top';
   if(isCont){
    ctx.fillStyle='#f8fafc';ctx.fillRect(M,M,INNER,58);
    ctx.strokeStyle='#0f172a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(M,M+58);ctx.lineTo(W-M,M+58);ctx.stroke();
    ctx.fillStyle='#0f172a';ctx.font='700 22px '+FONT;ctx.textAlign='right';
    ctx.fillText((f.title||'فاکتور')+' — '+String(f.displayNumber||'')+' (ادامه صفحه '+faDigits(pageNum)+')',W-M-14,M+16);
    y=M+72;
   }else{
    y=M;
   }
  };
  const finishPage=async()=>{
   ctx.fillStyle='#64748b';ctx.font='400 15px '+FONT;ctx.textAlign='center';
   ctx.fillText('صادرشده توسط سامانه انبارفی — صفحه '+faDigits(pageNum),W/2,H-M-18);
   const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',0.9));
   const bytes=new Uint8Array(await blob.arrayBuffer());
   pages.push({w:W,h:H,bytes});
  };
  const drawTableHeader=()=>{
   const cols=[
    {label:'ردیف',w:58,x:W-M},{label:'شرح کالا / خدمات',w:382,x:W-M-58},
    {label:'مقدار',w:88,x:W-M-440},{label:'واحد',w:84,x:W-M-528},
    {label:'فی (تومان)',w:140,x:W-M-612},{label:'تخفیف',w:110,x:W-M-752},
    {label:'مالیات',w:110,x:W-M-862},{label:'مبلغ کل (تومان)',w:172,x:W-M-972}
   ];
   ctx.fillStyle='#0f172a';ctx.fillRect(M,y,INNER,46);
   ctx.fillStyle='#ffffff';ctx.font='700 17px '+FONT;ctx.textAlign='center';
   cols.forEach(c=>ctx.fillText(c.label,c.x-c.w/2,y+13));
   y+=46;
   return cols;
  };

  startPage(false);
  ctx.fillStyle='#f8fafc';ctx.fillRect(M,y,INNER,168);
  ctx.strokeStyle='#0f172a';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(M,y+168);ctx.lineTo(W-M,y+168);ctx.stroke();
  if(logoImg){
   const maxL=132,sc=Math.min(maxL/logoImg.width,maxL/logoImg.height);
   const lw=logoImg.width*sc,lh=logoImg.height*sc;
   ctx.drawImage(logoImg,W-M-16-lw,y+(168-lh)/2,lw,lh);
  }
  ctx.textAlign='center';ctx.fillStyle='#0f172a';ctx.font='700 30px '+FONT;
  ctx.fillText(String(seller.brandName||seller.displayName||''),W/2,y+24);
  ctx.fillStyle='#1d4ed8';ctx.font='700 24px '+FONT;
  ctx.fillText(String(f.title||'فاکتور فروش'),W/2,y+68);
  ctx.fillStyle='#64748b';ctx.font='400 16px '+FONT;
  ctx.fillText(String(f.documentTypeLabel||''),W/2,y+106);

  ctx.fillStyle='#ffffff';ctx.strokeStyle='#cbd5e1';ctx.lineWidth=1.5;
  ctx.fillRect(M+14,y+14,296,140);ctx.strokeRect(M+14,y+14,296,140);
  const metaRows=[
   ['شماره:',String(f.displayNumber||'-')],
   ['تاریخ:',String(f.jalaliIssueDate||'-')],
   f.jalaliDueDate?['سررسید:',String(f.jalaliDueDate)]:(f.jalaliValidUntil?['اعتبار تا:',String(f.jalaliValidUntil)]:null),
   f.paymentMethodLabel?['پرداخت:',String(f.paymentMethodLabel)]:null
  ].filter(Boolean);
  let my=y+22;
  ctx.font='400 15px '+FONT;ctx.textAlign='right';
  metaRows.slice(0,4).forEach(([k,v])=>{
   ctx.fillStyle='#64748b';ctx.fillText(k,M+298,my);
   ctx.fillStyle='#0f172a';ctx.font='700 15px '+FONT;
   const vShort=v.length>26?v.slice(0,25)+'…':v;
   ctx.fillText(vShort,M+235,my);
   ctx.font='400 15px '+FONT;my+=31;
  });
  y+=182;

  const partyLines=p=>{
   const arr=[];
   arr.push({b:true,t:String(p.brandName||p.displayName||p.name||'-')});
   const r1=[p.ownerName?'مسئول: '+p.ownerName:'',p.phone?'تلفن: '+faDigits(p.phone):''].filter(Boolean).join('   |   ');
   if(r1)arr.push({b:false,t:r1});
   const r2=[p.nationalId?'شناسه ملی: '+faDigits(p.nationalId):'',p.economicCode?'کد اقتصادی: '+faDigits(p.economicCode):''].filter(Boolean).join('   |   ');
   if(r2)arr.push({b:false,t:r2});
   const loc=[p.province,p.city].filter(Boolean).join('، ');
   const r3=[loc,p.postalCode?'کد پستی: '+faDigits(p.postalCode):''].filter(Boolean).join('   |   ');
   if(r3)arr.push({b:false,t:r3});
   if(p.address){
    ctx.font='400 15px '+FONT;
    canvasWrapText(ctx,'نشانی: '+p.address,526,2).forEach(ln=>arr.push({b:false,t:ln}));
   }
   return arr;
  };
  const sLines=partyLines(seller),bLines=partyLines(buyer);
  const boxH=Math.max(126,46+Math.max(sLines.length,bLines.length)*25+12);
  const halfW=(INNER-14)/2;
  const drawPartyBox=(title,xLeft,arr)=>{
   ctx.fillStyle='#f8fafc';ctx.fillRect(xLeft,y,halfW,34);
   ctx.strokeStyle='#cbd5e1';ctx.lineWidth=1.5;ctx.strokeRect(xLeft,y,halfW,boxH);
   ctx.fillStyle='#0f172a';ctx.font='700 16px '+FONT;ctx.textAlign='right';
   ctx.fillText(title,xLeft+halfW-12,y+8);
   let py=y+42;
   arr.forEach(item=>{
    ctx.font=(item.b?'700 16px ':'400 15px ')+FONT;
    ctx.fillStyle=item.b?'#0f172a':'#334155';
    ctx.fillText(item.t,xLeft+halfW-12,py);
    py+=25;
   });
  };
  drawPartyBox('مشخصات فروشنده',M+halfW+14,sLines);
  drawPartyBox('مشخصات خریدار',M,bLines);
  y+=boxH+16;

  let cols=drawTableHeader();
  for(let idx=0;idx<lines.length;idx++){
   const ln=lines[idx];
   ctx.font='400 16px '+FONT;
   const nameLines=canvasWrapText(ctx,String(ln.productName||''),362,3);
   const rowH=Math.max(42,nameLines.length*23+18);
   if(y+rowH>H-M-60){
    await finishPage();
    startPage(true);
    cols=drawTableHeader();
   }
   ctx.fillStyle=idx%2===0?'#ffffff':'#f8fafc';
   ctx.fillRect(M,y,INNER,rowH);
   ctx.strokeStyle='#cbd5e1';ctx.lineWidth=1;
   ctx.strokeRect(M,y,INNER,rowH);
   cols.forEach(c=>{ctx.beginPath();ctx.moveTo(c.x-c.w,y);ctx.lineTo(c.x-c.w,y+rowH);ctx.stroke()});
   ctx.fillStyle='#0f172a';ctx.font='400 16px '+FONT;ctx.textAlign='center';
   const midY=y+(rowH-18)/2;
   ctx.fillText(faDigits(ln.row||idx+1),cols[0].x-cols[0].w/2,midY);
   ctx.textAlign='right';
   nameLines.forEach((nl,ni)=>ctx.fillText(nl,cols[1].x-10,y+10+ni*23));
   ctx.textAlign='center';
   ctx.fillText(String(ln.qtyText||''),cols[2].x-cols[2].w/2,midY);
   ctx.fillText(String(ln.unitName||''),cols[3].x-cols[3].w/2,midY);
   ctx.fillText(nFa(ln.unitPriceToman||0),cols[4].x-cols[4].w/2,midY);
   ctx.fillText(nFa(ln.lineDiscountToman||0),cols[5].x-cols[5].w/2,midY);
   ctx.fillText(nFa(ln.lineTaxToman||0),cols[6].x-cols[6].w/2,midY);
   ctx.font='700 16px '+FONT;
   ctx.fillText(nFa(ln.lineTotalToman||0),cols[7].x-cols[7].w/2,midY);
   y+=rowH;
  }
  y+=18;

  const summaryRows=[['جمع اقلام',moneyFa(subTotal)]];
  if(lineDisc)summaryRows.push(['تخفیف ردیف',moneyFa(lineDisc)]);
  if(docDisc)summaryRows.push(['تخفیف کلی',moneyFa(docDisc)]);
  if(taxToman)summaryRows.push(['مالیات',moneyFa(taxToman)]);
  if(shipToman)summaryRows.push(['هزینه حمل',moneyFa(shipToman)]);
  if(otherToman)summaryRows.push(['سایر هزینه‌ها',moneyFa(otherToman)]);
  const bottomNeed=Math.max(185,summaryRows.length*32+64)+210;
  if(y+bottomNeed>H-M-36){
   await finishPage();
   startPage(true);
  }

  const totW=430,payW=INNER-totW-14;
  const totH=Math.max(170,summaryRows.length*32+62);
  ctx.fillStyle='#f8fafc';ctx.fillRect(M,y,totW,totH);
  ctx.strokeStyle='#cbd5e1';ctx.lineWidth=1.5;ctx.strokeRect(M,y,totW,totH);
  let ty=y+12;
  summaryRows.forEach(([k,v])=>{
   ctx.font='400 16px '+FONT;ctx.fillStyle='#475569';ctx.textAlign='right';ctx.fillText(k,M+totW-14,ty);
   ctx.font='700 16px '+FONT;ctx.fillStyle='#0f172a';ctx.textAlign='left';ctx.fillText(v,M+14,ty);
   ty+=31;
  });
  ctx.fillStyle='#eff6ff';ctx.fillRect(M+2,y+totH-52,totW-4,50);
  ctx.strokeStyle='#1d4ed8';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(M,y+totH-52);ctx.lineTo(M+totW,y+totH-52);ctx.stroke();
  ctx.font='700 18px '+FONT;ctx.fillStyle='#1e3a8a';ctx.textAlign='right';ctx.fillText('مبلغ قابل پرداخت',M+totW-14,y+totH-36);
  ctx.textAlign='left';ctx.fillText(moneyFa(grandTotal),M+14,y+totH-36);

  const payX=M+totW+14;
  ctx.fillStyle='#ffffff';ctx.fillRect(payX,y,payW,totH);
  ctx.strokeStyle='#cbd5e1';ctx.lineWidth=1.5;ctx.strokeRect(payX,y,payW,totH);
  let py=y+14;
  ctx.textAlign='right';
  if(f.totalInWords){
   ctx.font='700 16px '+FONT;ctx.fillStyle='#0f172a';
   canvasWrapText(ctx,'مبلغ به حروف: '+f.totalInWords,payW-28,2).forEach(ln=>{ctx.fillText(ln,payX+payW-14,py);py+=26});
   py+=6;
  }
  ctx.font='400 15px '+FONT;ctx.fillStyle='#334155';
  const payMeta=[
   f.paymentTerms?'شرایط پرداخت: '+f.paymentTerms:'',
   f.bankAccount?'شماره حساب: '+faDigits(f.bankAccount):'',
   f.sheba?'شماره شبا: '+faDigits(f.sheba):'',
   f.notes?'توضیحات: '+f.notes:''
  ].filter(Boolean);
  payMeta.forEach(item=>{
   canvasWrapText(ctx,item,payW-28,2).forEach(ln=>{if(py<y+totH-22){ctx.fillText(ln,payX+payW-14,py);py+=24}});
  });
  y+=totH+22;

  const sigH=168,sigW=(INNER-14)/2;
  ctx.strokeStyle='#cbd5e1';ctx.lineWidth=1.5;
  ctx.strokeRect(M+sigW+14,y,sigW,sigH);
  ctx.strokeRect(M,y,sigW,sigH);
  ctx.fillStyle='#0f172a';ctx.font='700 16px '+FONT;ctx.textAlign='center';
  ctx.fillText('مهر و امضای فروشنده',M+sigW+14+sigW/2,y+12);
  ctx.fillText('مهر و امضای خریدار',M+sigW/2,y+12);
  if(stampImg){
   const maxSw=180,maxSh=116,sc=Math.min(maxSw/stampImg.width,maxSh/stampImg.height);
   const sw=stampImg.width*sc,sh=stampImg.height*sc;
   ctx.drawImage(stampImg,M+sigW+14+(sigW-sw)/2,y+40+(120-sh)/2,sw,sh);
  }

  await finishPage();
  const pdfBytes=buildPdfFromJpegs(pages);
  const cleanNum=String(f.displayNumber||'doc').replace(/[^0-9A-Za-z_-]+/g,'-')||'doc';
  const prefix=String(f.title||'').includes('پیش')?'proforma':'invoice';
  return new File([pdfBytes],prefix+'-'+cleanNum+'.pdf',{type:'application/pdf'});
 }
 function triggerBlobDownload(file){
  const u=URL.createObjectURL(file);
  const a=document.createElement('a');
  a.href=u;a.download=file.name||'invoice.pdf';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),4000);
 }
 async function shareFormalPdf(kind,id,existingFormal,downloadOnly){
  try{
   const f=existingFormal||(await api('/api/sales/'+kind+'/'+id+'/formal')).formal;
   msg('در حال آماده‌سازی فایل PDF...',true);
   const file=await generateFormalPdfFile(f);
   const title=(f.title||'فاکتور')+' '+String(f.displayNumber||'');
   const text=buildInvoiceShareText(f);
   if(!downloadOnly&&navigator.share){
    let canFiles=false;
    try{canFiles=Boolean(navigator.canShare&&navigator.canShare({files:[file]}))}catch{}
    if(canFiles){
     try{
      await navigator.share({title,text,files:[file]});
      msg('فایل PDF با موفقیت به اشتراک گذاشته شد',true);
      return;
     }catch(err){
      if(err&&err.name==='AbortError')return;
     }
    }
   }
   triggerBlobDownload(file);
   msg('فایل PDF ذخیره شد؛ می‌توانید مستقیم در واتساپ یا پیام‌رسان ارسال کنید',true);
  }catch(err){msg(err.message||'ساخت فایل PDF ناموفق بود')}
 }
 async function sendFormalWhatsApp(kind,id,existingFormal){
  try{
   const f=existingFormal||(await api('/api/sales/'+kind+'/'+id+'/formal')).formal;
   const phone=normalizeWaPhone(f.buyer&&f.buyer.phone);
   const text=buildInvoiceShareText(f);
   const url=phone
    ? 'https://wa.me/'+phone+'?text='+encodeURIComponent(text)
    : 'https://wa.me/?text='+encodeURIComponent(text);
   const win=window.open(url,'_blank','noopener,noreferrer');
   if(!win)window.location.href=url;
   if(!phone)msg('برای این مشتری شماره موبایل معتبر ثبت نشده؛ مخاطب را در واتساپ انتخاب کنید',true);
  }catch(err){msg(err.message||'باز کردن واتساپ ناموفق بود')}
 }
 async function openFormal(kind,id){
  try{
   const d=await api('/api/sales/'+kind+'/'+id+'/formal');
   const f=d.formal;activeFormalDoc=f;
   closeFormalModal();activeFormalDoc=f;
   const modal=document.createElement('div');
   modal.id='formal-modal';modal.className='formal-modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');
   modal.innerHTML='<div class="formal-modal-box">'
    +'<div class="formal-modal-bar"><b>'+esc(f.title+' — '+f.displayNumber)+'</b><div class="formal-modal-actions">'
    +'<button type="button" class="button small" id="formal-share-pdf-btn">'+icon('receiptText')+'اشتراک‌گذاری PDF</button>'
    +'<button type="button" class="button small btn-wa" id="formal-whatsapp-btn">ارسال به واتساپ</button>'
    +'<button type="button" class="button secondary small" id="formal-download-pdf-btn">دانلود PDF</button>'
    +'<button type="button" class="button secondary small" id="formal-print-btn">چاپ</button>'
    +'<button type="button" class="button secondary small" id="formal-tab-btn">صفحه جداگانه</button>'
    +'<button type="button" class="button danger small" id="formal-close-btn">بستن</button>'
    +'</div></div><div class="formal-sheet-wrap">'+formalHtml(f)+'</div></div>';
   document.body.appendChild(modal);
   modal.addEventListener('click',e=>{if(e.target===modal)closeFormalModal()});
   modal.querySelector('#formal-close-btn').addEventListener('click',closeFormalModal);
   modal.querySelector('#formal-tab-btn').addEventListener('click',()=>openFormalStandalone(f));
   modal.querySelector('#formal-share-pdf-btn').addEventListener('click',()=>shareFormalPdf(kind,id,f,false));
   modal.querySelector('#formal-download-pdf-btn').addEventListener('click',()=>shareFormalPdf(kind,id,f,true));
   modal.querySelector('#formal-whatsapp-btn').addEventListener('click',()=>sendFormalWhatsApp(kind,id,f));
   modal.querySelector('#formal-print-btn').addEventListener('click',async()=>{
    const prevTitle=document.title;
    document.title=f.title+' '+f.displayNumber;
    document.body.classList.add('printing-formal');
    let cleaned=false;
    const cleanup=()=>{if(cleaned)return;cleaned=true;document.body.classList.remove('printing-formal');document.title=prevTitle;window.removeEventListener('afterprint',cleanup);window.removeEventListener('focus',onFocus)};
    const onFocus=()=>setTimeout(cleanup,400);
    window.addEventListener('afterprint',cleanup);
    try{if(document.fonts&&document.fonts.ready)await document.fonts.ready}catch{}
    setTimeout(()=>{window.print();window.addEventListener('focus',onFocus,{once:true})},120);
   });
  }catch(e){msg(e.message)}
 }
 function saleInvoicesHtml(){
  const e=editingSale||{};
  const defaultWarehouseObj=sal.warehouses.find(x=>x.isDefault&&x.status==='active')||sal.warehouses.find(x=>x.status==='active')||{};
  const selectedWarehouseId=e.warehouseId||defaultWarehouseObj.id||'';
  const selectedWarehouseName=(sal.warehouses.find(x=>x.id===selectedWarehouseId)||defaultWarehouseObj).name||'';
  const selectedCustomerId=e.customerId||defaultSaleCustomerId();
  const selectedPm=e.paymentMethod||'instant_cash';
  const hasExtras=!!(e.dueDate||e.documentDiscountToman||e.taxBps||e.shippingToman||e.otherChargesToman||e.paymentTerms||e.notes);
  const t=calcSaleTotals(saleLines,e.documentDiscountToman||0,e.taxBps?e.taxBps/100:0,e.shippingToman||0,e.otherChargesToman||0);
  const pmOptions=[['instant_cash','پرداخت و تسویه آنی در محل (نقدی)'],['instant_card','پرداخت و تسویه آنی در محل (کارت‌خوان)'],['instant_transfer','پرداخت و تسویه آنی در محل (کارت‌به‌کارت / واریز)'],['credit','نسیه (اعتباری — ارجاع به سقف مجاز مشتری)'],['cheque','چکی (ارجاع به سقف مجاز مشتری)']].map(([v,l])=>'<option value="'+v+'"'+(selectedPm===v?' selected':'')+'>'+l+'</option>').join('');
  const pmBadge=x=>x.isInstantPayment?'<span class="pill ok">تسویه آنی در محل</span>':x.paymentMethod==='cheque'?'<span class="pill">چکی</span>':'<span class="pill warn">نسیه</span>';
  const form='<details class="panel" id="sale-panel" '+(editingSale||saleFormOpen||!salInvoices.length?'open':'')+'><summary>'+icon(editingSale?'pencil':'plus')+' '+(editingSale?'ویرایش پیش‌نویس فاکتور فروش':'ثبت فاکتور فروش')+'</summary>'
  +'<form id="sale-form" class="form"><div class="sale-layout"><div class="sale-main">'
  +'<div class="form-grid">'
  +'<div class="sale-cust-row"><label>مشتری<select name="customerId" required>'+salCustomerOptions(selectedCustomerId,true)+'</select></label><button type="button" class="button secondary small" id="sale-quick-cust-btn">+ مشتری جدید</button></div>'
  +'<label>تاریخ فاکتور<input name="invoiceDate" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" required value="'+esc(isoToJalali(e.invoiceDate||todayInput()))+'"></label></div>'
  +'<div id="sale-quick-cust-box" class="quick-cust-box hidden"><h4>افزودن سریع مشتری جدید (بدون خروج از فاکتور)</h4><div class="form-grid">'
  +'<label>نام مشتری<input type="text" id="qc-name" maxlength="160" placeholder="مثلاً فروشگاه بهار"></label>'
  +'<label>شماره تماس<input type="text" id="qc-phone" inputmode="tel" maxlength="30" placeholder="۰۹۱۲..."></label>'
  +'<label>شهر (اختیاری)<input type="text" id="qc-city" maxlength="80" placeholder="سنندج"></label></div>'
  +'<div class="actions"><button type="button" class="button small" id="sale-quick-cust-save">ثبت و انتخاب مشتری</button><button type="button" class="button secondary small" id="sale-quick-cust-cancel">بستن</button></div></div>'
  +'<div class="scan-quick-bar">'
  +'<input type="text" id="sale-barcode-input" class="scan-quick-input" placeholder="بارکد یا کد کالا را اسکن یا وارد کنید..." autocomplete="off">'
  +'<button type="button" class="button secondary small" id="sale-barcode-add">افزودن</button>'
  +'<button type="button" class="button small" id="sale-barcode-camera">'+icon('barcode')+'اسکن با دوربین</button></div>'
  +'<div id="sale-scan-box"></div>'
  +'<div id="sale-lines">'+saleLineRows(saleLines)+'</div>'
  +'<div class="actions"><button type="button" class="button secondary small" id="add-sale-line">'+icon('plus')+'افزودن قلم دیگر</button></div>'
  +'</div><div class="sale-side">'
  +'<label>نحوه پرداخت<select name="paymentMethod" id="sale-payment-method" required>'+pmOptions+'</select></label>'
  +'<div id="sale-payment-status"></div>'
  +'<div id="sale-cheque-fields" class="pay-cheque-box'+(selectedPm==='cheque'?'':' hidden')+'"><h4>مشخصات چک (اختیاری — ثبت هم‌زمان هنگام نهایی‌سازی)</h4><div class="form-grid">'
  +'<label>شماره چک<input name="chequeNumber" maxlength="40" placeholder="در صورت ثبت هم‌زمان وارد کنید"></label>'
  +'<label>نام بانک<input name="chequeBankName" maxlength="120" placeholder="مثلاً ملت، ملی..."></label>'
  +'<label>تاریخ سررسید چک<input name="chequeDueDate" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴"></label></div></div>'
  +'<details class="panel" '+(hasExtras?'open':'')+'><summary>جزئیات بیشتر: انبار، سررسید، تخفیف و مالیات'+(selectedWarehouseName?' ('+esc(selectedWarehouseName)+')':'')+'</summary><div class="form-grid">'
  +'<label>انبار فروش<select name="warehouseId" required>'+salWarehouseOptions(selectedWarehouseId)+'</select></label>'
  +'<label>تاریخ سررسید<input name="dueDate" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" value="'+esc(isoToJalali(e.dueDate||''))+'"></label>'
  +'<label>تخفیف کلی (تومان)<input name="documentDiscountToman" inputmode="numeric" value="'+esc(faDigits(e.documentDiscountToman||0))+'"></label>'
  +'<label>درصد مالیات<input name="taxPercent" inputmode="decimal" value="'+esc(faDigits(e.taxBps?e.taxBps/100:0))+'"></label>'
  +'<label>هزینه حمل (تومان)<input name="shippingToman" inputmode="numeric" value="'+esc(faDigits(e.shippingToman||0))+'"></label>'
  +'<label>سایر هزینه‌ها (تومان)<input name="otherChargesToman" inputmode="numeric" value="'+esc(faDigits(e.otherChargesToman||0))+'"></label>'
  +'<label>شرایط پرداخت<input name="paymentTerms" maxlength="500" value="'+esc(e.paymentTerms||'')+'"></label></div>'
  +'<label>توضیح<textarea name="notes" maxlength="1000" rows="2">'+esc(e.notes||'')+'</textarea></label></details>'
  +'<div class="sale-checkout-bar"><div id="sale-total-bar" class="sale-total-bar"><div class="sale-total-grand"><span>مبلغ نهایی قابل پرداخت</span><b>'+moneyFa(t.grand)+'</b></div></div>'
  +'<div class="actions sticky-actions"><button class="button secondary" type="submit" data-finalize="0">ثبت پیش‌نویس</button><button class="button" type="submit" data-finalize="1">'+icon('check')+'ثبت و نهایی‌سازی</button>'+(editingSale?'<button class="button secondary" type="button" id="cancel-edit-sale">لغو ویرایش</button>':'')+'</div></div>'
  +'</div></div></form></details>';
  const list=salInvoices.length?'<div class="compact-grid">'+salInvoices.map(x=>'<article class="compact-card"><h3>'+esc(x.displayNumber)+' <span class="pill '+(x.status==='finalized'?'ok':x.status==='cancelled'?'bad':'warn')+'">'+docStatusFa(x.status)+'</span> '+pmBadge(x)+'</h3><div class="meta"><span>'+esc(x.customerName)+'</span><span>'+esc(x.warehouseName)+'</span><span>'+esc(x.jalaliDate)+'</span><span>'+esc(x.paymentMethodLabel||'')+'</span></div><p><b>'+moneyFa(x.totalToman)+'</b></p>'+(x.status==='finalized'?(x.openToman===0?'<p><span class="pill ok">تسویه‌شده</span></p>':'<p>مانده باز فاکتور: <b>'+moneyFa(x.openToman)+'</b></p>'):'')+'<div class="item-actions"><button class="button secondary small" data-sale-detail="'+esc(x.id)+'">جزئیات</button><button class="button secondary small" data-formal-sale="'+esc(x.id)+'">مشاهده و PDF</button>'+'<button class="button small" data-share-pdf-sale="'+esc(x.id)+'">اشتراک PDF</button><button class="button small btn-wa" data-whatsapp-sale="'+esc(x.id)+'">واتساپ</button>'+(x.status==='draft'?'<button class="button secondary small" data-edit-sale="'+esc(x.id)+'">ویرایش</button><button class="button small" data-finalize-sale="'+esc(x.id)+'">نهایی‌سازی</button>':'')+(x.status==='finalized'?'<button class="button secondary small" data-return-sale="'+esc(x.id)+'">برگشت فروش</button>'+(x.openToman>0?'<button class="button secondary small" data-receipt-customer="'+esc(x.customerId)+'">ثبت دریافت</button>':''):'')+(x.status!=='cancelled'?'<button class="button danger small" data-cancel-sale="'+esc(x.id)+'">لغو با دلیل</button>':'')+'</div><div id="sale-detail-'+esc(x.id)+'"></div></article>').join('')+'</div>':'<p class="message">فاکتور فروشی با این جست‌وجو پیدا نشد</p>';
  return form+list;
 }
 function proformasHtml(){
  const e=editingProforma||{};
  const defaultWarehouse=(sal.warehouses.find(x=>x.isDefault&&x.status==='active')||sal.warehouses.find(x=>x.status==='active')||{}).id||'';
  const form='<details class="panel" id="proforma-panel" '+(editingProforma||!salProformas.length?'open':'')+'><summary>'+icon(editingProforma?'pencil':'plus')+' '+(editingProforma?'ویرایش پیش‌فاکتور':'ثبت پیش‌فاکتور فروش')+'</summary>'
  +'<p class="muted" style="text-align:center">پیش‌فاکتور موجودی و مانده مشتری را تغییر نمی‌دهد و پس از تبدیل، فاکتور فروش جدا نهایی می‌شود</p><form id="proforma-form" class="form"><div class="form-grid">'
  +'<label>مشتری<select name="customerId" required>'+salCustomerOptions(e.customerId,true)+'</select></label>'
  +'<label>انبار<select name="warehouseId" required>'+salWarehouseOptions(e.warehouseId||defaultWarehouse)+'</select></label>'
  +'<label>تاریخ پیش‌فاکتور<input name="proformaDate" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" required value="'+esc(isoToJalali(e.proformaDate||todayInput()))+'"></label>'
  +'<label>اعتبار تا<input name="validUntilDate" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" value="'+esc(isoToJalali(e.validUntilDate||''))+'"></label></div>'
  +'<h3 style="text-align:center">اقلام پیش‌فاکتور</h3><div id="sale-lines">'+saleLineRows(saleLines)+'</div><div class="actions"><button type="button" class="button secondary" id="add-sale-line">'+icon('plus')+'افزودن قلم</button></div>'
  +'<details class="panel"><summary>تخفیف، مالیات و هزینه‌ها</summary><div class="form-grid">'
  +'<label>تخفیف کلی به تومان<input name="documentDiscountToman" inputmode="numeric" value="'+esc(faDigits(e.documentDiscountToman||0))+'"></label>'
  +'<label>درصد مالیات<input name="taxPercent" inputmode="decimal" value="'+esc(faDigits(e.taxBps?e.taxBps/100:0))+'"></label>'
  +'<label>هزینه حمل به تومان<input name="shippingToman" inputmode="numeric" value="'+esc(faDigits(e.shippingToman||0))+'"></label>'
  +'<label>سایر هزینه‌ها به تومان<input name="otherChargesToman" inputmode="numeric" value="'+esc(faDigits(e.otherChargesToman||0))+'"></label>'
  +'<label>شرایط پرداخت<input name="paymentTerms" maxlength="500" value="'+esc(e.paymentTerms||'')+'"></label></div></details>'
  +'<label>توضیح<textarea name="notes" maxlength="1000" rows="2">'+esc(e.notes||'')+'</textarea></label>'
  +'<div class="actions sticky-actions"><button class="button">'+icon('check')+(editingProforma?'ثبت ویرایش پیش‌فاکتور':'ثبت پیش‌فاکتور')+'</button>'+(editingProforma?'<button class="button secondary" type="button" id="cancel-edit-proforma">لغو ویرایش</button>':'')+'</div></form></details>';
  const list=salProformas.length?'<div class="compact-grid">'+salProformas.map(x=>'<article class="compact-card"><h3>'+esc(x.displayNumber)+' <span class="pill '+(x.status==='converted'?'ok':x.status==='cancelled'?'bad':'warn')+'">'+(x.status==='converted'?'تبدیل‌شده':x.status==='cancelled'?'لغوشده':'پیش‌نویس')+'</span></h3><div class="meta"><span>'+esc(x.customerName)+'</span><span>'+esc(x.jalaliDate)+'</span>'+(x.jalaliValidUntil?'<span>اعتبار تا '+esc(x.jalaliValidUntil)+'</span>':'')+'</div><p><b>'+moneyFa(x.totalToman)+'</b></p><div class="item-actions"><button class="button secondary small" data-proforma-detail="'+esc(x.id)+'">جزئیات</button><button class="button secondary small" data-formal-proforma="'+esc(x.id)+'">پیش‌فاکتور و چاپ</button><button class="button small" data-share-pdf-proforma="'+esc(x.id)+'">اشتراک PDF</button><button class="button small btn-wa" data-whatsapp-proforma="'+esc(x.id)+'">واتساپ</button>'+(x.status==='draft'?'<button class="button secondary small" data-edit-proforma="'+esc(x.id)+'">ویرایش</button><button class="button small" data-convert-proforma="'+esc(x.id)+'">تبدیل به فاکتور فروش</button><button class="button danger small" data-cancel-proforma="'+esc(x.id)+'">لغو با دلیل</button>':'')+'</div><div id="proforma-detail-'+esc(x.id)+'"></div></article>').join('')+'</div>':'<p class="message">پیش‌فاکتوری ثبت نشده است</p>';
  return form+list;
 }
 function customersHtml(){
  const e=editingCustomer||{};
  const form='<details class="panel" id="customer-panel" '+(editingCustomer||!salCustomers.length?'open':'')+'><summary>'+icon(editingCustomer?'pencil':'plus')+' '+(editingCustomer?'ویرایش مشتری':'افزودن مشتری')+'</summary><form id="customer-form" class="form" data-wizard="2"><div class="wiz-head" data-wiz-head></div>'
  +'<div class="wiz-step" data-wiz-title="اطلاعات اصلی"><div class="form-grid">'
  +'<label>نام مشتری<input name="name" required maxlength="160" value="'+esc(e.name||'')+'"></label>'
  +'<label>تلفن<input name="phone" inputmode="tel" maxlength="30" value="'+esc(faDigits(e.phone||''))+'"></label>'
  +'<label>شهر<input name="city" maxlength="80" value="'+esc(e.city||'')+'"></label>'
  +'<label>سقف اعتبار به تومان<input name="creditLimitToman" inputmode="numeric" value="'+esc(faDigits(e.creditLimitToman||0))+'"><span class="muted">صفر یعنی بدون سقف؛ فروش بیشتر از سقف در سرور رد می‌شود</span></label></div>'
  +(!editingCustomer?'<label>مانده اول دوره به تومان<input name="openingBalanceToman" inputmode="numeric" value="۰"><span class="muted">عدد مثبت یعنی بدهی مشتری به ما و عدد منفی یعنی طلب مشتری از ما</span></label>':'')+'</div>'
  +'<div class="wiz-step hidden" data-wiz-title="نشانی و اطلاعات تکمیلی"><div class="form-grid">'
  +'<label>کد اقتصادی<input name="economicCode" maxlength="30" value="'+esc(faDigits(e.economicCode||''))+'"></label>'
  +'<label>شناسه ملی<input name="nationalId" maxlength="30" value="'+esc(faDigits(e.nationalId||''))+'"></label></div>'
  +'<label>نشانی<textarea name="address" maxlength="500" rows="2">'+esc(e.address||'')+'</textarea></label>'
  +'<label>توضیح<textarea name="notes" maxlength="1000" rows="2">'+esc(e.notes||'')+'</textarea></label></div>'
  +'<div class="wiz-nav" data-wiz-nav></div><div class="actions" data-wiz-submit><button class="button">'+icon('check')+(editingCustomer?'ثبت ویرایش':'ثبت مشتری')+'</button></div>'
  +(editingCustomer?'<div class="actions" style="margin-top:4px"><button class="button secondary" type="button" id="cancel-edit-customer">لغو ویرایش</button></div>':'')+'</form></details>';
  const hasDefault=salCustomers.some(x=>x.isSystemDefault);
  const walkinBar=hasDefault?'':'<div class="actions" style="margin:10px 0"><button type="button" class="button secondary small" id="ensure-default-customer">'+icon('users')+'ایجاد پروفایل پیش‌فرض «مشتری عمومی (گذری)»</button></div>';
  const list=salCustomers.length?'<div class="compact-grid">'+salCustomers.map(x=>'<article class="compact-card"><h3>'+esc(x.name)+' <span class="pill '+(x.status==='active'?'ok':'warn')+'">'+docStatusFa(x.status)+'</span>'+(x.isSystemDefault?' <span class="pill">پیش‌فرض گذری</span>':'')+'</h3><p>'+saleBalanceHtml(x.balanceToman)+'</p><div class="meta">'+(x.phone?'<span dir="ltr">'+esc(faDigits(x.phone))+'</span>':'')+(x.city?'<span>'+esc(x.city)+'</span>':'')+'<span>فروش نهایی '+faDigits(x.finalizedSales)+'</span></div><div class="item-actions"><button class="button secondary small" data-customer-detail="'+esc(x.id)+'">جزئیات و سابقه</button><button class="button secondary small" data-edit-customer="'+esc(x.id)+'">ویرایش</button>'+(x.isSystemDefault?'':(x.status==='active'?'<button class="button danger small" data-customer-status="'+esc(x.id)+'" data-next="archived">بایگانی</button>':'<button class="button small" data-customer-status="'+esc(x.id)+'" data-next="active">فعال‌سازی دوباره</button>'))+'</div></article>').join('')+'</div>':'<p class="message">مشتری‌ای با این جست‌وجو پیدا نشد</p>';
  return form+walkinBar+customerDetailHtml()+list;
 }
 function customerDetailHtml(){
  if(!customerDetail)return '';
  const x=customerDetail.item;
  return '<section class="detail-box" id="customer-detail"><h2>'+esc(x.name)+'</h2><p style="text-align:center">'+saleBalanceHtml(x.balanceToman)+'</p><div class="meta">'
  +(x.phone?'<span dir="ltr">'+esc(faDigits(x.phone))+'</span>':'')+(x.city?'<span>'+esc(x.city)+'</span>':'')+(x.address?'<span>'+esc(x.address)+'</span>':'')
  +(x.economicCode?'<span>کد اقتصادی '+esc(faDigits(x.economicCode))+'</span>':'')+(x.nationalId?'<span>شناسه ملی '+esc(faDigits(x.nationalId))+'</span>':'')
  +'<span>سقف اعتبار '+moneyFa(x.creditLimitToman)+'</span></div>'
  +(x.notes?'<p style="text-align:center">'+esc(x.notes)+'</p>':'')
  +'<details class="panel"><summary>فاکتورهای فروش این مشتری</summary>'+(customerDetail.invoices.length?customerDetail.invoices.map(i=>'<article class="item"><h3>'+esc(i.displayNumber)+' - '+docStatusFa(i.status)+'</h3><div class="meta"><span>'+esc(i.jalaliDate)+'</span><span>'+moneyFa(i.totalToman)+'</span><span>باز '+moneyFa(i.openToman)+'</span></div></article>').join(''):'<p>فاکتوری نیست</p>')+'</details>'
  +'<details class="panel"><summary>دریافت‌های این مشتری</summary>'+(customerDetail.receipts.length?customerDetail.receipts.map(i=>'<article class="item"><h3>'+moneyFa(i.amountToman)+' - '+(i.kind==='reversal'?'سند برگشت دریافت':docStatusFa(i.status))+'</h3><div class="meta"><span>'+esc(methodFa(i.method))+'</span><span>'+esc(i.jalaliDate)+'</span><span>تخصیص فعال '+moneyFa(i.allocatedToman)+'</span></div></article>').join(''):'<p>دریافتی نیست</p>')+'</details>'
  +'<details class="panel"><summary>چک‌های این مشتری</summary>'+(customerDetail.cheques.length?customerDetail.cheques.map(i=>'<article class="item"><h3>چک '+esc(faDigits(i.chequeNumber))+' - '+chequeStatusFa(i.status)+'</h3><div class="meta"><span>'+moneyFa(i.amountToman)+'</span><span>سررسید '+esc(i.jalaliDueDate)+'</span>'+(i.bankName?'<span>'+esc(i.bankName)+'</span>':'')+'</div></article>').join(''):'<p>چکی نیست</p>')+'</details>'
  +'<details class="panel"><summary>دفتر مانده مشتری</summary>'+(customerDetail.ledger.length?customerDetail.ledger.map(i=>'<article class="item"><h3>'+esc({opening:'مانده اول دوره',sale:'فروش',sale_return:'برگشت فروش',receipt:'دریافت',receipt_reversal:'برگشت دریافت',cheque_cleared:'وصول چک',sale_cancellation:'لغو فروش'}[i.entryType]||i.entryType)+'</h3><div class="meta"><span>'+esc(faDigits(i.occurredDate))+'</span><span>'+(i.signedAmountToman>0?'افزایش طلب ما ':'کاهش طلب ما ')+moneyFa(Math.abs(i.signedAmountToman))+'</span></div></article>').join(''):'<p>گردشی نیست</p>')+'</details></section>';
 }
 function receiptsHtml(){
  const open=salInvoices.filter(x=>x.status==='finalized'&&x.openToman>0);
  const form='<details class="panel" open><summary>'+icon('plus')+' ثبت دریافت وجه از مشتری</summary><form id="receipt-form" class="form" data-wizard="2"><div class="wiz-head" data-wiz-head></div>'
  +'<div class="wiz-step" data-wiz-title="اطلاعات دریافت"><div class="form-grid">'
  +'<label>مشتری<select name="customerId" required>'+salCustomerOptions('',false)+'</select></label>'
  +'<label>مبلغ دریافت به تومان<input name="amountToman" required inputmode="numeric"></label>'
  +'<label>روش دریافت<select name="method"><option value="transfer">انتقال بانکی</option><option value="cash">نقدی</option><option value="card">کارت</option><option value="cheque">چک</option><option value="other">سایر</option></select></label>'
  +'<label>تاریخ دریافت<input name="receiptDate" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" required value="'+isoToJalali(todayInput())+'"></label>'
  +'<label>شماره پیگیری<input name="reference" maxlength="120"></label></div></div>'
  +'<div class="wiz-step hidden" data-wiz-title="تخصیص و توضیح"><div class="form-grid">'
  +'<label>فاکتور باز<select name="allocationInvoiceId"><option value="">خودکار از قدیمی‌ترین فاکتور باز</option>'+open.map(x=>'<option value="'+esc(x.id)+'" data-customer="'+esc(x.customerId)+'">'+esc(x.customerName)+' - '+esc(x.displayNumber)+' - باز '+moneyFa(x.openToman)+'</option>').join('')+'</select></label>'
  +'<label>مبلغ تخصیص به همان فاکتور<input name="allocationAmountToman" inputmode="numeric" placeholder="اگر خالی باشد کل دریافت تا سقف مانده فاکتور"></label></div><p class="muted" style="text-align:center">دریافت اضافه از بدهی، به صورت طلب مشتری از شما در مانده می‌ماند</p>'
  +'<label>توضیح<textarea name="notes" maxlength="1000" rows="2"></textarea></label></div>'
  +'<div class="wiz-nav" data-wiz-nav></div><div class="actions" data-wiz-submit><button class="button">'+icon('check')+'ثبت دریافت</button></div></form></details>';
  const list=salReceipts.length?'<div class="compact-grid">'+salReceipts.map(x=>'<article class="compact-card"><h3>'+esc(x.customerName)+' <span class="pill '+(x.status==='posted'?'ok':'warn')+'">'+(x.kind==='reversal'?'سند برگشت دریافت':x.kind==='cheque_clearance'?'وصول چک':docStatusFa(x.status))+'</span></h3><p><b>'+moneyFa(x.amountToman)+'</b></p><div class="meta"><span>'+esc(methodFa(x.method))+'</span><span>'+esc(x.jalaliDate)+'</span>'+(x.reference?'<span>پیگیری '+esc(faDigits(x.reference))+'</span>':'')+'<span>تخصیص فعال '+moneyFa(x.allocatedToman)+'</span></div>'+(x.reversalReason?'<p>'+esc(x.reversalReason)+'</p>':'')+(x.kind==='receipt'&&x.status==='posted'?'<div class="item-actions"><button class="button danger small" data-reverse-receipt="'+esc(x.id)+'">برگشت دریافت با دلیل</button></div>':'')+'</article>').join('')+'</div>':'<p class="message">دریافتی ثبت نشده است</p>';
  return form+list;
 }
 function chequesHtml(){
  const form='<details class="panel" open><summary>'+icon('plus')+' ثبت چک مشتری</summary><form id="cheque-form" class="form"><div class="form-grid">'
  +'<label>مشتری<select name="customerId" required>'+salCustomerOptions('',true)+'</select></label>'
  +'<label>شماره چک<input name="chequeNumber" required maxlength="40"></label>'
  +'<label>نام بانک<input name="bankName" maxlength="120"></label>'
  +'<label>تاریخ سررسید<input name="dueDate" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" required value="'+isoToJalali(todayInput())+'"></label>'
  +'<label>مبلغ چک به تومان<input name="amountToman" required inputmode="numeric"></label></div>'
  +'<label>توضیح<textarea name="notes" maxlength="1000" rows="2"></textarea></label>'
  +'<p class="muted" style="text-align:center">چک در انتظار وصول از مانده مشتری کم نمی‌شود و فقط پس از وصول با سند دریافت جدا کم می‌شود</p>'
  +'<div class="actions sticky-actions"><button class="button">'+icon('check')+'ثبت چک</button></div></form></details>';
  const list=salCheques.length?'<div class="compact-grid">'+salCheques.map(x=>'<article class="compact-card"><h3>چک '+esc(faDigits(x.chequeNumber))+' <span class="pill '+(x.status==='cleared'?'ok':x.status==='bounced'?'bad':'warn')+'">'+chequeStatusFa(x.status)+'</span></h3><p><b>'+moneyFa(x.amountToman)+'</b></p><div class="meta"><span>'+esc(x.customerName)+'</span><span>سررسید '+esc(x.jalaliDueDate)+'</span>'+(x.bankName?'<span>'+esc(x.bankName)+'</span>':'')+'</div>'+(x.bounceReason?'<p>'+esc(x.bounceReason)+'</p>':'')+(x.status==='pending'?'<div class="item-actions"><button class="button small" data-clear-cheque="'+esc(x.id)+'">وصول چک</button><button class="button danger small" data-bounce-cheque="'+esc(x.id)+'">برگشت چک با دلیل</button></div>':'')+'</article>').join('')+'</div>':'<p class="message">چکی ثبت نشده است</p>';
  return form+list;
 }
 function saleReturnLineRows(){
  if(!saleReturnDetail)return '<p class="muted" style="text-align:center">اول فاکتور اصلی را انتخاب کنید تا اقلام قابل برگشت بیاید</p>';
  const items=saleReturnDetail.items.filter(x=>x.remainingQtyMilli>0||saleReturnLines.some(l=>l.originalItemId===x.id));
  return saleReturnLines.map((l,i)=>'<div class="line-row" data-sale-return-line="'+i+'"><div class="form-grid"><label>قلم فاکتور اصلی<select name="originalItemId" required><option value="">انتخاب قلم</option>'+items.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===l.originalItemId?' selected':'')+'>'+esc(x.productName)+' - باقی‌مانده '+qtyFa(x.remainingQtyMilli)+' '+esc(x.unitName)+' - قیمت اصلی '+moneyFa(x.unitPriceToman)+'</option>').join('')+'</select></label><label>مقدار برگشت<input name="quantity" required inputmode="decimal" value="'+esc(faDigits(l.quantity))+'"></label></div>'+(saleReturnLines.length>1?'<div class="actions"><button type="button" class="button danger small" data-remove-sale-return-line="'+i+'">حذف این ردیف از پیش‌نویس</button></div>':'')+'</div>').join('');
 }
 function readSaleReturnLines(){return $$('[data-sale-return-line]').map(row=>({originalItemId:row.querySelector('[name=originalItemId]').value,quantity:row.querySelector('[name=quantity]').value}))}
 function saleReturnsHtml(){
  const e=editingSaleReturn||{};
  const finalized=salInvoices.filter(x=>x.status==='finalized');
  const selectedInvoice=e.originalInvoiceId||(saleReturnDetail?saleReturnDetail.item.id:'');
  const form='<details class="panel" id="sale-return-panel" '+(editingSaleReturn||!salReturns.length?'open':'')+'><summary>'+icon(editingSaleReturn?'pencil':'plus')+' '+(editingSaleReturn?'ویرایش پیش‌نویس برگشت فروش':'ثبت برگشت فروش')+'</summary><form id="sale-return-form" class="form"><div class="form-grid">'
  +'<label>فاکتور فروش اصلی<select name="originalInvoiceId" id="sale-return-invoice" required><option value="">انتخاب فاکتور نهایی</option>'+finalized.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===selectedInvoice?' selected':'')+'>'+esc(x.customerName)+' - '+esc(x.displayNumber)+' - '+moneyFa(x.totalToman)+'</option>').join('')+'</select></label>'
  +'<label>انبار برگشت کالا<select name="warehouseId" required>'+salWarehouseOptions(e.warehouseId||(saleReturnDetail?saleReturnDetail.item.warehouseId:''))+'</select></label>'
  +'<label>تاریخ برگشت<input name="returnDate" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" required value="'+esc(isoToJalali(e.returnDate||todayInput()))+'"></label>'
  +'<label>دلیل برگشت<input name="reason" required maxlength="500" value="'+esc(e.reason||'')+'" placeholder="مثلاً کالای آسیب‌دیده"></label></div>'
  +'<h3 style="text-align:center">اقلام برگشتی با قیمت فاکتور اصلی</h3><div id="sale-return-lines">'+saleReturnLineRows()+'</div><div class="actions"><button type="button" class="button secondary" id="add-sale-return-line">'+icon('plus')+'افزودن قلم برگشت</button></div>'
  +'<details class="panel"><summary>اصلاح تخفیف، مالیات و حمل برگشت</summary><div class="form-grid">'
  +'<label>تخفیف کلی برگشت به تومان<input name="documentDiscountToman" inputmode="numeric" value="'+esc(faDigits(e.documentDiscountToman||0))+'"></label>'
  +'<label>مالیات برگشت به تومان<input name="taxToman" inputmode="numeric" value="'+esc(faDigits(e.taxToman||0))+'"></label>'
  +'<label>هزینه حمل برگشت به تومان<input name="shippingToman" inputmode="numeric" value="'+esc(faDigits(e.shippingToman||0))+'"></label></div></details>'
  +'<label>توضیح<textarea name="notes" maxlength="1000" rows="2">'+esc(e.notes||'')+'</textarea></label>'
  +'<p class="muted" style="text-align:center">برگشت نهایی کالا را به انبار برمی‌گرداند و طلب از مشتری را کم می‌کند</p>'
  +'<div class="actions sticky-actions"><button class="button secondary" type="submit" data-finalize="0">ثبت پیش‌نویس</button><button class="button" type="submit" data-finalize="1">'+icon('check')+'ثبت و نهایی‌سازی</button>'+(editingSaleReturn?'<button class="button secondary" type="button" id="cancel-edit-sale-return">لغو ویرایش</button>':'')+'</div></form></details>';
  const list=salReturns.length?'<div class="compact-grid">'+salReturns.map(x=>'<article class="compact-card"><h3>'+esc(x.displayNumber)+' <span class="pill '+(x.status==='finalized'?'ok':x.status==='cancelled'?'bad':'warn')+'">'+docStatusFa(x.status)+'</span></h3><div class="meta"><span>'+esc(x.customerName)+'</span><span>اصلی '+esc(x.originalDisplayNumber)+'</span><span>'+esc(x.jalaliDate)+'</span></div><p><b>'+moneyFa(x.totalToman)+'</b></p><p>'+esc(x.reason)+'</p><div class="item-actions"><button class="button secondary small" data-sale-return-detail="'+esc(x.id)+'">جزئیات</button>'+(x.status==='draft'?'<button class="button secondary small" data-edit-sale-return="'+esc(x.id)+'">ویرایش</button><button class="button small" data-finalize-sale-return="'+esc(x.id)+'">نهایی‌سازی</button><button class="button danger small" data-cancel-sale-return="'+esc(x.id)+'">لغو پیش‌نویس</button>':'')+'</div><div id="sale-return-detail-'+esc(x.id)+'"></div></article>').join('')+'</div>':'<p class="message">برگشت فروشی ثبت نشده است</p>';
  return form+list;
 }
 function dailyReportCardHtml(){
  const rep=salDailyReport;
  if(!rep||!rep.summary)return '';
  const s=rep.summary;
  return '<section class="daily-panel">'
   +'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">'
   +'<h3 style="margin:0">'+icon('chartColumn')+' خلاصه عملکرد امروز و هشدارها ('+esc(s.jalaliDate||'')+')</h3>'
   +'</div>'
   +'<div class="daily-kpis">'
   +'<div class="daily-kpi"><span>فروش امروز ('+faDigits(s.salesCount)+' فاکتور)</span><b>'+moneyFa(s.salesTotalToman)+'</b></div>'
   +'<div class="daily-kpi"><span>دریافتی امروز ('+faDigits(s.receiptsCount)+')</span><b>'+moneyFa(s.receiptsTotalToman)+'</b></div>'
   +'<div class="daily-kpi"><span>چک‌های در سررسید</span><b>'+faDigits(s.chequesAlertCount)+' فقره</b></div>'
   +'<div class="daily-kpi"><span>فاکتور معوق / نزدیک سررسید</span><b>'+faDigits((s.overdueInvoicesCount||0)+(s.dueSoonInvoicesCount||0))+' فقره</b></div>'
   +'<div class="daily-kpi"><span>کالای کم‌موجود انبار</span><b>'+faDigits(s.lowStockCount)+' قلم</b></div>'
   +'</div>'
   +'<div class="actions" style="margin:0">'
   +'<button type="button" class="button secondary small" data-toggle-daily-preview>مشاهده متن گزارش</button>'
   +'<button type="button" class="button small" data-copy-daily-report>کپی متن گزارش</button>'
   +'<button type="button" class="button small btn-wa" data-wa-daily-report>ارسال گزارش در واتساپ</button>'
   +'</div>'
   +'<pre class="daily-preview" data-daily-preview-box hidden>'+esc(rep.text||'')+'</pre>'
   +'</section>';
 }
 function remindersHtml(){
  const rep=salDailyReport||{};
  const cheques=Array.isArray(rep.cheques)?rep.cheques:[];
  const chequesHtml=cheques.length
   ? '<section class="panel" style="margin-bottom:12px"><h3 style="margin-top:0">'+icon('calendarClock')+' هشدار سررسید چک‌ها (امروز تا ۳ روز آینده و معوق)</h3><div class="compact-grid">'+cheques.map(c=>'<article class="compact-card"><h3>'+esc(c.customerName)+' <span class="pill '+(c.kind==='overdue'?'bad':'warn')+'">'+(c.kind==='overdue'?'سررسیدگذشته':c.kind==='due_today'?'سررسید امروز':'نزدیک سررسید')+'</span></h3><p><b>'+moneyFa(c.amountToman)+'</b></p><div class="meta"><span>چک '+esc(faDigits(c.chequeNumber||''))+'</span>'+(c.bankName?'<span>بانک '+esc(c.bankName)+'</span>':'')+'<span>سررسید '+esc(c.jalaliDueDate)+'</span></div></article>').join('')+'</div></section>'
   : '';
  const invHtml=salReminders.length
   ? '<div class="compact-grid">'+salReminders.map(x=>'<article class="compact-card"><h3>'+esc(x.customerName)+' <span class="pill '+(x.kind==='overdue'?'bad':'warn')+'">'+(x.kind==='overdue'?'سررسیدگذشته':'نزدیک سررسید')+'</span></h3><p><b>'+moneyFa(x.openToman)+'</b></p><div class="meta"><span>فاکتور '+esc(x.displayNumber)+'</span><span>سررسید '+esc(x.jalaliDueDate)+'</span>'+(x.daysOverdue>0?'<span>'+faDigits(x.daysOverdue)+' روز گذشته</span>':'')+'<span>وضعیت پیگیری: '+esc({pending:'در انتظار',contacted:'تماس گرفته شد',promised:'قول پرداخت',paid:'پرداخت شد',dismissed:'نادیده گرفته شد'}[x.status])+'</span></div>'
     +'<form class="mini-form" data-reminder="'+esc(x.id)+'"><label>وضعیت پیگیری<select name="status"><option value="pending"'+(x.status==='pending'?' selected':'')+'>در انتظار</option><option value="contacted"'+(x.status==='contacted'?' selected':'')+'>تماس گرفته شد</option><option value="promised"'+(x.status==='promised'?' selected':'')+'>قول پرداخت</option><option value="paid"'+(x.status==='paid'?' selected':'')+'>پرداخت شد</option><option value="dismissed"'+(x.status==='dismissed'?' selected':'')+'>نادیده گرفته شد</option></select></label><label>تاریخ پیگیری بعدی<input name="followUpDate" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" value="'+esc(isoToJalali(x.followUpDate||''))+'"></label><label>یادداشت پیگیری<input name="note" maxlength="500" value="'+esc(x.note||'')+'"></label><button class="button small">ثبت پیگیری</button></form></article>').join('')+'</div>'
   : '<p class="message">فاکتور سررسیدگذشته یا نزدیک سررسید ندارید</p>';
  return dailyReportCardHtml()+chequesHtml+invHtml;
 }
 async function decodeImageFile(file,errMsg){
  if(typeof createImageBitmap==='function'){
   try{const bm=await createImageBitmap(file);return {src:bm,w:bm.width,h:bm.height,close:()=>{try{bm.close()}catch{}}}}catch{}
  }
  const dataUrl=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=()=>rej(new Error(errMsg));fr.readAsDataURL(file)});
  const im=await new Promise((res,rej)=>{const img=new Image();img.onload=()=>res(img);img.onerror=()=>rej(new Error(errMsg));img.src=dataUrl});
  return {src:im,w:im.naturalWidth||im.width||1,h:im.naturalHeight||im.height||1,close:()=>{}};
 }
 async function blobToBase64(blob){
  const bytes=new Uint8Array(await blob.arrayBuffer());let bin='';
  for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(bin);
 }
 async function logoBase64(file){
  const dec=await decodeImageFile(file,'تصویر لوگو خوانده نشد؛ فرمت PNG یا JPG انتخاب کنید');
  try{
   const maxSide=360;
   const scale=Math.min(1,maxSide/Math.max(dec.w,dec.h));
   const w=Math.max(1,Math.round(dec.w*scale)),h=Math.max(1,Math.round(dec.h*scale));
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d');
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   const attempts=[['image/png',undefined],['image/webp',0.86],['image/webp',0.7],['image/jpeg',0.85],['image/jpeg',0.68],['image/jpeg',0.5]];
   for(const [mime,quality] of attempts){
    ctx.clearRect(0,0,w,h);
    if(mime==='image/jpeg'){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h)}
    ctx.drawImage(dec.src,0,0,w,h);
    const blob=await new Promise(r=>canvas.toBlob(r,mime,quality));
    if(blob&&blob.size<=180000)return {base64:await blobToBase64(blob),mime:blob.type||mime};
   }
   throw new Error('حجم لوگو پس از کوچک‌سازی خودکار هم بیش از حد مجاز است');
  }finally{dec.close()}
 }
 function settingsHtml(){
  const st=salSettings||{};
  return '<section class="card section-settings" style="margin-top:0"><div class="hero-icon">'+icon('settings')+'</div><h1>تنظیمات کسب‌وکار و سربرگ فاکتور</h1>'
  +'<p class="muted" style="text-align:center">لوگو و نام و نشانی اینجا روی سربرگ فاکتور رسمی می‌آید و فاکتورهای صادرشده با همین سربرگ ثبت می‌شوند و تغییر بعدی آن‌ها را بازنویسی نمی‌کند</p>'
  +'<form id="settings-form" class="form" data-wizard="3"><div class="wiz-head" data-wiz-head></div>'
  +'<div class="wiz-step" data-wiz-title="هویت و تماس"><div class="form-grid">'
  +'<label>نام نمایشی کسب‌وکار<input name="displayName" maxlength="160" value="'+esc(st.displayName||'')+'"></label>'
  +'<label>نام برند<input name="brandName" maxlength="160" value="'+esc(st.brandName||'')+'"></label>'
  +'<label>نام مالک یا مسئول<input name="ownerName" maxlength="120" value="'+esc(st.ownerName||'')+'"></label>'
  +'<label>تلفن کسب‌وکار<input name="phone" inputmode="tel" maxlength="30" value="'+esc(faDigits(st.phone||''))+'"></label>'
  +'<label>استان<input name="province" maxlength="80" value="'+esc(st.province||'')+'"></label>'
  +'<label>شهر<input name="city" maxlength="80" value="'+esc(st.city||'')+'"></label>'
  +'<label>کد پستی<input name="postalCode" maxlength="10" value="'+esc(faDigits(st.postalCode||''))+'"></label></div>'
  +'<label>نشانی کامل<textarea name="address" maxlength="500" rows="2">'+esc(st.address||'')+'</textarea></label></div>'
  +'<div class="wiz-step hidden" data-wiz-title="مالی و فاکتور"><div class="form-grid">'
  +'<label>کد اقتصادی<input name="economicCode" maxlength="30" value="'+esc(faDigits(st.economicCode||''))+'"></label>'
  +'<label>شناسه ملی<input name="nationalId" maxlength="30" value="'+esc(faDigits(st.nationalId||''))+'"></label>'
  +'<label>درصد مالیات پیش‌فرض<input name="taxPercent" inputmode="decimal" value="'+esc(st.taxPercent===null||st.taxPercent===undefined?'':faDigits(st.taxPercent))+'"></label>'
  +'<label>شماره حساب بانکی<input name="bankAccount" maxlength="40" value="'+esc(faDigits(st.bankAccount||''))+'"></label>'
  +'<label>شماره شبا<input name="sheba" maxlength="26" dir="ltr" value="'+esc(st.sheba||'')+'"></label></div>'
  +'<label>شرایط پرداخت پیش‌فرض<textarea name="paymentTerms" maxlength="500" rows="2">'+esc(st.paymentTerms||'')+'</textarea></label></div>'
  +'<div class="wiz-step hidden" data-wiz-title="لوگو و پیام‌رسان‌ها">'
  +'<details class="panel" open><summary>'+icon('package')+' لوگوی کسب‌وکار برای سربرگ فاکتور</summary>'
  +(st.hasLogo?'<p class="muted" style="text-align:center">لوگو ثبت شده است ('+faDigits(st.logoByteSize)+' بایت) و در سربرگ فاکتور رسمی دیده می‌شود</p><p style="text-align:center"><img src="/api/sales/settings/logo?t='+Date.now()+'" alt="لوگوی شرکت" class="logo-preview"></p>':'<p class="muted" style="text-align:center">هنوز لوگو ثبت نشده است و سربرگ فاکتور بدون لوگو صادر می‌شود</p>')
  +'<label>انتخاب لوگوی تازه<input name="logo" type="file" accept="image/jpeg,image/png,image/webp"></label><p class="muted">لوگو پیش از ارسال کوچک می‌شود و حداکثر حجم نهایی ۲۰۰ کیلوبایت است</p>'
  +'<label><input type="checkbox" name="removeLogo" value="1"> حذف لوگوی فعلی</label></details>'
  +'<details class="panel" open><summary>'+icon('shieldCheck')+' مهر شرکت برای پایین فاکتور رسمی</summary>'
  +(st.hasStamp?'<p class="muted" style="text-align:center">مهر شرکت ثبت شده است ('+faDigits(st.stampByteSize)+' بایت) و در کادر مهر و امضای فروشنده روی فاکتور و PDF دیده می‌شود</p><p style="text-align:center"><img src="/api/sales/settings/stamp?t='+Date.now()+'" alt="مهر شرکت" class="stamp-preview"></p>':'<p class="muted" style="text-align:center">هنوز مهر شرکت ثبت نشده است؛ برای درج خودکار در فاکتور رسمی و PDF، تصویر مهر را بارگذاری کنید</p>')
  +'<label>انتخاب تصویر مهر شرکت (PNG یا JPG)<input name="stamp" type="file" accept="image/png,image/jpeg,image/webp"></label><p class="muted">برای بهترین کیفیت، تصویر با زمینه شفاف (PNG) یا سفید واضح انتخاب کنید (حداکثر ۲۰۰ کیلوبایت)</p>'
  +'<label><input type="checkbox" name="removeStamp" value="1"> حذف مهر فعلی</label></details>'
  +'</div>'
  +'<div class="wiz-nav" data-wiz-nav></div><div class="actions" data-wiz-submit><button class="button">'+icon('check')+'ثبت تنظیمات</button></div></form></section>';
 }
 async function loadSales(){
  const invoiceParams=new URLSearchParams();if(salFilter.q)invoiceParams.set('q',salFilter.q);if(salFilter.status)invoiceParams.set('status',salFilter.status);if(salFilter.customerId)invoiceParams.set('customerId',salFilter.customerId);
  const customerParams=new URLSearchParams();if(salFilter.q)customerParams.set('q',salFilter.q);if(salFilter.status)customerParams.set('status',salFilter.status);
  const [boot,invoices,proformas,customers,receipts,cheques,returns,reminders,settings,dailyRep]=await Promise.all([
   api('/api/sales/bootstrap'),api('/api/sales/invoices?'+invoiceParams.toString()),api('/api/sales/proformas'),
   api('/api/sales/customers?'+customerParams.toString()),api('/api/sales/receipts'),api('/api/sales/cheques'),
   api('/api/sales/returns'),api('/api/sales/reminders'),api('/api/sales/settings'),api('/api/sales/reports/daily')]);
  sal=boot;salInvoices=invoices.items;salProformas=proformas.items;salCustomers=customers.items;salReceipts=receipts.items;salCheques=cheques.items;salReturns=returns.items;salReminders=reminders.items;salSettings=settings.settings;salDailyReport=dailyRep||null;
  if(salTab==='customers'&&customerDetail){
   try{customerDetail=await api('/api/sales/customers/'+customerDetail.item.id)}catch{customerDetail=null}
  }
 }
 async function renderSales(messageText){
  root.innerHTML='<section class="card section-sales">'+nav('sales')+'<p class="message">در حال دریافت فروش و مشتری…</p></section>';bindNav();
  try{
   await loadSales();
   const s=sal.summary;
   if(salTab==='settings'){
    const innerSettings=settingsHtml().replace('<section class="card section-settings" style="margin-top:0">','').replace('</section>','');
    root.innerHTML='<section class="card section-settings">'+nav('settings')+'<p id="message" class="message" role="status"></p>'+innerSettings+'</section>';
    bindNav();bindSales();
    if(messageText)msg(messageText,true);
    return;
   }
   const tabs=[['invoices','receiptText','فاکتور فروش'],['proformas','clipboardList','پیش‌فاکتور'],['customers','users','مشتری'],['receipts','check','دریافت'],['cheques','clipboardList','چک'],['returns','history','برگشت فروش'],['reminders','calendarClock','یادآوری']];
   const filterHtml=(salTab==='invoices'||salTab==='customers')
    ?'<form id="sale-filter" class="toolbar"><input id="sal-q" placeholder="جست‌وجو" value="'+esc(salFilter.q)+'"><select id="sal-status"><option value="">همه وضعیت‌ها</option>'+(salTab==='invoices'?'<option value="draft">پیش‌نویس</option><option value="finalized">نهایی‌شده</option><option value="cancelled">لغوشده</option>':'<option value="active">فعال</option><option value="archived">بایگانی</option>')+'</select>'
      +(salTab==='invoices'?'<select id="sal-customer"><option value="">همه مشتری‌ها</option>'+salCustomerOptions(salFilter.customerId,false)+'</select>':'')
      +'<button class="button small">'+icon('search')+'جست‌وجو</button></form>':'';
   const body=salTab==='invoices'?saleInvoicesHtml():salTab==='proformas'?proformasHtml():salTab==='customers'?customersHtml():salTab==='receipts'?receiptsHtml():salTab==='cheques'?chequesHtml():salTab==='returns'?saleReturnsHtml():salTab==='reminders'?remindersHtml():salTab==='settings'?settingsHtml():saleInvoicesHtml();
   root.innerHTML='<section class="card section-sales">'+nav('sales')+'<div class="hero-icon">'+icon('receiptText')+'</div><h1>فروش و مشتری</h1>'
   +'<div class="grid"><div class="stat"><span>مانده مشتریان</span><b>'+saleBalanceHtml(s.customerBalanceToman)+'</b></div><div class="stat"><span>فاکتور فروش باز</span><b>'+faDigits(s.openSalesInvoices)+' - '+moneyFa(s.openSalesToman)+'</b></div><div class="stat"><span>پیش‌نویس فروش</span><b>'+faDigits(s.draftSales)+'</b></div><div class="stat"><span>چک در انتظار</span><b>'+faDigits(s.pendingCheques)+'</b></div></div>'
   +'<nav class="purchase-tabs sale-tabs" aria-label="بخش‌های فروش">'+tabs.map(t=>'<button type="button" class="tab '+(salTab===t[0]?'active':'')+'" data-sal-tab="'+t[0]+'">'+icon(t[1])+t[2]+'</button>').join('')+'</nav>'
   +'<p id="message" class="message" role="status"></p>'+filterHtml+body+'</section>';
   bindNav();bindSales();
   const activeSalTab=$('.sale-tabs .tab.active');if(activeSalTab&&activeSalTab.scrollIntoView)activeSalTab.scrollIntoView({inline:'center',block:'nearest'});
   const statusEl=$('#sal-status');if(statusEl)statusEl.value=salFilter.status;
   if(messageText)msg(messageText,true);
  }catch(e){root.innerHTML='<section class="card section-sales">'+nav('sales')+'<p class="message error">'+esc(e.message)+'</p></section>';bindNav()}
 }
 function bindSales(){
  $$('[data-sal-tab]').forEach(b=>b.addEventListener('click',()=>{salTab=b.dataset.salTab;salFilter.status='';renderSales()}));
  const filter=$('#sale-filter');
  if(filter)filter.addEventListener('submit',e=>{e.preventDefault();salFilter.q=$('#sal-q').value.trim();salFilter.status=$('#sal-status').value;const c=$('#sal-customer');salFilter.customerId=c?c.value:'';renderSales()});
  const saleForm=$('#sale-form');
  if(saleForm){
   const addScannedSaleProduct=raw=>{
    const {product,inactive}=findProductByScan(sal.products,raw);
    if(inactive)return {ok:false,text:'کالای «'+inactive.name+'» غیرفعال است و نمی‌توان آن را فروخت'};
    if(!product)return {ok:false,text:'کالایی با بارکد یا کد «'+raw+'» پیدا نشد'};
    saleLines=readSaleLines();
    const existing=saleLines.find(l=>l.productId===product.id);
    let nextQty=1;
    if(existing){
     nextQty=Math.round((Math.max(0,numInput(existing.quantity))+1)*1000)/1000;
     existing.quantity=String(nextQty);
    }else{
     const emptyRow=saleLines.find(l=>!l.productId);
     const priceStr=product.salePriceToman!==null&&product.salePriceToman!==undefined?String(product.salePriceToman):'';
     if(emptyRow){emptyRow.productId=product.id;emptyRow.quantity='1';emptyRow.unitPriceToman=priceStr;emptyRow.lineDiscountToman='0'}
     else{saleLines.push({productId:product.id,quantity:'1',unitPriceToman:priceStr,lineDiscountToman:'0'})}
    }
    $('#sale-lines').innerHTML=saleLineRows(saleLines);bindSaleLineButtons();updateSaleTotals();
    return {ok:true,text:existing?'«'+product.name+'» در فاکتور بود؛ تعداد به '+faDigits(nextQty)+' افزایش یافت':'«'+product.name+'» به فاکتور فروش اضافه شد'};
   };
   const runSaleManualScan=()=>{
    const inp=$('#sale-barcode-input');if(!inp)return;
    const raw=inp.value.trim();if(!raw)return;
    const res=addScannedSaleProduct(raw);
    if(res.ok){beepScanOk();inp.value=""}
    const box=$('#sale-scan-box');
    if(box&&!box.querySelector('video'))box.innerHTML='<p class="message '+(res.ok?'ok':'error')+'">'+esc(res.text)+'</p>';
    else msg(res.text);
   };
   const qcBtn=$('#sale-quick-cust-btn'),qcBox=$('#sale-quick-cust-box'),qcCancel=$('#sale-quick-cust-cancel'),qcSave=$('#sale-quick-cust-save');
   if(qcBtn&&qcBox)qcBtn.addEventListener('click',()=>{qcBox.classList.toggle('hidden');if(!qcBox.classList.contains('hidden'))$('#qc-name')?.focus()});
   if(qcCancel&&qcBox)qcCancel.addEventListener('click',()=>qcBox.classList.add('hidden'));
   if(qcSave&&qcBox)qcSave.addEventListener('click',async()=>{
    const name=($('#qc-name')?.value||'').trim(),phone=($('#qc-phone')?.value||'').trim(),city=($('#qc-city')?.value||'').trim();
    if(!name){msg('نام مشتری را وارد کنید');$('#qc-name')?.focus();return}
    qcSave.disabled=true;
    try{
     const r=await api('/api/sales/customers',{method:'POST',body:JSON.stringify({name,phone,city})});
     const created=r.item;
     if(created){
      salCustomers.unshift(created);
      const sel=saleForm.querySelector('select[name=customerId]');
      if(sel){sel.innerHTML=salCustomerOptions(created.id,true);sel.value=created.id}
      if($('#qc-name'))$('#qc-name').value='';
      if($('#qc-phone'))$('#qc-phone').value='';
      if($('#qc-city'))$('#qc-city').value='';
      qcBox.classList.add('hidden');
      updateSaleTotals();
      msg('مشتری «'+created.name+'» ثبت و برای این فاکتور انتخاب شد',true);
     }
    }catch(err){msg(err.message)}finally{qcSave.disabled=false}
   });
   const saleScanAdd=$('#sale-barcode-add');if(saleScanAdd)saleScanAdd.addEventListener('click',runSaleManualScan);
   const saleScanInp=$('#sale-barcode-input');if(saleScanInp)saleScanInp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runSaleManualScan()}});
   const saleScanCam=$('#sale-barcode-camera');if(saleScanCam)saleScanCam.addEventListener('click',()=>openBarcodeScanner({boxSelector:'#sale-scan-box',continuous:true,onCode:addScannedSaleProduct}));
   $('#add-sale-line').addEventListener('click',()=>{saleLines=readSaleLines();saleLines.push({productId:'',quantity:'1',unitPriceToman:'',lineDiscountToman:'0'});$('#sale-lines').innerHTML=saleLineRows(saleLines);bindSaleLineButtons();updateSaleTotals()});
   bindSaleLineButtons();updateSaleTotals();
   saleForm.addEventListener('input',updateSaleTotals);
   saleForm.addEventListener('change',updateSaleTotals);
   saleForm.addEventListener('click',e=>{
    const btn=e.target.closest('[data-goto-customer-limit]');
    if(!btn)return;
    const cid=btn.dataset.gotoCustomerLimit;
    editingCustomer=salCustomers.find(x=>x.id===cid)||null;
    salTab='customers';
    renderSales('سقف اعتبار مشتری را در پرونده او تنظیم و ثبت کنید').then(()=>{const el=$('#customer-panel');if(el)el.scrollIntoView({behavior:'smooth'})});
   });
   saleForm.addEventListener('submit',async e=>{
    e.preventDefault();
    const btns=Array.from(saleForm.querySelectorAll('button[type="submit"]'));
    btns.forEach(b=>{b.disabled=true});
    const finalize=e.submitter&&e.submitter.dataset.finalize==='1';
    const data=formData(saleForm);
    delete data.productId;delete data.quantity;delete data.unitPriceToman;delete data.lineDiscountToman;
    data.documentDiscountToman=cleanNumStr(data.documentDiscountToman)||'0';
    data.taxPercent=cleanNumStr(data.taxPercent)||'0';
    data.shippingToman=cleanNumStr(data.shippingToman)||'0';
    data.otherChargesToman=cleanNumStr(data.otherChargesToman)||'0';
    data.items=readSaleLines();data.finalize=finalize;
    if(!data.dueDate)delete data.dueDate;
    const chequePayload={};
    if(data.paymentMethod==='cheque'&&finalize&&data.chequeNumber&&data.chequeNumber.trim()){
     chequePayload.chequeNumber=data.chequeNumber.trim();
     if(data.chequeBankName&&data.chequeBankName.trim())chequePayload.chequeBankName=data.chequeBankName.trim();
     if(data.chequeDueDate)chequePayload.chequeDueDate=data.chequeDueDate;
    }
    delete data.chequeNumber;delete data.chequeBankName;delete data.chequeDueDate;
    try{
     let d;
     if(editingSale){delete data.finalize;
      d=await api('/api/sales/invoices/'+editingSale.id,{method:'PUT',body:JSON.stringify(data)});
      if(finalize)d=await api('/api/sales/invoices/'+editingSale.id+'/finalize',{method:'POST',body:JSON.stringify(chequePayload)});
     }else{
      if(!saleRequestId)saleRequestId=newRequestId();data.clientRequestId=saleRequestId;
      Object.assign(data,chequePayload);
      d=await api('/api/sales/invoices',{method:'POST',body:JSON.stringify(data)});saleRequestId='';
     }
     stopActiveScan();editingSale=null;saleFormOpen=false;saleLines=[{productId:'',quantity:'1',unitPriceToman:'',lineDiscountToman:'0'}];await renderSales(d.message);
    }catch(err){
     if(err&&!/fetch|network|شبکه/i.test(String(err.message||'')))saleRequestId='';
     msg(err.message);
     btns.forEach(b=>{b.disabled=false});
    }
   });
   const cancel=$('#cancel-edit-sale');if(cancel)cancel.addEventListener('click',()=>{stopActiveScan();editingSale=null;saleFormOpen=false;saleLines=[{productId:'',quantity:'1',unitPriceToman:'',lineDiscountToman:'0'}];renderSales()});
  }
  $$('[data-sale-detail]').forEach(b=>b.addEventListener('click',async()=>{
   const box=document.getElementById('sale-detail-'+b.dataset.saleDetail);
   if(box.innerHTML){box.innerHTML='';return}
   try{const d=await api('/api/sales/invoices/'+b.dataset.saleDetail);box.innerHTML='<div class="detail-box">'+d.items.map(x=>'<div class="stock-list"><div><span>'+esc(x.productName)+' - '+qtyFa(x.qtyMilli)+' '+esc(x.unitName)+' × '+moneyFa(x.unitPriceToman)+'</span><b>'+moneyFa(x.lineTotalToman)+'</b></div></div>').join('')+'<div class="meta"><span>جمع '+moneyFa(d.item.subtotalToman)+'</span><span>تخفیف ردیف '+moneyFa(d.item.lineDiscountToman)+'</span><span>تخفیف کلی '+moneyFa(d.item.documentDiscountToman)+'</span><span>مالیات '+moneyFa(d.item.taxToman)+'</span><span>حمل '+moneyFa(d.item.shippingToman)+'</span><span>سایر '+moneyFa(d.item.otherChargesToman)+'</span><span>نهایی '+moneyFa(d.item.totalToman)+'</span></div><div class="actions"><button type="button" class="button small" data-detail-pdf="'+esc(d.item.id)+'">اشتراک PDF</button><button type="button" class="button small btn-wa" data-detail-wa="'+esc(d.item.id)+'">ارسال واتساپ</button><button type="button" class="button secondary small" data-detail-copy="'+esc(d.item.id)+'">کپی متن فاکتور</button></div></div>';
    const bPdf=box.querySelector('[data-detail-pdf]');if(bPdf)bPdf.addEventListener('click',()=>shareFormalPdf('invoices',d.item.id,null,false));
    const bWa=box.querySelector('[data-detail-wa]');if(bWa)bWa.addEventListener('click',()=>sendFormalWhatsApp('invoices',d.item.id,null));
    const bCp=box.querySelector('[data-detail-copy]');if(bCp)bCp.addEventListener('click',async()=>{try{const fr=await api('/api/sales/invoices/'+d.item.id+'/formal');await navigator.clipboard.writeText(buildInvoiceShareText(fr.formal));msg('متن فاکتور کپی شد',true)}catch{msg('کپی متن انجام نشد')}});
   }catch(e){msg(e.message)}
  }));
  $$('[data-formal-sale]').forEach(b=>b.addEventListener('click',()=>openFormal('invoices',b.dataset.formalSale)));
  $$('[data-formal-proforma]').forEach(b=>b.addEventListener('click',()=>openFormal('proformas',b.dataset.formalProforma)));
  $$('[data-edit-sale]').forEach(b=>b.addEventListener('click',async()=>{try{const d=await api('/api/sales/invoices/'+b.dataset.editSale);editingSale=d.item;saleLines=d.items.map(x=>({productId:x.productId,quantity:String(x.qtyMilli/1000),unitPriceToman:String(x.unitPriceToman),lineDiscountToman:String(x.lineDiscountToman)}));await renderSales();const el=$('#sale-panel');if(el)el.scrollIntoView({behavior:'smooth'})}catch(e){msg(e.message)}}));
  $$('[data-finalize-sale]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('فاکتور نهایی شود؟ موجودی کم می‌شود و طلب از مشتری ثبت می‌شود و ویرایش مستقیم آن ممکن نیست'))return;try{const d=await api('/api/sales/invoices/'+b.dataset.finalizeSale+'/finalize',{method:'POST',body:'{}'});await renderSales(d.message)}catch(e){msg(e.message)}}));
  $$('[data-cancel-sale]').forEach(b=>b.addEventListener('click',async()=>{const reason=prompt('دلیل لغو فاکتور را بنویسید');if(!reason)return;try{const d=await api('/api/sales/invoices/'+b.dataset.cancelSale+'/cancel',{method:'POST',body:JSON.stringify({reason})});await renderSales(d.message)}catch(e){msg(e.message)}}));
  $$('[data-return-sale]').forEach(b=>b.addEventListener('click',async()=>{try{saleReturnDetail=await api('/api/sales/invoices/'+b.dataset.returnSale);editingSaleReturn=null;saleReturnLines=[{originalItemId:'',quantity:'1'}];salTab='returns';await renderSales()}catch(e){msg(e.message)}}));
  $$('[data-receipt-customer]').forEach(b=>b.addEventListener('click',async()=>{salTab='receipts';await renderSales();const sel=document.querySelector('#receipt-form [name=customerId]');if(sel)sel.value=b.dataset.receiptCustomer}));
  const proformaForm=$('#proforma-form');
  if(proformaForm){
   $('#add-proforma-line').addEventListener('click',()=>{saleLines=readSaleLines();saleLines.push({productId:'',quantity:'1',unitPriceToman:'',lineDiscountToman:'0'});$('#proforma-lines').innerHTML=saleLineRows(saleLines);bindSaleLineButtons()});
   bindSaleLineButtons();
   proformaForm.addEventListener('submit',async e=>{
    e.preventDefault();const data=formData(proformaForm);delete data.productId;delete data.quantity;delete data.unitPriceToman;delete data.lineDiscountToman;data.items=readSaleLines();
    if(!data.validUntilDate)delete data.validUntilDate;
    try{
     let d;
     if(editingProforma)d=await api('/api/sales/proformas/'+editingProforma.id,{method:'PUT',body:JSON.stringify(data)});
     else{if(!proformaRequestId)proformaRequestId=newRequestId();data.clientRequestId=proformaRequestId;d=await api('/api/sales/proformas',{method:'POST',body:JSON.stringify(data)});proformaRequestId=''}
     editingProforma=null;saleLines=[{productId:'',quantity:'1',unitPriceToman:'',lineDiscountToman:'0'}];await renderSales(d.message);
    }catch(err){msg(err.message)}
   });
   const cancel=$('#cancel-edit-proforma');if(cancel)cancel.addEventListener('click',()=>{editingProforma=null;saleLines=[{productId:'',quantity:'1',unitPriceToman:'',lineDiscountToman:'0'}];renderSales()});
  }
  $$('[data-proforma-detail]').forEach(b=>b.addEventListener('click',async()=>{
   const box=document.getElementById('proforma-detail-'+b.dataset.proformaDetail);
   if(box.innerHTML){box.innerHTML='';return}
   try{const d=await api('/api/sales/proformas/'+b.dataset.proformaDetail);box.innerHTML='<div class="detail-box">'+d.items.map(x=>'<div class="stock-list"><div><span>'+esc(x.productName)+' - '+qtyFa(x.qtyMilli)+' '+esc(x.unitName)+' × '+moneyFa(x.unitPriceToman)+'</span><b>'+moneyFa(x.lineTotalToman)+'</b></div></div>').join('')+'<div class="meta"><span>جمع '+moneyFa(d.item.subtotalToman)+'</span><span>مالیات '+moneyFa(d.item.taxToman)+'</span><span>نهایی '+moneyFa(d.item.totalToman)+'</span></div></div>'}catch(e){msg(e.message)}
  }));
  $$('[data-edit-proforma]').forEach(b=>b.addEventListener('click',async()=>{try{const d=await api('/api/sales/proformas/'+b.dataset.editProforma);editingProforma=d.item;saleLines=d.items.map(x=>({productId:x.productId,quantity:String(x.qtyMilli/1000),unitPriceToman:String(x.unitPriceToman),lineDiscountToman:String(x.lineDiscountToman)}));await renderSales();const el=$('#proforma-panel');if(el)el.scrollIntoView({behavior:'smooth'})}catch(e){msg(e.message)}}));
  $$('[data-convert-proforma]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('پیش‌فاکتور به فاکتور فروش تبدیل شود؟ فاکتور تازه پیش‌نویس است و موجودی هنوز تغییر نمی‌کند'))return;try{const d=await api('/api/sales/proformas/'+b.dataset.convertProforma+'/convert',{method:'POST',body:JSON.stringify({invoiceDate:todayInput()})});salTab='invoices';await renderSales(d.message)}catch(e){msg(e.message)}}));
  $$('[data-cancel-proforma]').forEach(b=>b.addEventListener('click',async()=>{const reason=prompt('دلیل لغو پیش‌فاکتور را بنویسید');if(!reason)return;try{const d=await api('/api/sales/proformas/'+b.dataset.cancelProforma+'/cancel',{method:'POST',body:JSON.stringify({reason})});await renderSales(d.message)}catch(e){msg(e.message)}}));
  const customerForm=$('#customer-form');
  if(customerForm)customerForm.addEventListener('submit',async e=>{
   e.preventDefault();const data=formData(customerForm);
   try{
    let d;
    if(editingCustomer)d=await api('/api/sales/customers/'+editingCustomer.id,{method:'PUT',body:JSON.stringify(data)});
    else{if(!customerRequestId)customerRequestId=newRequestId();data.clientRequestId=customerRequestId;d=await api('/api/sales/customers',{method:'POST',body:JSON.stringify(data)});customerRequestId=''}
    editingCustomer=null;await renderSales(d.message);
   }catch(err){msg(err.message)}
  });
  const cancelCustomer=$('#cancel-edit-customer');if(cancelCustomer)cancelCustomer.addEventListener('click',()=>{editingCustomer=null;renderSales()});
  $$('[data-edit-customer]').forEach(b=>b.addEventListener('click',()=>{editingCustomer=salCustomers.find(x=>x.id===b.dataset.editCustomer);renderSales().then(()=>{const el=$('#customer-panel');if(el)el.scrollIntoView({behavior:'smooth'})})}));
  $$('[data-customer-status]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('وضعیت مشتری تغییر کند؟ مانده و سابقه او حفظ می‌شود'))return;try{const d=await api('/api/sales/customers/'+b.dataset.customerStatus+'/status',{method:'POST',body:JSON.stringify({status:b.dataset.next})});await renderSales(d.message)}catch(e){msg(e.message)}}));
  $$('[data-customer-detail]').forEach(b=>b.addEventListener('click',async()=>{try{customerDetail=await api('/api/sales/customers/'+b.dataset.customerDetail);await renderSales();const el=$('#customer-detail');if(el)el.scrollIntoView({behavior:'smooth'})}catch(e){msg(e.message)}}));
  const ensureDefBtn=$('#ensure-default-customer');
  if(ensureDefBtn)ensureDefBtn.addEventListener('click',async()=>{try{const d=await api('/api/sales/customers/ensure-default',{method:'POST',body:'{}'});await renderSales(d.message||'پروفایل مشتری عمومی آماده شد')}catch(e){msg(e.message)}});
  const receiptForm=$('#receipt-form');
  if(receiptForm)receiptForm.addEventListener('submit',async e=>{
   e.preventDefault();const data=formData(receiptForm);const allocationInvoiceId=data.allocationInvoiceId,allocationAmount=data.allocationAmountToman;
   delete data.allocationInvoiceId;delete data.allocationAmountToman;
   if(allocationInvoiceId)data.allocations=[{invoiceId:allocationInvoiceId,amountToman:allocationAmount||data.amountToman}];
   try{if(!receiptRequestId)receiptRequestId=newRequestId();data.clientRequestId=receiptRequestId;const d=await api('/api/sales/receipts',{method:'POST',body:JSON.stringify(data)});receiptRequestId='';await renderSales(d.message)}catch(err){msg(err.message)}
  });
  $$('[data-reverse-receipt]').forEach(b=>b.addEventListener('click',async()=>{const reason=prompt('دلیل برگشت دریافت را بنویسید');if(!reason)return;try{const d=await api('/api/sales/receipts/'+b.dataset.reverseReceipt+'/reverse',{method:'POST',body:JSON.stringify({reason})});await renderSales(d.message)}catch(e){msg(e.message)}}));
  const chequeForm=$('#cheque-form');
  if(chequeForm)chequeForm.addEventListener('submit',async e=>{
   e.preventDefault();const data=formData(chequeForm);
   try{if(!chequeRequestId)chequeRequestId=newRequestId();data.clientRequestId=chequeRequestId;const d=await api('/api/sales/cheques',{method:'POST',body:JSON.stringify(data)});chequeRequestId='';await renderSales(d.message)}catch(err){msg(err.message)}
  });
  $$('[data-clear-cheque]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('چک وصول شده است و مبلغ آن از مانده مشتری کم شود؟'))return;try{const d=await api('/api/sales/cheques/'+b.dataset.clearCheque+'/clear',{method:'POST',body:JSON.stringify({clearDate:todayInput()})});await renderSales(d.message)}catch(e){msg(e.message)}}));
  $$('[data-bounce-cheque]').forEach(b=>b.addEventListener('click',async()=>{const reason=prompt('دلیل برگشت چک را بنویسید');if(!reason)return;try{const d=await api('/api/sales/cheques/'+b.dataset.bounceCheque+'/bounce',{method:'POST',body:JSON.stringify({reason})});await renderSales(d.message)}catch(e){msg(e.message)}}));
  const saleReturnForm=$('#sale-return-form');
  if(saleReturnForm){
   const invoiceSelect=$('#sale-return-invoice');
   invoiceSelect.addEventListener('change',async()=>{if(!invoiceSelect.value){saleReturnDetail=null;saleReturnLines=[{originalItemId:'',quantity:'1'}];$('#sale-return-lines').innerHTML=saleReturnLineRows();return}try{saleReturnDetail=await api('/api/sales/invoices/'+invoiceSelect.value);saleReturnLines=[{originalItemId:'',quantity:'1'}];$('#sale-return-lines').innerHTML=saleReturnLineRows();bindSaleReturnLineButtons()}catch(e){msg(e.message)}});
   $('#add-sale-return-line').addEventListener('click',()=>{saleReturnLines=readSaleReturnLines();saleReturnLines.push({originalItemId:'',quantity:'1'});$('#sale-return-lines').innerHTML=saleReturnLineRows();bindSaleReturnLineButtons()});
   bindSaleReturnLineButtons();
   saleReturnForm.addEventListener('submit',async e=>{
    e.preventDefault();const finalize=e.submitter&&e.submitter.dataset.finalize==='1';const data=formData(saleReturnForm);delete data.originalItemId;delete data.quantity;data.items=readSaleReturnLines();data.finalize=finalize;
    try{
     let d;
     if(editingSaleReturn){delete data.finalize;d=await api('/api/sales/returns/'+editingSaleReturn.id,{method:'PUT',body:JSON.stringify(data)});if(finalize)d=await api('/api/sales/returns/'+editingSaleReturn.id+'/finalize',{method:'POST',body:'{}'})}
     else{if(!saleReturnRequestId)saleReturnRequestId=newRequestId();data.clientRequestId=saleReturnRequestId;d=await api('/api/sales/returns',{method:'POST',body:JSON.stringify(data)});saleReturnRequestId=''}
     editingSaleReturn=null;saleReturnDetail=null;saleReturnLines=[{originalItemId:'',quantity:'1'}];await renderSales(d.message);
    }catch(err){msg(err.message)}
   });
   const cancel=$('#cancel-edit-sale-return');if(cancel)cancel.addEventListener('click',()=>{editingSaleReturn=null;saleReturnDetail=null;saleReturnLines=[{originalItemId:'',quantity:'1'}];renderSales()});
  }
  $$('[data-sale-return-detail]').forEach(b=>b.addEventListener('click',async()=>{
   const box=document.getElementById('sale-return-detail-'+b.dataset.saleReturnDetail);if(box.innerHTML){box.innerHTML='';return}
   try{const d=await api('/api/sales/returns/'+b.dataset.saleReturnDetail);box.innerHTML='<div class="detail-box">'+d.items.map(x=>'<div class="stock-list"><div><span>'+esc(x.productName)+' - '+qtyFa(x.qtyMilli)+' '+esc(x.unitName)+'</span><b>'+moneyFa(x.lineTotalToman)+'</b></div></div>').join('')+'</div>'}catch(e){msg(e.message)}
  }));
  $$('[data-edit-sale-return]').forEach(b=>b.addEventListener('click',async()=>{try{const d=await api('/api/sales/returns/'+b.dataset.editSaleReturn);editingSaleReturn=d.item;saleReturnDetail=await api('/api/sales/invoices/'+d.item.originalInvoiceId);saleReturnLines=d.items.map(x=>({originalItemId:x.originalItemId,quantity:String(x.qtyMilli/1000)}));await renderSales();const el=$('#sale-return-panel');if(el)el.scrollIntoView({behavior:'smooth'})}catch(e){msg(e.message)}}));
  $$('[data-finalize-sale-return]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('برگشت فروش نهایی شود؟ کالا به انبار برمی‌گردد و طلب از مشتری کم می‌شود'))return;try{const d=await api('/api/sales/returns/'+b.dataset.finalizeSaleReturn+'/finalize',{method:'POST',body:'{}'});await renderSales(d.message)}catch(e){msg(e.message)}}));
  $$('[data-cancel-sale-return]').forEach(b=>b.addEventListener('click',async()=>{const reason=prompt('دلیل لغو پیش‌نویس برگشت را بنویسید');if(!reason)return;try{const d=await api('/api/sales/returns/'+b.dataset.cancelSaleReturn+'/cancel',{method:'POST',body:JSON.stringify({reason})});await renderSales(d.message)}catch(e){msg(e.message)}}));
  $$('form[data-reminder]').forEach(f=>f.addEventListener('submit',async e=>{e.preventDefault();try{const d=await api('/api/sales/reminders/'+f.dataset.reminder,{method:'PUT',body:JSON.stringify(formData(f))});await renderSales(d.message)}catch(err){msg(err.message)}}));
  async function stampBase64(file){
   const dec=await decodeImageFile(file,'تصویر مهر خوانده نشد؛ فرمت PNG یا JPG انتخاب کنید');
   try{
    const scale=Math.min(1,420/Math.max(dec.w,dec.h));
    const c=document.createElement('canvas');c.width=Math.max(1,Math.round(dec.w*scale));c.height=Math.max(1,Math.round(dec.h*scale));
    c.getContext('2d').drawImage(dec.src,0,0,c.width,c.height);
    const attempts=[['image/png',undefined],['image/webp',0.85],['image/webp',0.68],['image/jpeg',0.82],['image/jpeg',0.65]];
    for(const [mime,q] of attempts){
     const blob=await new Promise(r=>c.toBlob(r,mime,q));
     if(blob&&blob.size<=200000)return {base64:await blobToBase64(blob),mime:blob.type||mime};
    }
    throw new Error('حجم تصویر مهر پس از کوچک‌سازی هم بیش از ۲۰۰ کیلوبایت است');
   }finally{dec.close()}
  }
  const settingsForm=$('#settings-form');
  if(settingsForm)settingsForm.addEventListener('submit',async e=>{
   e.preventDefault();const data=formData(settingsForm);
   const file=settingsForm.querySelector('input[name=logo]').files[0];
   const stampFile=settingsForm.querySelector('input[name=stamp]')?.files[0];
   try{
    if(file){const lg=await logoBase64(file);data.logoDataBase64=lg.base64;data.logoMimeType=lg.mime}
    if(settingsForm.querySelector('[name=removeLogo]').checked)data.removeLogo=true;
    if(stampFile){const st=await stampBase64(stampFile);data.stampDataBase64=st.base64;data.stampMimeType=st.mime}
    if(settingsForm.querySelector('[name=removeStamp]')?.checked)data.removeStamp=true;
    delete data.logo;delete data.stamp;
    const d=await api('/api/sales/settings',{method:'PUT',body:JSON.stringify(data)});
    salSettings=d.settings;await renderSales(d.message);
   }catch(err){msg(err.message)}
  });
  $$('[data-share-pdf-sale]').forEach(b=>b.addEventListener('click',()=>shareFormalPdf('invoices',b.dataset.sharePdfSale,null,false)));
  $$('[data-whatsapp-sale]').forEach(b=>b.addEventListener('click',()=>sendFormalWhatsApp('invoices',b.dataset.whatsappSale,null)));
  $$('[data-share-pdf-proforma]').forEach(b=>b.addEventListener('click',()=>shareFormalPdf('proformas',b.dataset.sharePdfProforma,null,false)));
  $$('[data-whatsapp-proforma]').forEach(b=>b.addEventListener('click',()=>sendFormalWhatsApp('proformas',b.dataset.whatsappProforma,null)));
  $$('[data-toggle-daily-preview]').forEach(b=>b.addEventListener('click',()=>{
   const p=b.closest('.daily-panel')?.querySelector('[data-daily-preview-box]');
   if(p)p.hidden=!p.hidden;
  }));
  $$('[data-copy-daily-report]').forEach(b=>b.addEventListener('click',async()=>{
   try{
    const txt=(salDailyReport&&salDailyReport.text)||'';
    await navigator.clipboard.writeText(txt);
    msg('متن گزارش امروز کپی شد',true);
   }catch{msg('کپی متن انجام نشد')}
  }));
  $$('[data-wa-daily-report]').forEach(b=>b.addEventListener('click',()=>{
   const txt=(salDailyReport&&salDailyReport.text)||'';
   const url='https://wa.me/?text='+encodeURIComponent(txt);
   const win=window.open(url,'_blank','noopener,noreferrer');
   if(!win)window.location.href=url;
  }));
 }
 function bindSaleLineButtons(){
  $$('[data-remove-sale-line]').forEach(b=>b.addEventListener('click',()=>{saleLines=readSaleLines();saleLines.splice(Number(b.dataset.removeSaleLine),1);$('#sale-lines').innerHTML=saleLineRows(saleLines);bindSaleLineButtons();updateSaleTotals()}));
  $$('[data-sale-line] [data-qty-step]').forEach(b=>b.addEventListener('click',()=>{
   const row=b.closest('[data-sale-line]');const inp=row.querySelector('[name=quantity]');
   const cur=numInput(inp.value);const delta=Number(b.dataset.qtyStep);
   const next=Math.max(1,Math.round((cur+delta)*1000)/1000);
   inp.value=faDigits(next);updateSaleTotals();
  }));
  $$('[data-sale-line] select[name=productId]').forEach(sel=>sel.addEventListener('change',()=>{
   const product=sal.products.find(x=>x.id===sel.value);const row=sel.closest('[data-sale-line]');const price=row.querySelector('[name=unitPriceToman]');
   if(product&&product.salePriceToman!==null)price.value=faDigits(product.salePriceToman);
   updateSaleTotals();
  }));
 }
 function bindSaleReturnLineButtons(){
  $$('[data-remove-sale-return-line]').forEach(b=>b.addEventListener('click',()=>{saleReturnLines=readSaleReturnLines();saleReturnLines.splice(Number(b.dataset.removeSaleReturnLine),1);$('#sale-return-lines').innerHTML=saleReturnLineRows();bindSaleReturnLineButtons()}));
 }

 async function renderWarehouses(messageText){
  root.innerHTML='<section class="card">'+nav('warehouses')+'<p class="message">در حال دریافت انبارها…</p></section>';bindNav();
  try{
   await loadInv();
   root.innerHTML='<section class="card section-warehouses">'+nav('warehouses')+'<div class="hero-icon">'+icon('warehouse')+'</div><h1>انبارها</h1><p class="muted" style="text-align:center">حتی کسب‌وکار کوچک هم می‌تواند چند انبار داشته باشد و موجودی هر انبار جدا ثبت می‌شود</p><p id="message" class="message" role="status"></p>'
   +'<details class="panel" '+(editingWarehouse?'open':'')+'><summary>'+icon(editingWarehouse?'pencil':'plus')+' '+(editingWarehouse?'ویرایش انبار':'افزودن انبار')+'</summary><form id="warehouse-form" class="form" style="margin-top:14px"><div class="form-grid"><label>نام انبار<input name="name" required maxlength="100" value="'+esc(editingWarehouse?editingWarehouse.name:'')+'"></label><label>نشانی<input name="address" maxlength="300" value="'+esc(editingWarehouse?editingWarehouse.address||'':'')+'"></label></div><div class="actions"><button class="button">'+(editingWarehouse?'ثبت ویرایش انبار':'افزودن انبار')+'</button></div></form></details>'
   +inv.warehouses.map(w=>'<article class="item"><h3>'+esc(w.name)+(w.isDefault?' <span class="pill ok">پیش‌فرض</span>':'')+' <span class="pill '+(w.status==='active'?'ok':'warn')+'">'+statusFa(w.status)+'</span></h3><div class="meta">'+(w.address?'<span>'+esc(w.address)+'</span>':'')+'<span>جمع مقدار موجودی: '+qtyFa(w.totalQtyMilli)+'</span></div><div class="item-actions"><button class="button secondary small" data-edit-warehouse="'+esc(w.id)+'">ویرایش</button>'+(!w.isDefault&&w.status==='active'?'<button class="button secondary small" data-default-warehouse="'+esc(w.id)+'">پیش‌فرض شود</button>':'')+(w.status==='active'?'<button class="button secondary small" data-warehouse-status="'+esc(w.id)+'" data-next="paused">توقف</button><button class="button danger small" data-warehouse-status="'+esc(w.id)+'" data-next="archived">بایگانی</button>':'<button class="button small" data-warehouse-status="'+esc(w.id)+'" data-next="active">فعال‌سازی دوباره</button>')+'</div></article>').join('')
   +'<p class="muted" style="text-align:center">انبار حذف نمی‌شود و انبار دارای موجودی بایگانی نمی‌شود</p></section>';
   bindNav();
   $('#warehouse-form').addEventListener('submit',async e=>{e.preventDefault();try{const d=await api('/api/inventory/warehouses'+(editingWarehouse?'/'+editingWarehouse.id:''),{method:editingWarehouse?'PUT':'POST',body:JSON.stringify(formData(e.target))});editingWarehouse=null;await renderWarehouses(d.message)}catch(err){msg(err.message)}});
   $$('[data-edit-warehouse]').forEach(b=>b.addEventListener('click',()=>{editingWarehouse=inv.warehouses.find(w=>w.id===b.dataset.editWarehouse);renderWarehouses()}));
   $$('[data-default-warehouse]').forEach(b=>b.addEventListener('click',async()=>{try{const d=await api('/api/inventory/warehouses/'+b.dataset.defaultWarehouse+'/default',{method:'POST',body:'{}'});await renderWarehouses(d.message)}catch(e){msg(e.message)}}));
   $$('[data-warehouse-status]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('وضعیت انبار تغییر کند؟ سابقه آن حفظ می‌شود'))return;try{const d=await api('/api/inventory/warehouses/'+b.dataset.warehouseStatus+'/status',{method:'POST',body:JSON.stringify({status:b.dataset.next})});await renderWarehouses(d.message)}catch(e){msg(e.message)}}));
   if(messageText)msg(messageText,true);
  }catch(e){root.innerHTML='<section class="card">'+nav('warehouses')+'<p class="message error">'+esc(e.message)+'</p></section>';bindNav()}
 }
 (async()=>{
  try{
   const d=await api('/api/me');account=d.account;onboarding=d.onboarding;
   if(!onboarding||new URLSearchParams(location.search).get('setup')==='edit')await startSetup(!!onboarding);
   else await renderDashboard();
  }catch(err){root.innerHTML='<section class="card narrow"><p class="message error">'+esc(err.message)+'</p><p style="text-align:center"><a href="/login">رفتن به ورود</a></p></section>'}
 })();
}
if(page==='admin'){
 let tab='overview', adminTenants=[], auditTenantId='';
 const filters={registrationStatus:'',accessState:'',tradeId:'',onboardingStatus:'',subscriptionStatus:'',tenantSpecial:'',auditAction:'',auditResult:'',auditFrom:'',auditTo:'',auditSecurityOnly:false,aiFilter:'all',aiSort:'usage'}; let aiAdminData=null;
 async function loadAuth(){
  try{const me=await api('/api/admin/me');csrf=me.csrfToken;$('#admin-auth').classList.add('hidden');$('#admin-panel').classList.remove('hidden');$('#admin-name').textContent=me.admin.displayName+' ('+me.admin.username+')';await load();return}catch{}
  const s=await api('/api/admin/setup-status');
  $('#admin-auth-body').innerHTML=s.setupRequired?
   '<p class="muted">نخستین مدیر کل را خودتان بسازید کد راه‌اندازی یک‌بارمصرف لازم است</p><form id="setup-form" class="form"><label>نام مدیر<input name="displayName" required></label><label>نام کاربری<input name="username" required autocomplete="username"></label><label>کد راه‌اندازی<input name="setupCode" required autocomplete="one-time-code"></label><label>رمز عبور<input name="password" type="password" required minlength="12" autocomplete="new-password"></label><button class="button">ساخت مدیر کل</button><p id="message" class="message"></p></form>':
   '<form id="admin-login-form" class="form"><label>نام کاربری<input name="username" required autocomplete="username"></label><label>رمز عبور<input name="password" type="password" required autocomplete="current-password"></label><button class="button">ورود مدیر کل</button><p id="message" class="message"></p></form>';
  const form=$('#setup-form')||$('#admin-login-form');
  form.addEventListener('submit',async e=>{e.preventDefault();try{await api(s.setupRequired?'/api/admin/setup':'/api/admin/login',{method:'POST',body:JSON.stringify(formData(e.target))});await loadAuth()}catch(err){msg(err.message)}});
 }
 function eventHtml(x){return '<article class="item"><h3>#'+faDigits(x.seq)+' '+esc(x.action)+' '+statusPill(x.result)+'</h3><div class="meta"><span>'+esc(x.actorType)+'</span><span>'+esc(x.entityType)+'</span><span>'+esc(faDate(x.createdAt))+'</span>'+(x.tenantId?'<span>کسب‌وکار: '+esc(x.tenantId)+'</span>':'')+'</div>'+(x.reason?'<p style="text-align:center">'+esc(x.reason)+'</p>':'')+'</article>'}
 async function loadSummary(){
  const box=$('#admin-overview');
  try{
   const d=await api('/api/admin/overview');
   const stat=(iconName,label,value,target,key='',filterValue='')=>'<button type="button" class="stat admin-stat" data-admin-target="'+target+'" data-admin-filter-key="'+key+'" data-admin-filter-value="'+filterValue+'" aria-label="باز کردن '+esc(label)+'">'+icon(iconName)+'<span>'+esc(label)+'</span><b>'+faDigits(value)+'</b></button>';
   box.innerHTML='<h2>نمای کلی عملیات</h2><div class="grid admin-grid">'
   +stat('userPlus','ثبت‌نام در انتظار بررسی',d.registrations.pending,'registrations','registrationStatus','pending')
   +stat('store','کسب‌وکارها',d.businesses.total,'tenants')
   +stat('calendarClock','دوره آزمایشی',d.businesses.byAccess.trial||0,'tenants','accessState','trial')
   +stat('check','دسترسی فعال',d.businesses.byAccess.active||0,'tenants','accessState','active')
   +stat('triangleAlert','نزدیک پایان دسترسی',d.businesses.expiringSoon,'tenants','tenantSpecial','expiringSoon')
   +stat('history','دسترسی پایان‌یافته',d.businesses.byAccess.expired||0,'tenants','accessState','expired')
   +stat('pause','تعلیق‌شده',d.businesses.byAccess.suspended||0,'tenants','accessState','suspended')
   +stat('settings','راه‌اندازی ناتمام',d.businesses.incompleteOnboarding,'tenants','onboardingStatus','incomplete')
   +stat('users','نشست فعال مشتری',d.sessions.customer,'tenants','tenantSpecial','activeSessions')
   +stat('aiSpark','تحلیل هوشمند امروز',d.ai?d.ai.requestsToday:0,'ai')
   +stat('shieldCheck','رویدادهای امنیتی',d.securityEvents,'audit','auditSecurityOnly','1')
   +'</div><p class="muted" style="text-align:center">محیط: '+esc(d.environment)+' و مرحله '+faDigits(d.stage)+' و نسخه رابط '+esc(faDigits(d.assetVersion))+'</p>';
   $$('[data-admin-target]').forEach(b=>b.addEventListener('click',()=>openAdminSection(b.dataset.adminTarget,b.dataset.adminFilterKey,b.dataset.adminFilterValue).catch(e=>msg(e.message))));
  }catch{box.innerHTML='<p class="muted">نمای کلی عملیات دریافت نشد</p>'}
 }
 function resetAdminFilters(){
  Object.keys(filters).forEach(k=>{filters[k]=k==='auditSecurityOnly'?false:k==='aiFilter'?'all':k==='aiSort'?'usage':''});
  auditTenantId='';
  const q=$('#admin-search [name="q"]');if(q)q.value='';
 }
 async function switchAdminTab(next){
  tab=next;
  const ac=document.querySelector('.admin-card');if(ac){ac.classList.remove('admin-overview','admin-registrations','admin-tenants','admin-ai','admin-audit');ac.classList.add('admin-'+tab)}
  $$('.tab[data-tab]').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));
  $('#admin-overview').classList.toggle('hidden',tab!=='overview');
  $('#admin-list-section').classList.toggle('hidden',tab==='overview');
  $$('[data-export-tab]').forEach(x=>x.classList.toggle('hidden',x.dataset.exportTab!==tab));
  $('#admin-search').classList.toggle('hidden',tab==='ai');
  $('#admin-section-title').textContent={registrations:'ثبت‌نام‌ها',tenants:'کسب‌وکارها',ai:'هوش مصنوعی و مصرف حساب‌ها',audit:'ممیزی'}[tab]||'';
  msg('');
  await load();
 }
 async function openAdminSection(target,filterKey='',filterValue=''){
  resetAdminFilters();
  if(filterKey==='auditSecurityOnly')filters.auditSecurityOnly=filterValue==='1';
  else if(filterKey)filters[filterKey]=filterValue;
  await switchAdminTab(target);
  document.querySelector('.admin-card').scrollIntoView({block:'start'});
 }
 function statusPill(s){const map={pending:'در انتظار',approved:'تأییدشده',rejected:'ردشده',trial:'دوره آزمایشی',active:'فعال',expired:'پایان‌یافته',suspended:'تعلیق‌شده',success:'موفق',failure:'ناموفق',denied:'رد دسترسی',complete:'راه‌اندازی کامل',incomplete:'راه‌اندازی ناتمام',draft:'پیش‌نویس',finalized:'نهایی‌شده',cancelled:'لغوشده',posted:'ثبت‌شده',reversed:'برگشت‌خورده',cleared:'وصول‌شده',bounced:'برگشت‌خورده',queued:'در صف',sent:'ارسال‌شده',failed:'ناموفق',archived:'بایگانی'};const cls=['approved','active','success','complete','finalized','cleared'].includes(s)?'ok':['rejected','expired','suspended','failure','denied','cancelled','bounced','failed'].includes(s)?'bad':'warn';return '<span class="pill '+cls+'">'+esc(map[s]||s)+'</span>'}
 function renderFilters(){
  const box=$('#admin-filters');
  if(tab==='overview'){box.innerHTML='';return}
  if(tab==='registrations'){
   box.innerHTML='<label>وضعیت ثبت‌نام<select id="filter-registration-status"><option value="">همه وضعیت‌ها</option><option value="pending">در انتظار بررسی</option><option value="approved">تأییدشده</option><option value="rejected">ردشده</option></select></label>';
   $('#filter-registration-status').value=filters.registrationStatus;
   $('#filter-registration-status').addEventListener('change',e=>{filters.registrationStatus=e.target.value;load().catch(err=>msg(err.message))});
   return;
  }
  if(tab==='ai'){
   box.innerHTML='<label>فیلتر مصرف<select id="filter-ai"><option value="all">همه حساب‌ها</option><option value="high">فقط مصرف بالا</option><option value="enabled">فقط فعال</option><option value="disabled">فقط غیرفعال</option></select></label><label>مرتب‌سازی<select id="filter-ai-sort"><option value="usage">بیشترین مصرف</option><option value="last">آخرین استفاده</option><option value="failures">بیشترین خطا</option></select></label>';
   $('#filter-ai').value=filters.aiFilter;$('#filter-ai-sort').value=filters.aiSort;
   $('#filter-ai').addEventListener('change',e=>{filters.aiFilter=e.target.value;load().catch(err=>msg(err.message))});
   $('#filter-ai-sort').addEventListener('change',e=>{filters.aiSort=e.target.value;load().catch(err=>msg(err.message))});
   return;
  }
  if(tab==='tenants'){
   const trades=[...new Map(adminTenants.filter(x=>x.tradeId).map(x=>[x.tradeId,x.tradeLabel||x.tradeId])).entries()];
   box.innerHTML='<label>وضعیت دسترسی<select id="filter-access"><option value="">همه</option><option value="trial">دوره آزمایشی</option><option value="active">فعال</option><option value="expired">پایان‌یافته</option><option value="suspended">تعلیق‌شده</option></select></label>'
   +'<label>نوع کسب‌وکار<select id="filter-trade"><option value="">همه صنف‌ها</option>'+trades.map(x=>'<option value="'+esc(x[0])+'">'+esc(x[1])+'</option>').join('')+'</select></label>'
   +'<label>راه‌اندازی<select id="filter-onboarding"><option value="">همه</option><option value="complete">کامل</option><option value="incomplete">ناتمام</option></select></label>'
   +(filters.tenantSpecial?'<div><span class="pill warn">'+(filters.tenantSpecial==='expiringSoon'?'فقط نزدیک پایان دسترسی':'فقط دارای نشست فعال مشتری')+'</span> <button class="button secondary small" type="button" id="clear-tenant-special">برداشتن این محدودیت</button></div>':'')
   +'<label>اشتراک<select id="filter-subscription"><option value="">همه</option><option value="trial">آزمایشی</option><option value="active">فعال</option><option value="expired">پایان‌یافته</option></select></label>';
   $('#filter-access').value=filters.accessState;$('#filter-trade').value=filters.tradeId;$('#filter-onboarding').value=filters.onboardingStatus;$('#filter-subscription').value=filters.subscriptionStatus;
   [['filter-access','accessState'],['filter-trade','tradeId'],['filter-onboarding','onboardingStatus'],['filter-subscription','subscriptionStatus']].forEach(([id,key])=>$('#'+id).addEventListener('change',e=>{filters[key]=e.target.value;load().catch(err=>msg(err.message))}));
   const clearSpecial=$('#clear-tenant-special');if(clearSpecial)clearSpecial.addEventListener('click',()=>{filters.tenantSpecial='';load().catch(err=>msg(err.message))});
   return;
  }
  box.innerHTML='<label>اقدام دقیق<input id="filter-audit-action" placeholder="مثلاً admin.tenant_suspend" value="'+esc(filters.auditAction)+'"></label>'
  +'<label>نتیجه<select id="filter-audit-result"><option value="">همه نتیجه‌ها</option><option value="success">موفق</option><option value="failure">ناموفق</option><option value="denied">رد دسترسی</option></select></label>'
  +'<label>از تاریخ<input id="filter-audit-from" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" value="'+esc(isoToJalali(filters.auditFrom))+'"></label>'
  +'<label>تا تاریخ<input id="filter-audit-to" type="text" class="jdate-input" data-jdate="1" dir="ltr" autocomplete="off" placeholder="۱۴۰۵/۰۹/۲۴" value="'+esc(isoToJalali(filters.auditTo))+'"></label>'
  +(filters.auditSecurityOnly?'<div><span class="pill warn">فقط رویدادهای امنیتی و دسترسی ناموفق</span> <button class="button secondary small" type="button" id="clear-audit-security">برداشتن این محدودیت</button></div>':'')
  +(auditTenantId?'<div><span class="pill warn">فقط ممیزی یک کسب‌وکار</span> <button class="button secondary small" type="button" id="clear-audit-tenant">برداشتن این محدودیت</button></div>':'');
  $('#filter-audit-result').value=filters.auditResult;
  [['filter-audit-action','auditAction'],['filter-audit-result','auditResult'],['filter-audit-from','auditFrom'],['filter-audit-to','auditTo']].forEach(([id,key])=>$('#'+id).addEventListener('change',e=>{filters[key]=(key==='auditFrom'||key==='auditTo')?(jalaliToIso(e.target.value)||''):(e.target.value);load().catch(err=>msg(err.message))}));
  const clear=$('#clear-audit-tenant');if(clear)clear.addEventListener('click',()=>{auditTenantId='';load().catch(err=>msg(err.message))});
  const clearSecurity=$('#clear-audit-security');if(clearSecurity)clearSecurity.addEventListener('click',()=>{filters.auditSecurityOnly=false;load().catch(err=>msg(err.message))});
 }


 const faMoneyAdmin=v=>faDigits(groupFa(v))+' تومان';
 function barChartAdmin(title,note,items,format){
  const max=Math.max(0,...items.map(x=>Number(x.value||0)));
  if(!max)return '<div class="ai-chart"><h3>'+esc(title)+'</h3><p class="chart-note">'+esc(note)+'</p><p class="muted" style="text-align:center">هنوز داده‌ای برای این نمودار نیست</p></div>';
  const aria=title+': '+items.map(x=>x.label+' '+(format?format(x.value):faDigits(x.value))).join('، ');
  return '<div class="ai-chart" role="img" aria-label="'+esc(aria)+'"><h3>'+esc(title)+'</h3><p class="chart-note">'+esc(note)+'</p>'
   +items.map(x=>'<div class="bar-row"><span>'+esc(x.label)+'</span><div class="bar-track"><div class="bar-fill '+(x.tone||'muted')+'" style="width:'+(Number(x.value)>0?Math.max(3,Math.round(Number(x.value)/max*100)):0)+'%"></div></div><span class="bar-value">'+esc(format?format(x.value):faDigits(x.value))+'</span></div>').join('')+'</div>';
 }
 function trendChartAdmin(title,note,items,inLabel,outLabel){
  const max=Math.max(0,...items.flatMap(x=>[Number(x.inCount||0),Number(x.outCount||0)]));
  if(!max)return '<div class="ai-chart"><h3>'+esc(title)+'</h3><p class="chart-note">'+esc(note)+'</p><p class="muted" style="text-align:center">در سی روز اخیر داده‌ای ثبت نشده است</p></div>';
  const line=(label,value,cls)=>'<div class="trend-line"><span>'+esc(label)+'</span><div class="bar-track"><div class="bar-fill '+cls+'" style="width:'+(Number(value)>0?Math.max(4,Math.round(Number(value)/max*100)):0)+'%"></div></div><span class="bar-value">'+faDigits(value)+'</span></div>';
  const aria=title+': '+items.map(x=>x.label+' '+inLabel+' '+faDigits(x.inCount)+' '+outLabel+' '+faDigits(x.outCount)).join('، ');
  return '<div class="ai-chart" role="img" aria-label="'+esc(aria)+'"><h3>'+esc(title)+'</h3><p class="chart-note">'+esc(note)+'</p>'
   +items.map(x=>'<div class="trend-row"><span>'+esc(x.label)+'</span><div class="trend-bars">'+line(inLabel,x.inCount,'trend-in')+line(outLabel,x.outCount,'trend-out')+'</div></div>').join('')+'</div>';
 }
 function insightsHtmlAdmin(ins){
  if(!ins)return '';
  return '<p class="ai-headline '+esc(ins.priority)+'">'+esc(ins.headline)+'</p>'
   +(ins.findings&&ins.findings.length?'<div class="ai-findings">'+ins.findings.map(f=>'<div class="ai-finding '+esc(f.level)+'"><b>'+esc(f.title)+'</b><p>'+esc(f.detail)+'</p></div>').join('')+'</div>':'')
   +(ins.actions&&ins.actions.length?'<h3 class="ai-section-title">کارهایی که اول باید انجام شود</h3><ol class="ai-actions">'+ins.actions.map((a,i)=>'<li><span class="ai-step">'+faDigits(i+1)+'</span><span><b>'+esc(a.horizon)+': '+esc(a.title)+'</b><br><span class="muted">'+esc(a.why)+'</span></span></li>').join('')+'</ol>':'')
   +(ins.watch&&ins.watch.length?ins.watch.map(w=>'<p class="muted" style="text-align:center">'+esc(w)+'</p>').join(''):'');
 }
 function analysisTextHtmlAdmin(a){
  if(!a)return '<p class="muted" style="text-align:center">هنوز تفسیر هوش مصنوعی ساخته نشده است؛ نمودارها و اولویت‌های بالا از داده واقعی سامانه محاسبه شده‌اند</p>';
  return '<div class="ai-status"><span class="pill '+(a.source==='ai'?'ok':'warn')+'">'+(a.source==='ai'?'تفسیر هوش مصنوعی':'تحلیل داخلی قطعی')+'</span><span class="pill">آخرین تحلیل: '+esc(faDate(a.createdAt))+'</span></div>'
   +'<p class="ai-summary">'+esc(a.summary)+'</p>'
   +(a.recommendations.length?'<ol class="ai-actions">'+a.recommendations.map((x,i)=>'<li><span class="ai-step">'+faDigits(i+1)+'</span><span>'+esc(x)+'</span></li>').join('')+'</ol>':'');
 }

 function aiSettingsFormHtml(x){
  const st=x.settings||x;
  return '<form class="ai-usage-form" data-ai-settings-form="'+esc(x.tenantId||x.id)+'"><label>وضعیت ماژول<select name="enabled"><option value="1" '+(st.enabled?'selected':'')+'>فعال</option><option value="0" '+(!st.enabled?'selected':'')+'>غیرفعال</option></select></label><label>سهمیه روزانه<input name="dailyQuota" type="number" min="0" max="1000" value="'+faDigits(st.dailyQuota)+'"></label><label>سهمیه ماهانه<input name="monthlyQuota" type="number" min="0" max="10000" value="'+faDigits(st.monthlyQuota)+'"></label><button class="button small" type="submit">ثبت کنترل هوش مصنوعی</button></form>';
 }
 function aiAdminCardHtml(d){
  const m=d.metrics,u=d.usage,a=d.analysis,ch=m.charts||{};
  const head='<div class="ai-head"><span class="ai-badge">'+icon('aiSpark')+'</span><span><h2>تحلیل هوشمند عملیات</h2><span class="muted">نمودار ساده و تصمیم روشن از شاخص‌های تجمیعی و بدون نام</span></span></div>';
  let body=insightsHtmlAdmin(m.insights)
   +'<div class="ai-charts">'
   +barChartAdmin('وضعیت دسترسی کسب‌وکارها','هر کسب‌وکار در کدام وضعیت است',ch.access||[])
   +trendChartAdmin('درخواست تحلیل در سی روز اخیر','درخواست یعنی تحلیل خواسته شده و خطا یعنی پاسخ مدل نیامده است',ch.aiTrend30d||m.aiTrend30d||[],'درخواست','خطا')
   +barChartAdmin('حساب‌های هوش مصنوعی','فعال، غیرفعال و پرمصرف',ch.aiAccounts||[])
   +'</div>'
   +'<h3 class="ai-section-title">تفسیر و تصمیم</h3>'+analysisTextHtmlAdmin(a);
  if(!d.serviceAvailable)body+='<p style="text-align:center"><span class="pill warn">سرویس هوش مصنوعی فعلاً در دسترس نیست و تحلیل داخلی قطعی جای آن را می‌گیرد</span></p>';
  body+='<div class="actions"><button class="button" id="admin-ai-generate">'+icon('aiSpark')+(a?'به‌روزرسانی تحلیل عملیاتی':'ساخت تحلیل عملیاتی')+'</button></div><p class="muted" style="text-align:center">سهمیه مدیر امروز: '+faDigits(u.requestsToday)+' از '+faDigits(d.settings.dailyQuota)+' و این ماه: '+faDigits(u.requestsMonth)+' از '+faDigits(d.settings.monthlyQuota)+'</p>';
  return '<section class="ai-card">'+head+body+'</section>';
 }
 function aiUsageItemHtml(x){
  return '<article class="item"><h3>'+esc(x.businessName)+' <span class="pill '+(x.enabled?'ok':'bad')+'">'+(x.enabled?'هوش مصنوعی فعال':'هوش مصنوعی غیرفعال')+'</span>'+(x.highUse?' <span class="pill warn">مصرف بالا</span>':'')+'</h3>'
  +'<div class="meta"><span>مالک: '+esc(x.ownerName)+'</span><span>امروز '+faDigits(x.requestsToday)+' از '+faDigits(x.dailyQuota)+'</span><span>این ماه '+faDigits(x.requestsMonth)+' از '+faDigits(x.monthlyQuota)+'</span><span>کل درخواست '+faDigits(x.requestsTotal)+'</span><span>موفق '+faDigits(x.successTotal)+'</span><span>خطا '+faDigits(x.failureTotal)+'</span><span>تحلیل داخلی جایگزین '+faDigits(x.fallbackTotal)+'</span><span>مصرف ماه '+faDigits(Math.round(x.usageNeuronsMonth))+' نورون</span><span>آخرین استفاده '+esc(faDate(x.lastRequestAt))+'</span></div>'
  +aiSettingsFormHtml(x)+'</article>';
 }
 function tenantDetailHtml(x){
  return '<div class="detail-box"><h4>جزئیات کسب‌وکار</h4><div class="meta"><span>مالک: '+esc(x.ownerName)+'</span><span dir="ltr">'+esc(faDigits(x.phone))+'</span><span>'+esc(x.province)+'، '+esc(x.city)+'</span><span>کد پستی '+esc(faDigits(x.postalCode))+'</span><span>نشانی: '+esc(x.address)+'</span></div>'
  +'<div class="meta"><span>ثبت‌نام: '+statusPill(x.registrationStatus||'approved')+'</span><span>راه‌اندازی: '+statusPill(x.onboardingStatus)+'</span><span>صنف: '+esc(x.tradeLabel||'تنظیم نشده')+'</span><span>اشتراک: '+statusPill(x.subscriptionStatus)+'</span><span>پایان دسترسی: '+esc(faDate(x.accessUntil))+'</span>'+(x.paidUntil?'<span>پرداخت تا: '+esc(faDate(x.paidUntil))+'</span>':'')+'</div>'
  +'<div class="meta"><span>آخرین ورود مالک: '+esc(faDate(x.ownerLastLoginAt))+'</span><span>آخرین فعالیت: '+esc(faDate(x.lastActivityAt))+'</span><span>نشست فعال: '+faDigits(x.activeSessions)+'</span><span>کاربران: '+faDigits(x.userCount)+'</span></div>'
  +(x.suspensionReason?'<p class="message error">دلیل تعلیق: '+esc(x.suspensionReason)+'</p>':'')
  +'<details class="panel"><summary>خرید و تأمین‌کننده همین کسب‌وکار</summary><div class="meta"><span>تأمین‌کننده فعال '+faDigits(x.purchases.activeSuppliers)+'</span><span>بایگانی '+faDigits(x.purchases.archivedSuppliers)+'</span><span>مانده خالص تأمین‌کنندگان '+faMoneyAdmin(x.purchases.supplierBalanceToman)+'</span><span>فاکتور نهایی '+faDigits(x.purchases.finalizedPurchases)+'</span><span>جمع خرید نهایی '+faMoneyAdmin(x.purchases.finalizedPurchaseTotalToman)+'</span><span>پیش‌نویس '+faDigits(x.purchases.draftPurchases)+'</span><span>فاکتور باز '+faDigits(x.purchases.openPurchaseInvoices)+' به مبلغ '+faMoneyAdmin(x.purchases.openPurchaseToman)+'</span><span>برگشت نهایی '+faDigits(x.purchases.finalizedReturns)+' به مبلغ '+faMoneyAdmin(x.purchases.finalizedReturnTotalToman)+'</span><span>پرداخت به تأمین‌کننده '+faMoneyAdmin(x.purchases.supplierPaymentsTotalToman)+'</span><span>'+(x.purchases.lastPurchaseDate?'آخرین خرید '+esc(faDigits(x.purchases.lastPurchaseDate)):'خرید نهایی ندارد')+'</span></div></details>'
  +(x.sales?'<details class="panel"><summary>فروش و مشتری همین کسب‌وکار</summary><div class="meta"><span>مشتری فعال '+faDigits(x.sales.activeCustomers)+'</span><span>بایگانی '+faDigits(x.sales.archivedCustomers)+'</span><span>مانده خالص مشتریان '+faMoneyAdmin(x.sales.customerBalanceToman)+'</span><span>فاکتور فروش نهایی '+faDigits(x.sales.finalizedSales)+'</span><span>جمع فروش نهایی '+faMoneyAdmin(x.sales.finalizedSalesTotalToman)+'</span><span>پیش‌نویس فروش '+faDigits(x.sales.draftSales)+'</span><span>پیش‌فاکتور '+faDigits(x.sales.draftProformas)+'</span><span>فاکتور باز '+faDigits(x.sales.openSalesInvoices)+' به مبلغ '+faMoneyAdmin(x.sales.openSalesToman)+'</span><span>برگشت نهایی '+faDigits(x.sales.finalizedReturns)+' به مبلغ '+faMoneyAdmin(x.sales.finalizedReturnTotalToman)+'</span><span>دریافت از مشتری '+faMoneyAdmin(x.sales.receiptsTotalToman)+'</span><span>چک در انتظار '+faDigits(x.sales.pendingCheques)+' به مبلغ '+faMoneyAdmin(x.sales.pendingChequesTotalToman)+'</span><span>'+(x.sales.lastSaleDate?'آخرین فروش '+esc(faDigits(x.sales.lastSaleDate)):'فروش نهایی ندارد')+'</span></div></details>':'')
  +(x.sales?'<section class="admin-stage5"><h4>مدیریت مرحله پنج همین کسب‌وکار</h4><p class="muted" style="text-align:center">فروش، مشتری، دریافت، چک، سربرگ فاکتور رسمی و صف ارسال؛ فقط مشاهده و جست‌وجو است و سندهای کسب‌وکار از اینجا تغییر نمی‌کنند و ممیزی جداست</p><div data-stage5-box data-stage5-tenant="'+esc(x.id)+'"><p class="message">در حال دریافت مدیریت مرحله پنج…</p></div></section>':'')
  +'<details class="panel"><summary>موجودی همین کسب‌وکار</summary><div class="meta"><span>کالای فعال '+faDigits(x.inventory.activeProducts)+'</span><span>متوقف '+faDigits(x.inventory.pausedProducts)+'</span><span>بایگانی '+faDigits(x.inventory.archivedProducts)+'</span><span>دسته فعال '+faDigits(x.inventory.activeCategories)+'</span><span>انبار فعال '+faDigits(x.inventory.activeWarehouses)+'</span><span>کم‌موجود '+faDigits(x.inventory.lowStockItems)+'</span><span>'+(x.inventory.lastMovementAt?'آخرین حرکت: '+esc(x.inventory.lastMovementProduct||'')+' در '+esc(faDate(x.inventory.lastMovementAt)):'حرکت موجودی ندارد')+'</span></div></details>'
  +(x.ai?'<details class="panel" open><summary>کنترل و مصرف هوش مصنوعی همین حساب</summary><div class="meta"><span>'+(x.ai.settings.enabled?'ماژول فعال':'ماژول غیرفعال')+'</span><span>امروز '+faDigits(x.ai.usage?x.ai.usage.requestsToday:0)+' از '+faDigits(x.ai.settings.dailyQuota)+'</span><span>این ماه '+faDigits(x.ai.usage?x.ai.usage.requestsMonth:0)+' از '+faDigits(x.ai.settings.monthlyQuota)+'</span><span>کل درخواست '+faDigits(x.ai.usage?x.ai.usage.requestsTotal:0)+'</span><span>موفق '+faDigits(x.ai.usage?x.ai.usage.successTotal:0)+'</span><span>خطا '+faDigits(x.ai.usage?x.ai.usage.failureTotal:0)+'</span><span>آخرین استفاده '+esc(faDate(x.ai.usage?x.ai.usage.lastRequestAt:null))+'</span></div>'+aiSettingsFormHtml({tenantId:x.id,settings:x.ai.settings})+'</details>':'')
  +(x.onboardingPreview&&x.onboardingPreview.length?'<details class="panel"><summary>بخش‌های آماده‌شده از راه‌اندازی</summary><ul class="preview-list">'+x.onboardingPreview.map(v=>'<li>'+icon('check')+'<span>'+esc(v)+'</span></li>').join('')+'</ul></details>':'')
  +'</div>';
 }
 function stage5KindLabel(k){return {overview:'نمای کلی فروش',invoices:'فاکتورهای فروش',customers:'مشتریان',receipts:'دریافت‌ها',cheques:'چک‌ها',settings:'سربرگ و تنظیمات'}[k]||k}
 function stage5StatusOptions(kind){
  const opts={invoices:[['','همه وضعیت‌ها'],['draft','پیش‌نویس'],['finalized','نهایی‌شده'],['cancelled','لغوشده']],
   customers:[['','همه وضعیت‌ها'],['active','فعال'],['archived','بایگانی']],
   receipts:[['','همه وضعیت‌ها'],['posted','ثبت‌شده'],['reversed','برگشت‌خورده']],
   cheques:[['','همه وضعیت‌ها'],['pending','در انتظار'],['cleared','وصول‌شده'],['bounced','برگشت‌خورده']]}[kind];
  if(!opts)return '';
  return '<label>وضعیت<select name="status">'+opts.map(o=>'<option value="'+o[0]+'">'+o[1]+'</option>').join('')+'</select></label>';
 }
 function stage5InvoiceItem(x){
  const num=x.documentNumber?faDigits(x.documentYear||'')+'-'+faDigits(x.documentNumber):'بدون شماره';
  return '<article class="item"><h3>فاکتور فروش '+num+' '+statusPill(x.status)+'</h3><div class="meta"><span>'+esc(x.customerName)+'</span><span>'+esc(faDigits(x.invoiceDate))+'</span><span>جمع '+faMoneyAdmin(x.totalToman)+'</span>'+(x.status==='finalized'?'<span>مانده باز '+faMoneyAdmin(x.openToman)+'</span>':'')+(x.dueDate?'<span>سررسید '+esc(faDigits(x.dueDate))+'</span>':'')+'</div>'
  +(x.sellerSnapshot?'<p class="muted" style="text-align:center">سربرگ ثبت‌شده روی فاکتور: '+esc(x.sellerSnapshot.brandName||x.sellerSnapshot.businessName||'')+' - '+esc(x.sellerSnapshot.ownerName||'')+' - '+esc(faDigits(x.sellerSnapshot.phone||''))+'</p>':'')+'</article>';
 }
 function stage5CustomerItem(x){
  return '<article class="item"><h3>'+esc(x.name)+' '+statusPill(x.status)+'</h3><div class="meta"><span dir="ltr">'+esc(faDigits(x.phone))+'</span><span>'+esc(x.city||'')+'</span><span>مانده '+faMoneyAdmin(x.balanceToman)+'</span><span>سقف اعتبار '+faMoneyAdmin(x.creditLimitToman)+'</span></div></article>';
 }
 function stage5Html(d,kind,q,status){
  const s=d.summary;
  const tabs=['overview','invoices','customers','receipts','cheques','settings'].map(k=>'<button type="button" class="tab '+(kind===k?'active':'')+'" data-stage5-kind="'+k+'" data-stage5-tenant="'+esc(d.tenant.id)+'">'+stage5KindLabel(k)+'</button>').join('');
  const summaryStrip='<div class="meta"><span>مشتری فعال '+faDigits(s.activeCustomers)+'</span><span>مانده خالص مشتریان '+faMoneyAdmin(s.customerBalanceToman)+'</span><span>فاکتور فروش نهایی '+faDigits(s.finalizedSales)+' به مبلغ '+faMoneyAdmin(s.finalizedSalesTotalToman)+'</span><span>پیش‌نویس فروش '+faDigits(s.draftSales)+'</span><span>فاکتور باز '+faDigits(s.openSalesInvoices)+' به مبلغ '+faMoneyAdmin(s.openSalesToman)+'</span><span>دریافت از مشتری '+faMoneyAdmin(s.receiptsTotalToman)+'</span><span>چک در انتظار '+faDigits(s.pendingCheques)+' به مبلغ '+faMoneyAdmin(s.pendingChequesTotalToman)+'</span><span>'+(s.lastSaleDate?'آخرین فروش '+esc(faDigits(s.lastSaleDate)):'فروش نهایی ندارد')+'</span></div>';
  let body='';
  if(!d.stage5Available)body='<p class="message error">جدول‌های مرحله پنج در این پایگاه داده نیست و مدیریت فروش در دسترس نیست</p>';
  else if(kind==='overview'){
    body=summaryStrip
     +'<div class="meta"><span>پیش‌فاکتور '+faDigits(s.draftProformas)+'</span><span>برگشت نهایی '+faDigits(s.finalizedReturns)+' به مبلغ '+faMoneyAdmin(s.finalizedReturnTotalToman)+'</span><span>یادآوری در انتظار '+faDigits(d.pendingReminders||0)+'</span></div>'
     +(d.invoices&&d.invoices.length?'<h4>تازه‌ترین فاکتورهای فروش</h4>'+d.invoices.slice(0,5).map(stage5InvoiceItem).join(''):'<p class="message">هنوز فاکتور فروش ثبت نشده است</p>')
     +(d.customers&&d.customers.length?'<h4>تازه‌ترین مشتریان</h4>'+d.customers.slice(0,5).map(stage5CustomerItem).join(''):'<p class="message">هنوز مشتری ثبت نشده است</p>');
  }
  else if(kind==='invoices'){body=summaryStrip+(d.invoices&&d.invoices.length?d.invoices.map(stage5InvoiceItem).join(''):'<p class="message">با این جست‌وجو فاکتور فروش نیست</p>')}
  else if(kind==='customers'){body=d.customers&&d.customers.length?d.customers.map(stage5CustomerItem).join(''):'<p class="message">با این جست‌وجو مشتری نیست</p>'}
  else if(kind==='receipts'){body=d.receipts&&d.receipts.length?d.receipts.map(x=>'<article class="item"><h3>'+faMoneyAdmin(x.amountToman)+' '+statusPill(x.status)+'</h3><div class="meta"><span>'+esc(x.customerName)+'</span><span>'+({receipt:'دریافت',reversal:'برگشت دریافت',cheque_clearance:'وصول چک'}[x.kind]||x.kind)+'</span><span>'+({cash:'نقد',card:'کارت',transfer:'انتقال',cheque:'چک',other:'سایر'}[x.method]||x.method)+'</span><span>'+esc(faDigits(x.receiptDate))+'</span>'+(x.reference?'<span>پیگیری '+esc(x.reference)+'</span>':'')+'</div></article>').join(''):'<p class="message">با این جست‌وجو دریافت نیست</p>'}
  else if(kind==='cheques'){body=d.cheques&&d.cheques.length?d.cheques.map(x=>'<article class="item"><h3>'+faMoneyAdmin(x.amountToman)+' '+statusPill(x.status)+'</h3><div class="meta"><span>'+esc(x.customerName)+'</span><span>چک '+esc(faDigits(x.chequeNumber))+'</span>'+(x.bankName?'<span>'+esc(x.bankName)+'</span>':'')+'<span>سررسید '+esc(faDigits(x.dueDate))+'</span></div><p class="muted" style="text-align:center">تغییر وضعیت چک با مالک کسب‌وکار است و مدیرکل فقط می‌بیند</p></article>').join(''):'<p class="message">با این جست‌وجو چک نیست</p>'}
  else if(kind==='settings'){
    const st=d.settings;
    body='<div class="detail-box admin-stage5-settings"><h4>سربرگ فاکتور رسمی همین کسب‌وکار</h4><div class="meta"><span>نام نمایشی: '+esc(st.displayName)+'</span><span>برند: '+esc(st.brandName)+'</span><span>مالک یا مسئول: '+esc(st.ownerName)+'</span><span dir="ltr">'+esc(faDigits(st.phone))+'</span><span>'+esc(st.province)+'، '+esc(st.city)+'</span><span>نشانی: '+esc(st.address||'ثبت نشده')+'</span><span>کد پستی '+esc(faDigits(st.postalCode||'—'))+'</span><span>کد اقتصادی '+esc(faDigits(st.economicCode||'—'))+'</span><span>شناسه ملی '+esc(faDigits(st.nationalId||'—'))+'</span><span>مالیات پیش‌فرض '+(st.taxPercent===null||st.taxPercent===undefined?'—':faDigits(st.taxPercent)+'٪')+'</span><span>شرایط پرداخت: '+esc(st.paymentTerms||'ثبت نشده')+'</span><span>حساب بانکی '+esc(faDigits(st.bankAccount||'—'))+'</span><span>شبا '+esc(st.sheba||'—')+'</span><span>'+(st.hasLogo?'لوگو ثبت شده است ('+faDigits(st.logoByteSize)+' بایت)':'لوگو ثبت نشده است')+'</span></div>'
    +(st.configured?'':'<p class="muted" style="text-align:center">مالک هنوز تنظیمات سربرگ را کامل نکرده است و مقادیر بالا از ثبت‌نام آمده است</p>')
    +'<p class="muted" style="text-align:center">فاکتور رسمی داخلی کسب‌وکار است و فاکتور مالیاتی نیست و به سامانه مالیاتی وصل نمی‌شود</p></div>';
  }
  return '<nav class="stage5-tabs tabs" aria-label="بخش‌های مدیریت مرحله پنج">'+tabs+'</nav>'
   +'<form class="search" data-stage5-search data-stage5-tenant="'+esc(d.tenant.id)+'" data-kind="'+kind+'"><input name="q" placeholder="جست‌وجوی مشتری یا شماره" value="'+esc(q)+'">'+stage5StatusOptions(kind)+'<button class="button secondary small" type="submit">جست‌وجو</button></form>'
   +body;
 }
 async function loadStage5(tenantId,kind,q,status){
  const box=document.querySelector('[data-stage5-box][data-stage5-tenant="'+tenantId+'"]');
  if(!box)return;
  const qq=String(q||'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const params=new URLSearchParams({kind:kind||'overview'});
  if(qq)params.set('q',qq);
  if(status)params.set('status',status);
  try{const d=await api('/api/admin/tenants/'+tenantId+'/stage5?'+params.toString());box.innerHTML=stage5Html(d,kind||'overview',q||'',status||'');
   const sel=box.querySelector('[name="status"]');if(sel)sel.value=status||'';
  }catch(e){box.innerHTML='<p class="message error">'+esc(e.message)+'</p>'}
 }
 async function load(){
  renderFilters();
  const box=$('#admin-results');
  if(tab==='overview'){box.innerHTML='';await loadSummary();return}
  if(tab==='ai'){
   const overview=await api('/api/admin/ai/overview');aiAdminData=overview;
   const usage=await api('/api/admin/ai/usage?filter='+encodeURIComponent(filters.aiFilter)+'&sort='+encodeURIComponent(filters.aiSort));
   box.innerHTML=aiAdminCardHtml(overview)+'<h2>مصرف و کنترل هر حساب</h2>'+(usage.items.length?usage.items.map(aiUsageItemHtml).join(''):'<p>حسابی با این فیلتر نیست</p>');
   const btn=$('#admin-ai-generate');if(btn)btn.addEventListener('click',async()=>{btn.disabled=true;btn.textContent='در حال ساخت تحلیل…';try{const d=await api('/api/admin/ai/analysis',{method:'POST',body:JSON.stringify({refresh:true})});msg(d.message,true);await load()}catch(e){msg(e.code==='ai_quota_exceeded'?'سهمیه تحلیل مدیر این دوره تمام شده است':e.message);btn.disabled=false}});
   return;
  }
  const q=new FormData($('#admin-search')).get('q')||'';
  const params=new URLSearchParams({q});
  if(tab==='registrations'&&filters.registrationStatus)params.set('status',filters.registrationStatus);
  if(tab==='tenants'){if(filters.accessState)params.set('accessState',filters.accessState);if(filters.tradeId)params.set('tradeId',filters.tradeId);if(filters.onboardingStatus)params.set('onboardingStatus',filters.onboardingStatus);if(filters.subscriptionStatus)params.set('subscriptionStatus',filters.subscriptionStatus);if(filters.tenantSpecial==='expiringSoon')params.set('expiringSoon','1');if(filters.tenantSpecial==='activeSessions')params.set('activeSessionsOnly','1')}
  if(tab==='audit'){if(auditTenantId)params.set('tenantId',auditTenantId);if(filters.auditAction)params.set('action',filters.auditAction);if(filters.auditResult)params.set('result',filters.auditResult);if(filters.auditFrom)params.set('from',filters.auditFrom+'T00:00:00');if(filters.auditTo)params.set('to',filters.auditTo+'T23:59:59');if(filters.auditSecurityOnly)params.set('securityOnly','1')}
  const d=await api('/api/admin/'+tab+'?'+params.toString());
  if(tab==='registrations'){box.innerHTML=d.items.length?d.items.map(x=>'<article class="item"><h3>'+esc(x.businessName)+' '+statusPill(x.status)+'</h3><div class="meta"><span>'+esc(x.fullName)+'</span><span dir="ltr">'+esc(faDigits(x.phone))+'</span><span>'+esc(x.province)+'، '+esc(x.city)+'</span><span>کد پستی '+esc(faDigits(x.postalCode))+'</span><span>ثبت درخواست: '+esc(faDate(x.createdAt))+'</span>'+(x.reviewedAt?'<span>بررسی: '+esc(faDate(x.reviewedAt))+'</span>':'')+'</div><p>'+esc(x.address)+'</p>'+(x.rejectionReason?'<p class="message error">دلیل رد: '+esc(x.rejectionReason)+'</p>':'')+(x.status==='pending'?'<div class="item-actions"><button class="button small" data-action="approve" data-id="'+x.id+'">تأیید و شروع '+faDigits(15)+' روز</button><button class="button danger small" data-action="reject" data-id="'+x.id+'">رد درخواست</button></div>':'')+'</article>').join(''):'<p>موردی نیست</p>'}
  if(tab==='tenants'){
   adminTenants=d.items;renderFilters();
   box.innerHTML=d.items.length?d.items.map(x=>'<article class="item"><h3>'+esc(x.businessName)+' '+statusPill(x.accessState)+' '+statusPill(x.onboardingStatus)+'</h3><div class="meta"><span>'+esc(x.ownerName)+'</span><span dir="ltr">'+esc(faDigits(x.phone))+'</span><span>'+esc(x.province)+'، '+esc(x.city)+'</span><span>نوع کسب‌وکار: '+esc(x.tradeLabel||'تنظیم نشده')+'</span><span>پایان دسترسی '+esc(faDate(x.accessUntil))+'</span><span>نشست فعال '+faDigits(x.activeSessions)+'</span><span>آخرین فعالیت '+esc(faDate(x.lastActivityAt))+'</span></div>'
   +'<div class="item-actions"><button class="button secondary small" data-detail="'+x.id+'">جزئیات کامل</button><button class="button small" data-action="extend" data-id="'+x.id+'">تمدید یا آزادسازی پس از پرداخت</button>'
   +(x.status==='suspended'?'<button class="button secondary small" data-action="activate" data-id="'+x.id+'">رفع تعلیق</button>':'<button class="button danger small" data-action="suspend" data-id="'+x.id+'">تعلیق دسترسی</button>')
   +'<button class="button secondary small" data-action="revoke-sessions" data-id="'+x.id+'">قطع نشست‌های مالک</button><button class="button secondary small" data-audit-tenant="'+x.id+'">ممیزی همین کسب‌وکار</button></div><div id="detail-'+esc(x.id)+'"></div></article>').join(''):'<p>موردی نیست</p>';
  }
  if(tab==='audit'){box.innerHTML='<div class="row between" style="margin-bottom:8px"><p>اعتبار زنجیره ممیزی: <b>'+(d.chainValid?'سالم':'نیازمند بررسی')+'</b> ('+faDigits(d.items.length)+' رویداد اخیر)</p><button type="button" class="button secondary small" id="refresh-audit">بروزرسانی ممیزی</button></div>'+(d.items.length?d.items.map(x=>'<article class="item"><h3>#'+faDigits(x.seq)+' '+esc(x.action)+' '+statusPill(x.result)+'</h3><div class="meta"><span>'+esc(x.actorType)+'</span><span>'+esc(x.entityType)+'</span><span>'+esc(faDate(x.createdAt))+'</span>'+(x.tenantId?'<span>کسب‌وکار: '+esc(x.tenantId)+'</span>':'')+'</div>'+(x.reason?'<p style="text-align:center">'+esc(x.reason)+'</p>':'')+'<pre>'+esc(JSON.stringify({before:x.before,after:x.after,hash:x.eventHash},null,2))+'</pre></article>').join(''):'<p>موردی نیست</p>');const rBtn=$('#refresh-audit');if(rBtn)rBtn.addEventListener('click',()=>load().catch(err=>msg(err.message)))}
 }
 $$('.tab[data-tab]').forEach(b=>b.addEventListener('click',async()=>{try{await switchAdminTab(b.dataset.tab)}catch(e){msg(e.message)}}));
 $('#admin-search').addEventListener('submit',async e=>{e.preventDefault();try{await load()}catch(err){msg(err.message)}});
 $('#admin-results').addEventListener('submit',async e=>{
  const form=e.target.closest('[data-ai-settings-form]');if(!form)return;e.preventDefault();
  const data=formData(form);const faToEn=v=>String(v).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  const btn=form.querySelector('button');btn.disabled=true;
  try{const d=await api('/api/admin/tenants/'+form.dataset.aiSettingsForm+'/ai-settings',{method:'PUT',body:JSON.stringify({enabled:data.enabled==='1',dailyQuota:Number(faToEn(data.dailyQuota)),monthlyQuota:Number(faToEn(data.monthlyQuota))})});msg(d.message,true);await load()}catch(err){msg(err.message);btn.disabled=false}
 });
 $('#admin-results').addEventListener('submit',async e=>{
  const form=e.target.closest('[data-stage5-search]');if(!form)return;e.preventDefault();
  const data=formData(form);
  try{await loadStage5(form.dataset.stage5Tenant,form.dataset.kind,data.q||'',data.status||'')}catch(err){msg(err.message)}
 });
 $('#admin-results').addEventListener('click',async e=>{
  const detailBtn=e.target.closest('[data-detail]');
  if(detailBtn){
   const box=document.getElementById('detail-'+detailBtn.dataset.detail);
   if(box.innerHTML){box.innerHTML='';detailBtn.textContent='جزئیات کامل';return}
   detailBtn.disabled=true;
   try{const d=await api('/api/admin/tenants/'+detailBtn.dataset.detail);box.innerHTML=tenantDetailHtml(d.item);loadStage5(detailBtn.dataset.detail,'overview','','').catch(err=>msg(err.message));detailBtn.textContent='بستن جزئیات'}catch(err){msg(err.message)}finally{detailBtn.disabled=false}
   return;
  }
  const auditBtn=e.target.closest('[data-audit-tenant]');
  if(auditBtn){resetAdminFilters();auditTenantId=auditBtn.dataset.auditTenant;try{await switchAdminTab('audit')}catch(err){msg(err.message)}return}
  const s5=e.target.closest('[data-stage5-kind]');
  if(s5){try{await loadStage5(s5.dataset.stage5Tenant,s5.dataset.stage5Kind,'','')}catch(err){msg(err.message)}return}
  const b=e.target.closest('[data-action]');if(!b)return;const action=b.dataset.action,id=b.dataset.id;let body={};
  if(action==='reject'){body.reason=prompt('دلیل رد درخواست را بنویسید')||'';if(!body.reason)return}
  if(action==='suspend'){body.reason=prompt('دلیل تعلیق دسترسی را بنویسید')||'';if(!body.reason)return}
  if(action==='revoke-sessions'){body.reason=prompt('دلیل قطع نشست‌های مالک را بنویسید','قطع نشست توسط مدیر کل')||'';if(!body.reason)return}
  if(action==='extend'){const days=prompt('چند روز تمدید شود؟','۳۰');if(days===null)return;body.days=Number(String(days).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)))}
  const confirmText={approve:'این کسب‌وکار تأیید شود و دوره پانزده‌روزه آغاز شود؟',reject:'این درخواست رد شود؟',suspend:'دسترسی این کسب‌وکار تعلیق و نشست‌های آن قطع شود؟',activate:'تعلیق این کسب‌وکار برداشته شود؟',extend:'دسترسی این کسب‌وکار تمدید و آزاد شود؟','revoke-sessions':'همه نشست‌های فعال مالک قطع شود؟'}[action]||'این اقدام انجام شود؟';
  if(!confirm(confirmText))return;
  const path=['approve','reject'].includes(action)?'/api/admin/registrations/'+id+'/'+action:'/api/admin/tenants/'+id+'/'+action;
  b.disabled=true;
  try{const d=await api(path,{method:'POST',body:JSON.stringify(body)});msg(d.message,true);await load()}catch(err){msg(err.message);b.disabled=false}});
 $('#admin-logout').addEventListener('click',async()=>{try{await api('/api/admin/logout',{method:'POST',body:'{}'})}finally{location.reload()}});
 loadAuth().catch(e=>msg(e.message));
}
`;
