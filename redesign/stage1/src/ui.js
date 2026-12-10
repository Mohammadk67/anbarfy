export const provinces = ['آذربایجان شرقی','آذربایجان غربی','اردبیل','اصفهان','البرز','ایلام','بوشهر','تهران','چهارمحال و بختیاری','خراسان جنوبی','خراسان رضوی','خراسان شمالی','خوزستان','زنجان','سمنان','سیستان و بلوچستان','فارس','قزوین','قم','کردستان','کرمان','کرمانشاه','کهگیلویه و بویراحمد','گلستان','گیلان','لرستان','مازندران','مرکزی','هرمزگان','همدان','یزد'];

const provinceOptions = provinces.map(p => `<option value="${p}">${p}</option>`).join('');

function shell(title, page, body) {
  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${title} | انبار دیارگستر</title>
<link rel="stylesheet" href="/assets/app.css">
</head>
<body data-page="${page}">
<header class="topbar"><a class="brand" href="/">انبار دیارگستر</a><span class="badge">محیط آزمایشی مرحله ۱</span></header>
<main class="wrap">${body}</main>
<script src="/assets/app.js" defer></script>
</body>
</html>`;
}

export function pageHtml(path) {
  if (path === '/') return shell('شروع', 'home', `
    <section class="hero card">
      <p class="eyebrow">بازطراحی عمومی انبار</p>
      <h1>حساب کسب‌وکار خود را بسازید</h1>
      <p>ثبت‌نام پس از بررسی مدیر سامانه فعال می‌شود و پانزده روز دسترسی کامل رایگان دارد</p>
      <div class="actions"><a class="button" href="/register">ثبت‌نام کسب‌وکار</a><a class="button secondary" href="/login">ورود</a></div>
      <p class="muted">این نشانی فقط برای بررسی مرحله یک است و نسخه اصلی نیست</p>
    </section>`);
  if (path === '/register') return shell('ثبت‌نام', 'register', `
    <section class="card narrow"><h1>ثبت‌نام کسب‌وکار</h1><p class="muted">همه موارد لازم است و حساب پس از تأیید مدیر فعال می‌شود</p>
    <form id="register-form" class="form">
      <label>نام و نام خانوادگی<input name="fullName" required maxlength="120" autocomplete="name"></label>
      <label>شماره تماس<input name="phone" required inputmode="tel" autocomplete="tel" placeholder="09123456789"></label>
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
    <section class="card narrow"><h1>ورود به انبار</h1>
    <form id="login-form" class="form">
      <label>شماره تماس<input name="phone" required inputmode="tel" autocomplete="tel"></label>
      <label>رمز عبور<input name="password" type="password" required autocomplete="current-password"></label>
      <button class="button" type="submit">ورود</button><p id="message" class="message" role="status"></p>
    </form><p><a href="/register">حساب ندارید؟ ثبت‌نام کنید</a></p></section>`);
  if (path === '/app') return shell('حساب من', 'app', `
    <section class="card"><div class="row between"><h1>حساب کسب‌وکار</h1><button id="logout" class="button secondary small">خروج</button></div>
    <div id="account" class="grid"><p>در حال دریافت اطلاعات…</p></div>
    <p class="muted">در مرحله یک فقط حساب و وضعیت دسترسی فعال است و بخش‌های انبارداری در مراحل بعد اضافه می‌شوند</p></section>`);
  if (path === '/admin') return shell('مدیر کل', 'admin', `
    <section id="admin-auth" class="card narrow"><h1>پنل مدیر کل</h1><div id="admin-auth-body"><p>در حال بررسی…</p></div></section>
    <section id="admin-panel" class="hidden">
      <div class="card"><div class="row between"><div><h1>مدیر کل مرحله یک</h1><p id="admin-name" class="muted"></p></div><button id="admin-logout" class="button secondary small">خروج</button></div>
      <div class="tabs"><button data-tab="registrations" class="tab active">ثبت‌نام‌ها</button><button data-tab="tenants" class="tab">کسب‌وکارها</button><button data-tab="audit" class="tab">ممیزی</button></div>
      <form id="admin-search" class="search"><input name="q" placeholder="جست‌وجوی نام، کسب‌وکار، شهر یا شماره"><button class="button small">جست‌وجو</button></form>
      <p id="admin-message" class="message" role="status"></p><div id="admin-results"></div></div>
    </section>`);
  return null;
}

export const appCss = `
*{box-sizing:border-box}body{margin:0;font-family:Vazirmatn,Tahoma,Arial,sans-serif;background:#f4f6f8;color:#17202a;line-height:1.8}
a{color:#075e54}.topbar{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 18px;background:#fff;border-bottom:1px solid #dfe5ea}
.brand{font-weight:800;color:#17202a;text-decoration:none}.badge{background:#fff3cd;color:#664d03;border-radius:999px;padding:2px 10px;font-size:.85rem}
.wrap{width:min(1100px,100% - 28px);margin:28px auto}.card{background:#fff;border:1px solid #dfe5ea;border-radius:18px;padding:24px;box-shadow:0 8px 28px rgba(20,35,50,.06)}
.narrow{max-width:620px;margin:auto}.hero{text-align:center;padding:48px 24px}.hero h1{font-size:clamp(1.8rem,6vw,3rem);line-height:1.4}.eyebrow{color:#087f6f;font-weight:700}.muted{color:#64707c}.actions{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:24px 0}
.button{display:inline-block;border:0;border-radius:12px;background:#087f6f;color:#fff;padding:11px 20px;font:inherit;font-weight:700;cursor:pointer;text-decoration:none}.button.secondary{background:#e8eef2;color:#17202a}.button.danger{background:#b42318}.button.small{padding:7px 13px}.button:disabled{opacity:.55}
.form{display:grid;gap:14px}.form label{display:grid;gap:5px;font-weight:650}.form input,.form select,.form textarea,.search input{width:100%;border:1px solid #bfcbd5;border-radius:11px;padding:11px 12px;font:inherit;background:#fff}.form input:focus,.form select:focus,.form textarea:focus,.search input:focus{outline:3px solid #bfe8df;border-color:#087f6f}
.message{min-height:28px}.message.error{color:#b42318}.message.ok{color:#087f6f}.row{display:flex;align-items:center;gap:12px}.between{justify-content:space-between}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px}.stat{background:#f7f9fa;border-radius:14px;padding:16px}.stat b{display:block;font-size:1.15rem}.hidden{display:none!important}
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0}.tab{border:1px solid #bfcbd5;background:#fff;border-radius:999px;padding:7px 15px;font:inherit;cursor:pointer}.tab.active{background:#087f6f;color:#fff;border-color:#087f6f}.search{display:flex;gap:10px;margin-bottom:14px}.search input{flex:1}
.item{border:1px solid #dfe5ea;border-radius:14px;padding:16px;margin:12px 0}.item h3{margin:0 0 6px}.meta{display:flex;gap:8px 18px;flex-wrap:wrap;color:#4d5a66}.item-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.pill{display:inline-block;border-radius:999px;background:#e8eef2;padding:1px 9px;font-size:.88rem}.pill.ok{background:#d9f2e7}.pill.warn{background:#fff3cd}.pill.bad{background:#fde3df}
pre{white-space:pre-wrap;word-break:break-word;background:#f7f9fa;border-radius:10px;padding:10px;direction:ltr;text-align:left;font-size:.78rem}
@media(max-width:640px){.wrap{width:calc(100% - 18px);margin:14px auto}.card{padding:18px 14px}.topbar{padding:10px 12px}.search{flex-direction:column}.actions .button{width:100%;text-align:center}}
`;

export const appJs = `
const $=s=>document.querySelector(s); const $$=s=>[...document.querySelectorAll(s)];
let csrf='';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const faDate=v=>v?new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(v)):'—';
async function api(path,options={}){const headers={'content-type':'application/json',...(options.headers||{})};if(csrf&&options.method&&options.method!=='GET')headers['x-csrf-token']=csrf;const r=await fetch(path,{...options,headers,credentials:'same-origin'});let data={};try{data=await r.json()}catch{}if(data.csrfToken)csrf=data.csrfToken;if(!r.ok)throw new Error(data.error?.message||'خطایی رخ داد');return data}
function msg(text,ok=false){const el=$('#message')||$('#admin-message');if(el){el.textContent=text;el.className='message '+(ok?'ok':'error')}}
function formData(form){return Object.fromEntries(new FormData(form).entries())}
const page=document.body.dataset.page;
if(page==='register'){$('#register-form').addEventListener('submit',async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{const d=await api('/api/register',{method:'POST',body:JSON.stringify(formData(e.target))});msg(d.message,true);e.target.reset()}catch(err){msg(err.message)}finally{b.disabled=false}})}
if(page==='login'){$('#login-form').addEventListener('submit',async e=>{e.preventDefault();try{await api('/api/login',{method:'POST',body:JSON.stringify(formData(e.target))});location.href='/app'}catch(err){msg(err.message)}})}
if(page==='app'){(async()=>{try{const d=await api('/api/me');const a=d.account;$('#account').innerHTML='<div class="stat"><span>کسب‌وکار</span><b>'+esc(a.businessName)+'</b></div><div class="stat"><span>مالک</span><b>'+esc(a.ownerName)+'</b></div><div class="stat"><span>وضعیت دسترسی</span><b>'+esc(a.accessLabel)+'</b></div><div class="stat"><span>پایان دسترسی</span><b>'+esc(faDate(a.accessUntil))+'</b></div>'}catch(err){$('#account').innerHTML='<p class="message error">'+esc(err.message)+'</p><p><a href="/login">رفتن به ورود</a></p>'}})();$('#logout').addEventListener('click',async()=>{try{await api('/api/logout',{method:'POST',body:'{}'})}finally{location.href='/login'}})}
if(page==='admin'){
 let tab='registrations';
 async function loadAuth(){
  try{const me=await api('/api/admin/me');csrf=me.csrfToken;$('#admin-auth').classList.add('hidden');$('#admin-panel').classList.remove('hidden');$('#admin-name').textContent=me.admin.displayName+' ('+me.admin.username+')';await load();return}catch{}
  const s=await api('/api/admin/setup-status');
  $('#admin-auth-body').innerHTML=s.setupRequired?
   '<p class="muted">نخستین مدیر کل را خودتان بسازید کد راه‌اندازی یک‌بارمصرف لازم است</p><form id="setup-form" class="form"><label>نام مدیر<input name="displayName" required></label><label>نام کاربری<input name="username" required autocomplete="username"></label><label>کد راه‌اندازی<input name="setupCode" required autocomplete="one-time-code"></label><label>رمز عبور<input name="password" type="password" required minlength="12" autocomplete="new-password"></label><button class="button">ساخت مدیر کل</button><p id="message" class="message"></p></form>':
   '<form id="admin-login-form" class="form"><label>نام کاربری<input name="username" required autocomplete="username"></label><label>رمز عبور<input name="password" type="password" required autocomplete="current-password"></label><button class="button">ورود مدیر کل</button><p id="message" class="message"></p></form>';
  const form=$('#setup-form')||$('#admin-login-form');
  form.addEventListener('submit',async e=>{e.preventDefault();try{await api(s.setupRequired?'/api/admin/setup':'/api/admin/login',{method:'POST',body:JSON.stringify(formData(e.target))});await loadAuth()}catch(err){msg(err.message)}});
 }
 function statusPill(s){const map={pending:'در انتظار',approved:'تأییدشده',rejected:'ردشده',trial:'دوره آزمایشی',active:'فعال',expired:'پایان‌یافته',suspended:'تعلیق‌شده',success:'موفق',failure:'ناموفق',denied:'رد دسترسی'};const cls=['approved','active','success'].includes(s)?'ok':['rejected','expired','suspended','failure','denied'].includes(s)?'bad':'warn';return '<span class="pill '+cls+'">'+esc(map[s]||s)+'</span>'}
 async function load(){
  const q=new FormData($('#admin-search')).get('q')||'';
  const d=await api('/api/admin/'+tab+'?q='+encodeURIComponent(q));
  const box=$('#admin-results');
  if(tab==='registrations'){box.innerHTML=d.items.length?d.items.map(x=>'<article class="item"><h3>'+esc(x.businessName)+' '+statusPill(x.status)+'</h3><div class="meta"><span>'+esc(x.fullName)+'</span><span dir="ltr">'+esc(x.phone)+'</span><span>'+esc(x.province)+'، '+esc(x.city)+'</span><span>کد پستی '+esc(x.postalCode)+'</span><span>'+esc(faDate(x.createdAt))+'</span></div><p>'+esc(x.address)+'</p>'+(x.status==='pending'?'<div class="item-actions"><button class="button small" data-action="approve" data-id="'+x.id+'">تأیید و شروع ۱۵ روز</button><button class="button danger small" data-action="reject" data-id="'+x.id+'">رد</button></div>':'')+'</article>').join(''):'<p>موردی نیست</p>'}
  if(tab==='tenants'){box.innerHTML=d.items.length?d.items.map(x=>'<article class="item"><h3>'+esc(x.businessName)+' '+statusPill(x.accessState)+'</h3><div class="meta"><span>'+esc(x.ownerName)+'</span><span dir="ltr">'+esc(x.phone)+'</span><span>'+esc(x.province)+'، '+esc(x.city)+'</span><span>پایان دسترسی '+esc(faDate(x.accessUntil))+'</span></div><div class="item-actions"><button class="button small" data-action="extend" data-id="'+x.id+'">تمدید یا آزادسازی پس از پرداخت</button>'+(x.status==='suspended'?'<button class="button secondary small" data-action="activate" data-id="'+x.id+'">فعال‌سازی</button>':'<button class="button danger small" data-action="suspend" data-id="'+x.id+'">تعلیق</button>')+'</div></article>').join(''):'<p>موردی نیست</p>'}
  if(tab==='audit'){box.innerHTML='<p>اعتبار زنجیره ممیزی: <b>'+(d.chainValid?'سالم':'نیازمند بررسی')+'</b></p>'+(d.items.length?d.items.map(x=>'<article class="item"><h3>#'+x.seq+' '+esc(x.action)+' '+statusPill(x.result)+'</h3><div class="meta"><span>'+esc(x.actorType)+'</span><span>'+esc(x.entityType)+'</span><span>'+esc(faDate(x.createdAt))+'</span></div><pre>'+esc(JSON.stringify({before:x.before,after:x.after,hash:x.eventHash},null,2))+'</pre></article>').join(''):'<p>موردی نیست</p>')}
 }
 $$('.tab').forEach(b=>b.addEventListener('click',async()=>{tab=b.dataset.tab;$$('.tab').forEach(x=>x.classList.toggle('active',x===b));try{await load()}catch(e){msg(e.message)}}));
 $('#admin-search').addEventListener('submit',async e=>{e.preventDefault();try{await load()}catch(err){msg(err.message)}});
 $('#admin-results').addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;const action=b.dataset.action,id=b.dataset.id;let body={};
  if(action==='reject')body.reason=prompt('دلیل رد را بنویسید')||'';
  if(action==='suspend')body.reason=prompt('دلیل تعلیق را بنویسید')||'';
  if(action==='extend'){const days=prompt('چند روز تمدید شود؟','30');if(days===null)return;body.days=Number(days)}
  if(!confirm('این اقدام انجام شود؟'))return;
  const path=['approve','reject'].includes(action)?'/api/admin/registrations/'+id+'/'+action:'/api/admin/tenants/'+id+'/'+action;
  try{const d=await api(path,{method:'POST',body:JSON.stringify(body)});msg(d.message,true);await load()}catch(err){msg(err.message)}});
 $('#admin-logout').addEventListener('click',async()=>{try{await api('/api/admin/logout',{method:'POST',body:'{}'})}finally{location.reload()}});
 loadAuth().catch(e=>msg(e.message));
}
`;
