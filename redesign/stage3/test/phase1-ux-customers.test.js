import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { appCss, appJs, pageHtml } from '../src/ui.js';

test('phase 1: settings moved out of sales sub-tabs into standalone More view', () => {
  assert.doesNotMatch(appJs, /\['settings','settings','تنظیمات'\]/);
  assert.match(appJs, /class="more-item" data-nav="settings"/);
  assert.match(appJs, /if\(salTab==='settings'\)/);
  assert.match(appJs, /moreActive=active==='warehouses'\|\|active==='setup'\|\|active==='settings'/);
});

test('phase 1: color-coded stock badges and customer messenger + walk-in UI exist and parse', () => {
  assert.match(appCss, /\.stock-badge\.ok/);
  assert.match(appCss, /\.stock-badge\.warn/);
  assert.match(appCss, /\.stock-badge\.bad/);
  assert.doesNotMatch(appJs, /name="telegramId"/);
  assert.doesNotMatch(appJs, /name="rubikaId"/);
  assert.match(appJs, /id="ensure-default-customer"/);
  assert.doesNotThrow(() => new Function(appJs));
});

test('phase 1: migration 0011 and sales backend support messengers and default walk-in customer', () => {
  const mig = fs.readFileSync(new URL('../migrations/0011_phase1_customer_messengers.sql', import.meta.url), 'utf8');
  assert.match(mig, /ADD COLUMN telegram_id TEXT/);
  assert.match(mig, /ADD COLUMN rubika_id TEXT/);
  assert.match(mig, /ADD COLUMN is_system_default INTEGER/);
  const salesSrc = fs.readFileSync(new URL('../src/sales.js', import.meta.url), 'utf8');
  assert.match(salesSrc, /\/api\/sales\/customers\/ensure-default/);
  assert.match(salesSrc, /normalizeMessengerId/);
  assert.match(salesSrc, /before\.is_system_default && body\.status === 'archived'/);
});

test('phase 1: staging badge removed from both user and admin pages', () => {
  assert.doesNotMatch(pageHtml('/app'), /محیط آزمایشی مرحله ۵/);
  assert.doesNotMatch(pageHtml('/admin'), /محیط آزمایشی مرحله ۵/);
  assert.match(pageHtml('/app'), /انبار دیارگستر/);
  assert.match(pageHtml('/admin'), /انبار دیارگستر/);
});

test('phase 1: no single-selector forEach calls in client bundle', () => {
  assert.doesNotMatch(appJs, /[^$]\$\(['"][^'"]+['"]\)\.forEach/);
  assert.match(appJs, /\$\$\('\[data-customer-detail\]'\)\.forEach/);
});

test('phase 1 UX: multi-step wizards and slim mobile nav exist and parse cleanly', () => {
  assert.match(appJs, /function initWizards\(\)/);
  assert.match(appJs, /id="product-form" class="form" data-wizard="3"/);
  assert.match(appJs, /id="settings-form" class="form" data-wizard="3"/);
  assert.match(appJs, /id="customer-form" class="form" data-wizard="2"/);
  assert.match(appJs, /id="receipt-form" class="form" data-wizard="2"/);
  assert.match(appCss, /\.wiz-step-btn\.active/);
  assert.match(appCss, /min-height:52px/);
  assert.doesNotThrow(() => new Function(appJs));
});
