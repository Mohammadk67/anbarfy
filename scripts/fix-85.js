const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const themePath = path.join(__dirname, '..', 'public', 'theme.css');

fs.copyFileSync(themePath, path.join(backupDir, `theme.css.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let theme = fs.readFileSync(themePath, 'utf8');

if (theme.includes('fix-85 — Splash + Toast + Skeleton')) {
  console.log('⏭️ قبلاً اضافه شده');
  process.exit(0);
}

const newCSS = `

/* ═══════════════════════════════════════════════════════════
   fix-85 — Splash + Toast + Skeleton
   ═══════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════════════
   ۱. SPLASH مدرن
   ═══════════════════════════════════════════════════════════ */
.splash-screen {
  background:
    radial-gradient(circle at 50% 40%, rgba(139, 92, 246, 0.15) 0%, transparent 60%),
    radial-gradient(circle at 50% 60%, rgba(79, 70, 229, 0.1) 0%, transparent 50%),
    linear-gradient(160deg, #f5f3ff 0%, #ede9fe 100%) !important;
  overflow: hidden;
}

:root[data-theme="dark"] .splash-screen {
  background:
    radial-gradient(circle at 50% 40%, rgba(139, 92, 246, 0.2) 0%, transparent 60%),
    radial-gradient(circle at 50% 60%, rgba(79, 70, 229, 0.15) 0%, transparent 50%),
    linear-gradient(160deg, #0f172a 0%, #1e1b4b 100%) !important;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .splash-screen {
    background:
      radial-gradient(circle at 50% 40%, rgba(139, 92, 246, 0.2) 0%, transparent 60%),
      radial-gradient(circle at 50% 60%, rgba(79, 70, 229, 0.15) 0%, transparent 50%),
      linear-gradient(160deg, #0f172a 0%, #1e1b4b 100%) !important;
  }
}

/* لوگو */
.splash-screen .splash-logo {
  width: 200px;
  max-width: 65vw;
  height: auto;
  filter: drop-shadow(0 20px 60px rgba(79, 70, 229, 0.4));
  animation: splashFloatModern 3s ease-in-out infinite;
  position: relative;
  z-index: 2;
}

@keyframes splashFloatModern {
  0%, 100% {
    transform: translateY(0) scale(1);
    filter: drop-shadow(0 20px 60px rgba(79, 70, 229, 0.4));
  }
  50% {
    transform: translateY(-12px) scale(1.03);
    filter: drop-shadow(0 28px 80px rgba(139, 92, 246, 0.5));
  }
}

/* متن */
.splash-screen .splash-text {
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 1.5px;
  color: var(--theme-primary);
  position: relative;
  padding-bottom: 22px;
  text-align: center;
  z-index: 2;
  animation: splashTextIn 1s ease-out;
}

@keyframes splashTextIn {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.splash-screen .splash-text::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 50px;
  height: 3px;
  border-radius: 3px;
  background: linear-gradient(90deg, var(--theme-primary), var(--theme-accent));
  animation: splashLineModern 2.5s ease-in-out infinite;
}

@keyframes splashLineModern {
  0%, 100% { width: 50px; opacity: 1; }
  50% { width: 100px; opacity: 0.6; }
}

/* حلقه چرخشی زیر متن */
.splash-screen::after {
  content: '';
  position: absolute;
  bottom: calc(env(safe-area-inset-bottom) + 60px);
  left: 50%;
  transform: translateX(-50%);
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 3px solid rgba(79, 70, 229, 0.15);
  border-top-color: var(--theme-primary);
  animation: splashSpin 0.9s linear infinite;
}

@keyframes splashSpin {
  to { transform: translateX(-50%) rotate(360deg); }
}

/* حلقه‌های تزئینی */
.splash-screen::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 15% 20%, rgba(79, 70, 229, 0.08) 0%, transparent 30%),
    radial-gradient(circle at 85% 80%, rgba(139, 92, 246, 0.08) 0%, transparent 30%);
  animation: splashBgPulse 4s ease-in-out infinite;
  pointer-events: none;
}

@keyframes splashBgPulse {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 1; }
}

/* ═══════════════════════════════════════════════════════════
   ۲. TOAST زیبا
   ═══════════════════════════════════════════════════════════ */
.toast {
  position: fixed !important;
  bottom: calc(env(safe-area-inset-bottom) + 110px) !important;
  left: 50% !important;
  transform: translateX(-50%) translateY(30px) scale(0.9) !important;
  background: var(--theme-surface-solid) !important;
  color: var(--theme-text) !important;
  padding: 14px 22px !important;
  border-radius: 16px !important;
  font-size: 13.5px !important;
  font-weight: 700 !important;
  opacity: 0 !important;
  pointer-events: none !important;
  transition: all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
  z-index: 400 !important;
  max-width: 90vw !important;
  text-align: center !important;
  box-shadow:
    0 20px 60px rgba(0, 0, 0, 0.15),
    0 4px 12px rgba(0, 0, 0, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.1) !important;
  border: 1.5px solid var(--theme-border) !important;
  -webkit-backdrop-filter: blur(24px) saturate(180%) !important;
  backdrop-filter: blur(24px) saturate(180%) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 6px !important;
}

.toast.show {
  opacity: 1 !important;
  transform: translateX(-50%) translateY(0) scale(1) !important;
}

.toast.success {
  background: linear-gradient(135deg, #059669, #10b981) !important;
  color: #fff !important;
  border-color: rgba(255, 255, 255, 0.2) !important;
}

.toast.error {
  background: linear-gradient(135deg, #dc2626, #ef4444) !important;
  color: #fff !important;
  border-color: rgba(255, 255, 255, 0.2) !important;
}

.toast i {
  font-size: 18px !important;
  flex-shrink: 0;
}

/* ═══════════════════════════════════════════════════════════
   ۳. SKELETON LOADING
   (به صورت خودکار روی لیست‌های خالی نمایش داده میشه)
   ═══════════════════════════════════════════════════════════ */
.list:empty::before {
  content: '';
  display: block;
  height: 78px;
  border-radius: 16px;
  background: linear-gradient(
    90deg,
    rgba(79, 70, 229, 0.06) 0%,
    rgba(79, 70, 229, 0.12) 50%,
    rgba(79, 70, 229, 0.06) 100%
  );
  background-size: 200% 100%;
  animation: skeletonShimmer 1.5s ease-in-out infinite;
  border-inline-start: 4px solid var(--accent-bar-color);
  opacity: 0.7;
}

.list:empty::after {
  content: '';
  display: block;
  height: 78px;
  border-radius: 16px;
  background: linear-gradient(
    90deg,
    rgba(79, 70, 229, 0.06) 0%,
    rgba(79, 70, 229, 0.12) 50%,
    rgba(79, 70, 229, 0.06) 100%
  );
  background-size: 200% 100%;
  animation: skeletonShimmer 1.5s ease-in-out infinite 0.15s;
  border-inline-start: 4px solid var(--accent-bar-color);
  opacity: 0.5;
  margin-top: 10px;
}

@keyframes skeletonShimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

:root[data-theme="dark"] .list:empty::before,
:root[data-theme="dark"] .list:empty::after {
  background: linear-gradient(
    90deg,
    rgba(139, 92, 246, 0.08) 0%,
    rgba(139, 92, 246, 0.18) 50%,
    rgba(139, 92, 246, 0.08) 100%
  );
  background-size: 200% 100%;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .list:empty::before,
  :root:not([data-theme="light"]) .list:empty::after {
    background: linear-gradient(
      90deg,
      rgba(139, 92, 246, 0.08) 0%,
      rgba(139, 92, 246, 0.18) 50%,
      rgba(139, 92, 246, 0.08) 100%
    );
    background-size: 200% 100%;
  }
}

/* ═══════════════════════════════════════════════════════════
   ۴. EMPTY STATE زیباتر
   ═══════════════════════════════════════════════════════════ */
.empty-state {
  padding: 60px 20px !important;
  font-size: 14px !important;
  font-weight: 600 !important;
  color: var(--theme-text-muted) !important;
  animation: emptyStateFade 0.5s ease-out;
}

.empty-state i {
  font-size: 56px !important;
  display: block !important;
  margin-bottom: 16px !important;
  opacity: 0.35 !important;
  animation: emptyStateFloat 3s ease-in-out infinite;
  color: var(--theme-primary) !important;
}

@keyframes emptyStateFade {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}

@keyframes emptyStateFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

/* ═══════════════════════════════════════════════════════════
   ۵. صفحه‌ها — انیمیشن ورود نرم‌تر
   ═══════════════════════════════════════════════════════════ */
.page.active {
  animation: pageEnterModern 0.35s cubic-bezier(0.22, 1, 0.36, 1) !important;
}

@keyframes pageEnterModern {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ═══════════════════════════════════════════════════════════
   ۶. آیتم‌ها — ورود با تأخیر مرحله‌ای
   ═══════════════════════════════════════════════════════════ */
.list > .item,
.list > .invoice-card,
.list > .wh-card,
.list > .low-item {
  animation: itemEnterModern 0.3s ease-out backwards;
}

.list > *:nth-child(1) { animation-delay: 0.02s; }
.list > *:nth-child(2) { animation-delay: 0.04s; }
.list > *:nth-child(3) { animation-delay: 0.06s; }
.list > *:nth-child(4) { animation-delay: 0.08s; }
.list > *:nth-child(5) { animation-delay: 0.1s; }
.list > *:nth-child(6) { animation-delay: 0.12s; }
.list > *:nth-child(7) { animation-delay: 0.14s; }
.list > *:nth-child(8) { animation-delay: 0.16s; }
.list > *:nth-child(n+9) { animation-delay: 0.18s; }

@keyframes itemEnterModern {
  from {
    opacity: 0;
    transform: translateX(-8px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

/* ═══════════════════════════════════════════════════════════
   ۷. Splash Fade Out نرم‌تر
   ═══════════════════════════════════════════════════════════ */
.splash-screen.fade-out {
  opacity: 0 !important;
  transform: scale(1.05);
  transition: opacity 0.6s ease, transform 0.6s ease;
}
`;

theme += newCSS;
fs.writeFileSync(themePath, theme, 'utf8');

console.log('✅ Splash مدرن اضافه شد');
console.log('✅ Toast زیبا اضافه شد');
console.log('✅ Skeleton Loading اضافه شد');
console.log('✅ Empty State بهبود یافت');
console.log('✅ انیمیشن‌های ورود اضافه شد');
console.log('📊 حجم theme.css جدید: ' + (theme.length / 1024).toFixed(1) + ' KB');

// ═══════════════════════════════════════════
// CACHE_VERSION
// ═══════════════════════════════════════════
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');
fs.copyFileSync(swPath, path.join(backupDir, `service-worker.js.${ts}.bak`));
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
fs.writeFileSync(swPath, sw, 'utf8');
console.log('✅ CACHE_VERSION به‌روز شد');

console.log('\n✅ تمام!');