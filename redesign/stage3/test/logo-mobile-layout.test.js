import test from 'node:test';
import assert from 'node:assert/strict';
import { appJs, appCss, ASSET_VERSION } from '../src/ui.js';

test('df18 logo & mobile layout: auto-resize <= 360px, .logo-preview bounded & global mobile overflow guards present', () => {
  assert.equal(ASSET_VERSION, '20261215-phase2-invoice-df20');
  assert.doesNotThrow(() => new Function(appJs));

  // Global responsive image & flex/grid min-width guards prevent mobile horizontal scroll
  assert.ok(appCss.includes('img,svg,canvas,video{max-width:100%}img{height:auto}'));
  assert.ok(appCss.includes('.card,.panel,.form,.wiz-step,.form-grid>*,.compact-card,.detail-box{min-width:0}'));
  assert.ok(appCss.includes('.logo-preview{max-width:min(160px,100%);max-height:96px'));
  assert.ok(appCss.includes('.invoice-logo{max-width:min(110px,100%)!important;max-height:72px!important'));

  // Settings logo preview uses .logo-preview and cache-busting query
  assert.ok(appJs.includes('src="/api/sales/settings/logo?t=\'+Date.now()+\'" alt="لوگوی شرکت" class="logo-preview"'));

  // logoBase64 automatically downscales uploaded images to max 360px side & <= 180KB
  assert.ok(appJs.includes('const maxSide=360;'));
  assert.ok(appJs.includes('blob.size<=180000'));
  assert.ok(appJs.includes('const lg=await logoBase64(file);data.logoDataBase64=lg.base64;data.logoMimeType=lg.mime'));
});
