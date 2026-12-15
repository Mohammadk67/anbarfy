import test from 'node:test';
import assert from 'node:assert/strict';
import { appJs, appCss, ASSET_VERSION } from '../src/ui.js';
import { jalaliShort } from '../src/format.js';

function loadJalaliHelpers() {
  const start = appJs.indexOf('function jdDiv(a,b)');
  const end = appJs.indexOf('function tehranTodayIso()');
  assert.ok(start >= 0 && end > start, 'Jalali math helpers found in appJs');
  const snippet = appJs.slice(start, end);
  const faDigitsFn = 'function faDigits(v){return String(v??"").replace(/[0-9]/g,d=>"۰۱۲۳۴۵۶۷۸۹"[d])}';
  return new Function(faDigitsFn + '\n' + snippet + '\nreturn { g2j, j2g, isJalaliLeap, jalaliMonthLen, isoToJalali, jalaliToIso };')();
}

test('df18 UI bundle: zero native type="date" inputs left, all 15 date fields use Jalali picker', () => {
  assert.equal(ASSET_VERSION, '20261215-phase2-invoice-df20');
  assert.doesNotThrow(() => new Function(appJs));
  assert.equal((appJs.match(/type=["']date["']/gi) || []).length, 0, 'No native Gregorian type="date" input may remain');
  const jdateCount = (appJs.match(/data-jdate="1"/g) || []).length;
  assert.equal(jdateCount, 15, 'All 15 date inputs must use data-jdate="1"');
  assert.ok(appJs.includes('initJalaliDatePicker'), 'Delegated Jalali calendar popover present');
  assert.ok(appCss.includes('.jd-pop{'), 'Jalali calendar popover CSS present');
  assert.ok(appJs.includes("filters[key]=(key==='auditFrom'||key==='auditTo')?(jalaliToIso("), 'Admin audit filters convert Jalali to ISO');
});

test('df18 Jalali math: 100% agreement with backend jalaliShort across 1,827 days (2024-2028) & exact leap-year validation', () => {
  const { isJalaliLeap, jalaliMonthLen, isoToJalali, jalaliToIso } = loadJalaliHelpers();

  assert.equal(isJalaliLeap(1403), true);
  assert.equal(jalaliMonthLen(1403, 12), 30);
  assert.equal(isJalaliLeap(1404), false);
  assert.equal(jalaliMonthLen(1404, 12), 29);
  assert.equal(isJalaliLeap(1405), false);
  assert.equal(isJalaliLeap(1408), true);

  const startMs = Date.UTC(2024, 0, 1);
  const endMs = Date.UTC(2028, 11, 31);
  let checkedDays = 0;
  for (let ms = startMs; ms <= endMs; ms += 86400000) {
    const iso = new Date(ms).toISOString().slice(0, 10);
    const uiJalali = isoToJalali(iso);
    const backendJalali = jalaliShort(iso);
    assert.equal(uiJalali, backendJalali, 'Mismatch on ' + iso);
    assert.equal(jalaliToIso(uiJalali), iso, 'Round-trip mismatch on ' + iso + ' -> ' + uiJalali);
    checkedDays++;
  }
  assert.equal(checkedDays, 1827);

  assert.equal(jalaliToIso('۱۴۰۵/۰۹/۲۴'), '2026-12-15');
  assert.equal(jalaliToIso('1405/9/24'), '2026-12-15');
  assert.equal(jalaliToIso('1405-09-24'), '2026-12-15');
  assert.equal(jalaliToIso('1403/12/30'), '2025-03-20');
  assert.equal(jalaliToIso('2026-12-15'), '2026-12-15');
  assert.equal(jalaliToIso(''), '');

  assert.equal(jalaliToIso('1404/12/30'), null);
  assert.equal(jalaliToIso('1405/07/31'), null);
  assert.equal(jalaliToIso('1405/13/01'), null);
  assert.equal(jalaliToIso('abc'), null);
});
