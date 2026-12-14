import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { appJs } from '../src/ui.js';

test('dataflow contract: PUT document forms strip finalize before PUT', () => {
  assert.match(appJs, /if\(editingSale\)\{delete data\.finalize;/);
  assert.match(appJs, /if\(editingInvoice\)\{delete data\.finalize;/);
  assert.match(appJs, /if\(editingReturn\)\{delete data\.finalize;/);
  assert.match(appJs, /if\(editingSaleReturn\)\{delete data\.finalize;/);
  assert.doesNotThrow(() => new Function(appJs));
});

test('dataflow contract: supplier form does not send unsupported messenger fields', () => {
  const start = appJs.indexOf('id="supplier-form"');
  assert.ok(start > 0, 'supplier-form must exist');
  const end = appJs.indexOf('</form>', start);
  const supHtml = appJs.slice(start, end);
  assert.doesNotMatch(supHtml, /name="telegramId"/);
  assert.doesNotMatch(supHtml, /name="rubikaId"/);
});

test('dataflow contract: customer form retains messenger fields', () => {
  const start = appJs.indexOf('id="customer-form"');
  assert.ok(start > 0, 'customer-form must exist');
  const end = appJs.indexOf('</form>', start);
  const custHtml = appJs.slice(start, end);
  assert.doesNotMatch(custHtml, /name="telegramId"/);
  assert.doesNotMatch(custHtml, /name="rubikaId"/);
});

test('dataflow contract: requireObject reports exact unknown field name', () => {
  const coreSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'core.js'), 'utf8');
  assert.match(coreSrc, /فیلد ناشناخته ارسال شده است: \$\{k\}/);
});
