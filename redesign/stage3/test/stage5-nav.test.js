import test from 'node:test';
import assert from 'node:assert/strict';
import { appCss, appJs, lucideIcons, pageHtml } from '../src/ui.js';

test('bottom nav: frosted glass flat bar without protruding bubble and with mobile keyboard jump guard', () => {
  assert.doesNotMatch(appJs, /class="nav-bubble"/);
  assert.doesNotMatch(appJs, /class="nav-bg"/);
  assert.doesNotMatch(appJs, /navNotchPath/);
  assert.doesNotMatch(appCss, /top:-15px/);
  assert.match(appCss, /\.app-nav,\.admin-tabs\{[^}]*position:fixed;left:0;right:0;bottom:0/);
  assert.match(appCss, /\.app-nav,\.admin-tabs\{[^}]*backdrop-filter:blur\(14px\)/);
  assert.match(appCss, /\.app-nav,\.admin-tabs\{[^}]*background:rgba\(30,37,46,\.84\)/);
  assert.match(appCss, /\.app-nav,\.admin-tabs\{[^}]*border-radius:18px 18px 0 0/);
  assert.match(appCss, /body\.kb-open \.app-nav,body\.kb-open \.admin-tabs\{[^}]*pointer-events:none/);
  assert.match(appCss, /\.app-nav \.tab\.active \.nav-disc,\.admin-tabs \.tab\.active \.nav-disc\{[^}]*background:var\(--nav\)/);
  assert.match(appCss, /\.app-nav \.tab \.nav-label,\.admin-tabs \.tab \.nav-label\{[^}]*color:rgba\(255,255,255,\.72\)/);
  assert.match(appCss, /html,body\{[^}]*overflow-x:clip/);
  assert.match(pageHtml('/app'), /interactive-widget=overlays-content/);
  assert.match(appJs, /setupMobileNavGuard/);
  assert.match(appJs, /kb-open/);
});

test('bottom nav: five primary customer items, the rest behind a More sheet', () => {
  assert.match(appJs, /data-nav="more"/);
  assert.match(appJs, /id="more-sheet"/);
  assert.match(appJs, /class="more-item" data-nav="warehouses"/);
  assert.match(appJs, /class="more-item" data-nav="settings"/);
  assert.match(appJs, /id="logout-sheet"/);
  assert.match(appJs, /data-close-more/);
  assert.match(appJs, /dataset\.nav==='settings'\)\{salTab='settings';renderSales\(\)/);
  assert.match(appJs, /dataset\.nav==='more'\)\{[\s\S]*?classList\.toggle\('open'\)/);
  assert.match(appCss, /\.app-nav \[data-nav="warehouses"\],\.app-nav \[data-nav="setup"\],\.app-nav \.nav-logout\{display:none\}/);
  assert.match(appCss, /\.app-nav \.nav-more\{display:flex\}/);
  assert.match(appCss, /\.nav-more\{display:none\}/);
  assert.match(appCss, /\.more-sheet\{display:none\}/);
  assert.match(appCss, /\.more-sheet\.open\{[^}]*position:fixed/);
  assert.match(appCss, /padding-bottom:calc\(92px \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(appCss, /\.sticky-actions\{bottom:calc\(92px \+ env\(safe-area-inset-bottom\)\)\}/);
});

test('bottom nav: admin keeps exactly five tabs with the same frosted-glass bar', () => {
  const adminTabs = (pageHtml('/admin').match(/data-tab="(overview|registrations|tenants|ai|audit)"/g) || []).length;
  assert.equal(adminTabs, 5);
  assert.doesNotMatch(pageHtml('/admin'), /class="nav-bg"/);
  assert.doesNotMatch(pageHtml('/admin'), /class="nav-bubble"/);
  assert.match(appCss, /\.admin-tabs \.tab \.nav-disc/);
  assert.match(appCss, /\.admin-tabs \[data-tab="overview"\]\{[^}]*--nav:#1d4ed8/);
  assert.match(appCss, /\.admin-tabs \[data-tab="ai"\]\{[^}]*--nav:#6d28d9/);
  assert.match(appCss, /\.admin-tabs \[data-tab="audit"\]\{[^}]*--nav:#475569/);
});

test('bottom nav: Lucide ellipsis icon exists and client bundle parses', () => {
  assert.ok(lucideIcons.ellipsis && lucideIcons.ellipsis.includes('<circle'));
  assert.match(appJs, /icon\('ellipsis'\)/);
  assert.doesNotThrow(() => new Function(appJs));
});

test('section colors: one color per section across nav, page, hero icon and boxes', () => {
  assert.match(appCss, /\.app-nav \[data-nav="sales"\]\{[^}]*--nav:#c026d3/);
  assert.match(appCss, /\.section-sales\{--accent:#c026d3;--accent-bg:#fae8ff\}/);
  assert.doesNotMatch(appCss, /#be123c/);
  assert.doesNotMatch(appCss, /#fde7ec/);
  assert.match(appCss, /\.app-nav \[data-nav="purchases"\][^}]*--nav:#b45309/);
  assert.match(appCss, /\.section-purchases\{--accent:#b45309;--accent-bg:#fdeeda\}/);
  assert.match(appCss, /\[class\*="section-"\] \.hero-icon\{background:var\(--accent\);color:#fff/);
  assert.match(appCss, /\[class\*="section-"\] \.line-total\{color:var\(--accent\)\}/);
  assert.match(appCss, /\[class\*="section-"\] \.detail-box\{background:var\(--accent-bg\);border-right:4px solid var\(--accent\)\}/);
  assert.match(appCss, /\.section-purchases \.purchase-tabs \.tab\.active,\.section-sales \.sale-tabs \.tab\.active\{background:var\(--accent\)/);
  assert.match(appCss, /\.admin-card \.button:not\(\.secondary\):not\(\.danger\)\{background:var\(--accent\)\}/);
  assert.match(appCss, /\.admin-card \.admin-stat \.icon\{background:var\(--accent\);color:#fff/);
  assert.match(appCss, /\.admin-stage5\{--accent:#c026d3;--accent-bg:#fae8ff\}/);
  assert.match(appCss, /\.admin-stage5-settings\{--accent:#475569;--accent-bg:#e8edf2\}/);
});