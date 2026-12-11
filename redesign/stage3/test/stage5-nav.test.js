import test from 'node:test';
import assert from 'node:assert/strict';
import { appCss, appJs, lucideIcons, pageHtml } from '../src/ui.js';

test('bottom nav: one sliding bubble with a real SVG notch bar in the active section color', () => {
  // A single absolutely positioned bubble, not one raised disc per tab.
  assert.match(appJs, /class="nav-bubble"/);
  assert.match(appJs, /class="nav-bg"/);
  assert.match(appJs, /navNotchPath/);
  assert.match(appJs, /positionNavBubble/);
  assert.match(appJs, /navEaseOutBack/);
  // The bar background is an SVG path, and the notch is drawn into that path.
  assert.match(appCss, /\.app-nav \.nav-bg,\.admin-tabs \.nav-bg\{[^}]*position:absolute/);
  assert.match(appCss, /\.app-nav \.nav-bg path,\.admin-tabs \.nav-bg path\{[^}]*fill:#17202a/);
  assert.match(appCss, /\.app-nav \.nav-bubble,\.admin-tabs \.nav-bubble\{[^}]*top:-20px/);
  assert.match(appCss, /\.app-nav \.nav-bubble,\.admin-tabs \.nav-bubble\{[^}]*width:56px/);
  assert.match(appCss, /\.app-nav \.nav-bubble,\.admin-tabs \.nav-bubble\{[^}]*border-radius:50%/);
  // The bubble takes the active section color and the active icon inside it.
  assert.match(appJs, /bubble\.style\.background=color/);
  assert.match(appJs, /getPropertyValue\('--nav'\)/);
  assert.match(appJs, /bubble\.innerHTML=disc\?disc\.innerHTML:''/);
  // The tab's own disc is hidden under the bubble instead of being raised.
  assert.match(appCss, /\.app-nav \.tab\.active \.nav-disc,\.admin-tabs \.tab\.active \.nav-disc\{[^}]*opacity:0/);
  assert.doesNotMatch(appCss, /margin-top:-34px/);
  // The bubble slides with a spring-like overshoot, and honors reduced motion.
  assert.match(appJs, /dur=420/);
  assert.match(appJs, /prefers-reduced-motion: reduce/);
  // Physical pixel positions, so RTL puts the bubble on the right-hand tab.
  assert.match(appJs, /active\.offsetLeft\+active\.offsetWidth\/2/);
  assert.match(appJs, /offsetParent!==null/);
  // Bubble and notch are mobile-only; desktop keeps the full tab row.
  assert.match(appCss, /\.nav-bg,\.nav-bubble\{display:none\}/);
  assert.match(appCss, /\.app-nav \.nav-bg,\.admin-tabs \.nav-bg\{[^}]*display:block/);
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

test('bottom nav: admin keeps exactly five tabs and the same sliding-bubble treatment', () => {
  const adminTabs = (pageHtml('/admin').match(/data-tab="(overview|registrations|tenants|ai|audit)"/g) || []).length;
  assert.equal(adminTabs, 5);
  assert.match(pageHtml('/admin'), /class="nav-bg"/);
  assert.match(pageHtml('/admin'), /class="nav-bubble"/);
  assert.match(appCss, /\.admin-tabs \.tab \.nav-disc/);
  assert.match(appCss, /\.admin-tabs \[data-tab="overview"\]\{[^}]*--nav:#1d4ed8/);
  assert.match(appCss, /\.admin-tabs \[data-tab="ai"\]\{[^}]*--nav:#6d28d9/);
  // Audit stays its own tab and is never folded into the overview.
  assert.match(appCss, /\.admin-tabs \[data-tab="audit"\]\{[^}]*--nav:#475569/);
});

test('bottom nav: Lucide ellipsis icon exists and client bundle parses', () => {
  assert.ok(lucideIcons.ellipsis && lucideIcons.ellipsis.includes('<circle'));
  assert.match(appJs, /icon\('ellipsis'\)/);
  assert.doesNotThrow(() => new Function(appJs));
});

test('section colors: one color per section across nav, page, hero icon and boxes', () => {
  // Sales is magenta now, not rose.
  assert.match(appCss, /\.app-nav \[data-nav="sales"\]\{[^}]*--nav:#c026d3/);
  assert.match(appCss, /\.section-sales\{--accent:#c026d3;--accent-bg:#fae8ff\}/);
  assert.doesNotMatch(appCss, /#be123c/);
  assert.doesNotMatch(appCss, /#fde7ec/);
  // Purchases is orange everywhere.
  assert.match(appCss, /\.app-nav \[data-nav="purchases"\][^}]*--nav:#b45309/);
  assert.match(appCss, /\.section-purchases\{--accent:#b45309;--accent-bg:#fdeeda\}/);
  // The hero icon is a filled disc in the section color, not a bare green icon.
  assert.match(appCss, /\[class\*="section-"\] \.hero-icon\{background:var\(--accent\);color:#fff/);
  // Line totals and invoice detail boxes follow the section color, so a
  // purchase invoice box can never show up green inside the orange section.
  assert.match(appCss, /\[class\*="section-"\] \.line-total\{color:var\(--accent\)\}/);
  assert.match(appCss, /\[class\*="section-"\] \.detail-box\{background:var\(--accent-bg\);border-right:4px solid var\(--accent\)\}/);
  // Purchase and sale sub-tabs use the section color when active, not green.
  assert.match(appCss, /\.section-purchases \.purchase-tabs \.tab\.active,\.section-sales \.sale-tabs \.tab\.active\{background:var\(--accent\)/);
  // Super-admin buttons and overview box icons follow the admin section color.
  assert.match(appCss, /\.admin-card \.button:not\(\.secondary\):not\(\.danger\)\{background:var\(--accent\)\}/);
  assert.match(appCss, /\.admin-card \.admin-stat \.icon\{background:var\(--accent\);color:#fff/);
  // Stage 5 admin management is magenta, its settings block stone gray.
  assert.match(appCss, /\.admin-stage5\{--accent:#c026d3;--accent-bg:#fae8ff\}/);
  assert.match(appCss, /\.admin-stage5-settings\{--accent:#475569;--accent-bg:#e8edf2\}/);
});
