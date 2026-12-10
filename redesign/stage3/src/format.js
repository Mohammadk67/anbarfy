// Stage 5 shared Persian formatting: one source of truth for how money,
// quantities, Jalali dates and amounts in words are shown anywhere in the
// app, so the customer app, the formal invoice, the super-admin and the
// AI/reports numbers can never drift apart.
//
// Rules applied here and in the client (ui.js mirrors them):
// - every visible number is in Persian digits;
// - every amount groups thousands with the Persian separator ٬
//   (۳۰٬۰۰۰ / ۳۰۰٬۰۰۰ / ۳٬۰۰۰٬۰۰۰ must be instantly distinguishable);
// - raw values are always stored and sent as plain numbers, never with
//   separators, and parsers strip ٬ , spaces and Persian digits first;
// - dates on formal documents are Jalali, derived from the stored
//   Gregorian ISO date with Intl (fa-IR-u-ca-persian).

export const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

export function faDigits(value) {
  return String(value ?? '').replace(/[0-9]/g, d => FA_DIGITS[d]);
}

export function groupFa(value) {
  const text = String(Math.trunc(Number(value) || 0));
  const sign = text.startsWith('-') ? '-' : '';
  const digits = text.replace('-', '');
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
}

export function formatMoneyFa(value) {
  return faDigits(groupFa(value)) + ' تومان';
}

export function formatCountFa(value) {
  return faDigits(groupFa(value));
}

export function stripMoneyText(value) {
  return String(value ?? '')
    .replace(/[۰-۹]/g, d => FA_DIGITS.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[,٬\s]/g, '');
}

const JALALI_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

export function gregorianToJalaliParts(isoDate) {
  if (!isoDate) return null;
  const date = new Date(String(isoDate).slice(0, 10) + 'T00:00:00Z');
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-u-ca-persian', {
    year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC'
  }).formatToParts(date);
  const get = type => Number(parts.find(p => p.type === type)?.value || 0);
  return { year: get('year'), month: get('month'), day: get('day') };
}

export function jalaliText(isoDate) {
  const p = gregorianToJalaliParts(isoDate);
  if (!p) return '—';
  return `${faDigits(p.day)} ${JALALI_MONTHS[p.month - 1]} ${faDigits(p.year)}`;
}

export function jalaliShort(isoDate) {
  const p = gregorianToJalaliParts(isoDate);
  if (!p) return '—';
  return faDigits(`${p.year}/${String(p.month).padStart(2, '0')}/${String(p.day).padStart(2, '0')}`);
}

export function jalaliYearKey(isoDate) {
  const p = gregorianToJalaliParts(isoDate);
  return p ? p.year : Number(String(isoDate || '').slice(0, 4)) || 0;
}

const ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const TEENS = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const HUNDREDS = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
const SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'بیلیون', 'بیلیارد'];

function threeDigitsWords(n) {
  const parts = [];
  const h = Math.floor(n / 100), rest = n % 100;
  if (h) parts.push(HUNDREDS[h]);
  if (rest >= 20) {
    parts.push(TENS[Math.floor(rest / 10)]);
    if (rest % 10) parts.push(ONES[rest % 10]);
  } else if (rest >= 10) {
    parts.push(TEENS[rest - 10]);
  } else if (rest > 0) {
    parts.push(ONES[rest]);
  }
  return parts.join(' و ');
}

export function numberToPersianWords(value) {
  const n = Math.trunc(Number(value) || 0);
  if (n === 0) return 'صفر';
  if (n < 0) return 'منفی ' + numberToPersianWords(-n);
  const groups = [];
  let rest = n, scale = 0;
  while (rest > 0 && scale < SCALES.length) {
    const chunk = rest % 1000;
    if (chunk) {
      const words = threeDigitsWords(chunk);
      groups.unshift(SCALES[scale] ? `${words} ${SCALES[scale]}` : words);
    }
    rest = Math.floor(rest / 1000);
    scale++;
  }
  return groups.join(' و ');
}

export function amountInWordsToman(value) {
  return numberToPersianWords(value) + ' تومان';
}

export function isValidSheba(value) {
  if (!value) return true;
  const text = stripMoneyText(value).replace(/[^0-9A-Za-z]/g, '').toUpperCase();
  const digits = text.startsWith('IR') ? text.slice(2) : text;
  return /^\d{24}$/.test(digits);
}

export function normalizeSheba(value) {
  if (!value) return null;
  const text = stripMoneyText(value).replace(/[^0-9A-Za-z]/g, '').toUpperCase();
  const digits = text.startsWith('IR') ? text.slice(2) : text;
  return digits ? 'IR' + digits : null;
}
