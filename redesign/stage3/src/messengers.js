// Phase 3: Live Telegram & Rubika Bot API transport with SSRF guards and Persian errors.

export const DEFAULT_RUBIKA_API_BASE = 'https://botapi.rubika.ir/v3';

export function maskToken(token) {
  const s = String(token || '').trim();
  if (s.length <= 6) return '••••';
  return '••••' + s.slice(-4);
}

export function validateRubikaApiBase(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return DEFAULT_RUBIKA_API_BASE;
  const text = String(raw).trim().replace(/\/+$/, '');
  let u;
  try { u = new URL(text); } catch { throw new Error('آدرس سرور API روبیکا معتبر نیست'); }
  if (u.protocol !== 'https:') throw new Error('آدرس API روبیکا باید با https:// شروع شود');
  if (u.username || u.password) throw new Error('آدرس API روبیکا نباید شامل نام کاربری یا رمز باشد');
  const h = u.hostname.toLowerCase();
  if (
    h === 'localhost' || h === '::1' || h === '[::1]' || h === '0.0.0.0' ||
    h.endsWith('.local') || h.endsWith('.internal') ||
    /^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) ||
    /^169\.254\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
    /^\d+\.\d+\.\d+\.\d+$/.test(h)
  ) {
    throw new Error('آدرس خصوصی یا محلی برای API روبیکا مجاز نیست');
  }
  return text;
}

export function normalizeTelegramTarget(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '').replace(/\/+$/, '');
  if (!s) return '';
  if (/^-?\d+$/.test(s)) return s;
  return s.startsWith('@') ? s : '@' + s;
}

export function normalizeRubikaTarget(raw) {
  let s = String(raw || '').trim();
  s = s.replace(/^https?:\/\/(www\.)?rubika\.ir\//i, '').replace(/\/+$/, '');
  return s;
}

function translateTelegramError(desc, status) {
  const d = String(desc || '');
  if (status === 401 || /unauthorized/i.test(d)) return 'توکن ربات تلگرام نامعتبر است؛ توکن را از @BotFather بررسی کنید';
  if (/chat not found/i.test(d)) return 'مقصد (چت یا کانال) پیدا نشد؛ مطمئن شوید مشتری ربات را Start کرده یا ربات در کانال ادمین است';
  if (/blocked by the user/i.test(d)) return 'مشتری ربات را مسدود (Block) کرده است';
  if (/administrator rights|not enough rights|have no rights/i.test(d)) return 'ربات در این کانال دسترسی ادمین برای ارسال پیام ندارد';
  if (/too many requests/i.test(d)) return 'محدودیت سرعت تلگرام فعال شده است؛ چند ثانیه بعد دوباره تلاش کنید';
  if (d) return 'خطای تلگرام: ' + d.slice(0, 180);
  return 'ارسال به تلگرام با کد خطای ' + status + ' ناموفق بود';
}

function translateRubikaError(desc, status) {
  const d = String(desc || '');
  if (status === 401 || status === 403 || /invalid.*token|unauthorized|unauth/i.test(d)) {
    return 'توکن ربات روبیکا نامعتبر است یا دسترسی ندارد';
  }
  if (/chat.*not.*found|invalid.*chat/i.test(d)) {
    return 'شناسه چت یا کانال روبیکا پیدا نشد؛ مطمئن شوید ربات به کانال یا کاربر دسترسی دارد';
  }
  if (d) return 'خطای روبیکا: ' + d.slice(0, 180);
  return 'ارسال به روبیکا با کد خطای ' + status + ' ناموفق بود';
}

async function fetchJsonWithTimeout(fetchFn, url, init, timeoutMs = 12000) {
  const opts = { ...init };
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    opts.signal = AbortSignal.timeout(timeoutMs);
  }
  const res = await fetchFn(url, opts);
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = null; }
  return { status: res.status, ok: res.ok, data, text };
}

export async function testBotConnection({ channel, token, rubikaApiBase, fetchFn }) {
  try {
    if (channel === 'telegram') {
      const url = `https://api.telegram.org/bot${encodeURIComponent(token)}/getMe`;
      const r = await fetchJsonWithTimeout(fetchFn, url, { method: 'GET' });
      if (r.ok && r.data && r.data.ok && r.data.result) {
        const me = r.data.result;
        return {
          ok: true,
          botUsername: me.username ? '@' + String(me.username).replace(/^@/, '') : null,
          botDisplayName: [me.first_name, me.last_name].filter(Boolean).join(' ').trim() || me.username || 'ربات تلگرام'
        };
      }
      return { ok: false, error: translateTelegramError(r.data?.description || r.text, r.status) };
    }
    if (channel === 'rubika') {
      const base = validateRubikaApiBase(rubikaApiBase);
      const url = `${base}/${encodeURIComponent(token)}/getMe`;
      const r = await fetchJsonWithTimeout(fetchFn, url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({})
      });
      const okFlag = r.ok && r.data && (r.data.status === 'OK' || r.data.ok === true || Boolean(r.data.data?.bot || r.data.bot || r.data.result));
      if (okFlag) {
        const bot = r.data.data?.bot || r.data.bot || r.data.result || r.data.data || {};
        const uname = bot.username || bot.bot_username || null;
        return {
          ok: true,
          botUsername: uname ? '@' + String(uname).replace(/^@/, '') : null,
          botDisplayName: bot.bot_title || bot.title || bot.name || uname || 'ربات روبیکا'
        };
      }
      return { ok: false, error: translateRubikaError(r.data?.message || r.data?.description || r.data?.status_det || r.text, r.status) };
    }
    return { ok: false, error: 'کانال پیام‌رسان معتبر نیست' };
  } catch (e) {
    const msg = e && e.name === 'TimeoutError'
      ? 'زمان اتصال به سرور پیام‌رسان به پایان رسید؛ دوباره تلاش کنید'
      : 'خطای شبکه هنگام اتصال به سرور پیام‌رسان: ' + String(e && e.message ? e.message : e).slice(0, 120);
    return { ok: false, error: msg };
  }
}

export async function sendBotMessage({ channel, token, target, text, rubikaApiBase, fetchFn }) {
  try {
    if (channel === 'telegram') {
      const chatId = normalizeTelegramTarget(target);
      if (!chatId) return { ok: false, error: 'مقصد ارسال تلگرام خالی است' };
      const url = `https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`;
      const r = await fetchJsonWithTimeout(fetchFn, url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text: String(text || '') })
      });
      if (r.ok && r.data && r.data.ok) {
        return { ok: true, externalMessageId: String(r.data.result?.message_id || '') || null };
      }
      return { ok: false, error: translateTelegramError(r.data?.description || r.text, r.status) };
    }
    if (channel === 'rubika') {
      const chatId = normalizeRubikaTarget(target);
      if (!chatId) return { ok: false, error: 'مقصد ارسال روبیکا خالی است' };
      const base = validateRubikaApiBase(rubikaApiBase);
      const url = `${base}/${encodeURIComponent(token)}/sendMessage`;
      const r = await fetchJsonWithTimeout(fetchFn, url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text: String(text || '') })
      });
      const okFlag = r.ok && r.data && (r.data.status === 'OK' || r.data.ok === true || Boolean(r.data.data?.message_id || r.data.result?.message_id));
      if (okFlag) {
        const mid = r.data.data?.message_id || r.data.result?.message_id || '';
        return { ok: true, externalMessageId: mid ? String(mid) : null };
      }
      return { ok: false, error: translateRubikaError(r.data?.message || r.data?.description || r.data?.status_det || r.text, r.status) };
    }
    return { ok: false, error: 'کانال ارسال معتبر نیست' };
  } catch (e) {
    const msg = e && e.name === 'TimeoutError'
      ? 'زمان ارسال پیام به پایان رسید؛ دوباره تلاش کنید'
      : 'خطای شبکه هنگام ارسال پیام: ' + String(e && e.message ? e.message : e).slice(0, 120);
    return { ok: false, error: msg };
  }
}
