import test from 'node:test';
import assert from 'node:assert/strict';
import { appCss, appJs, lucideIcons, pageHtml } from '../src/ui.js';

test('bottom nav: dark pill bar with raised active disc in the section color', () => {
  assert.match(appCss, /\.app-nav,\.admin-tabs\{[^}]*background:#17202a/);
  assert.match(appCss, /\.app-nav,\.admin-tabs\{[^}]*border-radius:999px/);
  assert.match(appCss, /\.app-nav \.tab\.active \.nav-disc,\.admin-tabs \.tab\.active \.nav-disc\{[^}]*background:var\(--nav\)/);
  assert.match(appCss, /\.app-nav \.tab\.active \.nav-disc,\.admin-tabs \.tab\.active \.nav-disc\{[^}]*border-color:#f4f6f8/);
  assert.match(appCss, /\.app-nav \.tab\.active \.nav-disc,\.admin-tabs \.tab\.active \.nav-disc\{[^}]*margin-top:-34px/);
  // Raised disc uses the active section color, never one shared green.
  assert.match(appCss, /\.app-nav \[data-nav="home"\][^}]*--nav:#1d4ed8/);
  assert.match(appCss, /\.app-nav \[data-nav="inventory"\][^}]*--nav:#0f766e/);
  assert.match(appCss, /\.app-nav \[data-nav="purchases"\][^}]*--nav:#b45309/);
  assert.match(appCss, /\.app-nav \[data-nav="sales"\][^}]*--nav:#be123c/);
  assert.match(appCss, /\.app-nav \[data-nav="ai"\][^}]*--nav:#6d28d9/);
  assert.match(appCss, /\.app-nav \[data-nav="warehouses"\][^}]*--nav:#0369a1/);
  // Labels stay under the icons on the dark bar.
  assert.match(appCss, /\.app-nav \.tab \.nav-label,\.admin-tabs \.tab \.nav-label\{[^}]*color:rgba\(255,255,255,.72\)/);
});

test('bottom nav: five primary customer items, the rest behind a More sheet', () => {
  assert.match(appJs, /data-nav="more"/);
  assert.match(appJs, /id="more-sheet"/);
  assert.match(appJs, /class="more-item" data-nav="warehouses"/);
  assert.match(appJs, /class="more-item" data-nav="settings"/);
  assert.match(appJs, /id="logout-sheet"/);
  assert.match(appJs, /data-close-more/);
  // Settings jump opens the sales settings tab, it is not a dead link.
  assert.match(appJs, /dataset\.nav==='settings'\)\{salTab='settings';renderSales\(\)/);
  // The More button itself toggles the sheet instead of navigating away.
  assert.match(appJs, /dataset\.nav==='more'\)\{[\s\S]*?classList\.toggle\('open'\)/);
  // On mobile the overflow tabs leave the bar and the More button appears.
  assert.match(appCss, /\.app-nav \[data-nav="warehouses"\],\.app-nav \[data-nav="setup"\],\.app-nav \.nav-logout\{display:none\}/);
  assert.match(appCss, /\.app-nav \.nav-more\{display:flex\}/);
  // Desktop keeps the full tab row: More is hidden above the mobile breakpoint.
  assert.match(appCss, /\.nav-more\{display:none\}/);
  // The sheet is hidden by default and only opens on demand.
  assert.match(appCss, /\.more-sheet\{display:none\}/);
  assert.match(appCss, /\.more-sheet\.open\{[^}]*position:fixed/);
  // Content is not covered by the taller raised bar.
  assert.match(appCss, /padding-bottom:calc\(122px \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(appCss, /\.sticky-actions\{bottom:calc\(122px \+ env\(safe-area-inset-bottom\)\)\}/);
});

test('bottom nav: admin keeps exactly five tabs and the same pill treatment', () => {
  const adminTabs = (pageHtml('/admin').match(/data-tab="(overview|registrations|tenants|ai|audit)"/g) || []).length;
  assert.equal(adminTabs, 5);
  assert.match(appCss, /\.admin-tabs \.tab \.nav-disc/);
  assert.match(appCss, /\.admin-tabs \[data-tab="overview"\][^}]*--nav:#1d4ed8/);
  assert.match(appCss, /\.admin-tabs \[data-tab="ai"\][^}]*--nav:#6d28d9/);
});

test('bottom nav: Lucide ellipsis icon exists and client bundle parses', () => {
  assert.ok(lucideIcons.ellipsis && lucideIcons.ellipsis.includes('<circle'));
  assert.match(appJs, /icon\('ellipsis'\)/);
  assert.doesNotThrow(() => new Function(appJs));
});
