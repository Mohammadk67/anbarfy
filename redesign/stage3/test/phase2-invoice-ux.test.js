import test from 'node:test';
import assert from 'node:assert/strict';
import { appJs, appCss, ASSET_VERSION } from '../src/ui.js';

test('df20 Phase 2 invoice UX: 2-column desktop layout, sticky mobile checkout bar & inline quick-customer without FormData pollution', () => {
  assert.equal(ASSET_VERSION, '20261215-phase2-invoice-df20');
  assert.doesNotThrow(() => new Function(appJs));

  // Two-column desktop layout & sticky mobile checkout bar
  assert.ok(appCss.includes('.sale-layout{'));
  assert.ok(appCss.includes('.sale-checkout-bar{position:sticky;bottom:70px'));
  assert.ok(appJs.includes('<div class="sale-layout"><div class="sale-main">'));
  assert.ok(appJs.includes('</div><div class="sale-side">'));
  assert.ok(appJs.includes('<div class="sale-checkout-bar">'));

  // Inline quick customer controls exist and have NO name= attributes (never pollute saleForm FormData)
  assert.ok(appJs.includes('id="sale-quick-cust-btn"'));
  assert.ok(appJs.includes('id="sale-quick-cust-box"'));
  assert.ok(appJs.includes('id="qc-name"'));
  assert.ok(appJs.includes('id="qc-phone"'));
  assert.ok(!appJs.includes('name="qc-'));

  // Zero remaining type="date" inputs and no leftover "نشانی و پیام‌رسان‌ها"
  assert.equal((appJs.match(/type=["']date["']/gi) || []).length, 0);
  assert.equal((appJs.match(/data-jdate="1"/g) || []).length, 15);
  assert.ok(!appJs.includes('نشانی و پیام‌رسان‌ها'));
});
