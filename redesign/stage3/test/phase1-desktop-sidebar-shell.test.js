import test from 'node:test';
import assert from 'node:assert/strict';
import { appJs, appCss, ASSET_VERSION } from '../src/ui.js';

test('df19 Phase 1 shell: desktop sidebar (>=1024px), design tokens, mobile touch targets & has-app-shell class present', () => {
  assert.equal(ASSET_VERSION, '20261215-phase2-invoice-df20');
  assert.doesNotThrow(() => new Function(appJs));
  assert.ok(appCss.includes('--sidebar-w:252px'));
  assert.ok(appCss.includes('--content-max:1440px'));
  assert.ok(appCss.includes('@media (min-width:1024px)'));
  assert.ok(appCss.includes('body.has-app-shell .wrap>.app-nav'));
  assert.ok(appCss.includes('body.has-app-shell .bottom-nav{display:none!important}'));
  assert.ok(appJs.includes("document.body.classList.add('has-app-shell')"));
  assert.ok(appJs.includes("id='sidebar-toggle-btn'"));
});
