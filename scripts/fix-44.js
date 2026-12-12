const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');

fs.copyFileSync(swPath, path.join(backupDir, `service-worker.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

const newSW = `// ═══════════════════════════════════════════════════════════
// Service Worker — آفلاین + آپدیت سریع
// ═══════════════════════════════════════════════════════════
const CACHE_VERSION = 'v${Date.now()}';
const CACHE_NAME = 'anbar-' + CACHE_VERSION;

const PRECACHE = [
  './',
  './index.html',
  './style.css',
  './app2.js',
  './api.js',
  './db.js',
  './crm.js',
  './config.js',
  './notes.js',
  './map.js',
  './manifest.json',
  './icon.svg'
];

// ─── نصب: کش کردن فایل‌های اصلی + فعال‌سازی فوری ───
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.allSettled(PRECACHE.map(url => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

// ─── فعال‌سازی: پاک کردن کش‌های قدیمی + کنترل همه تب‌ها ───
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// ─── Fetch: استراتژی ترکیبی ───
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // درخواست‌های API رو دست نزن (همیشه مستقیم از شبکه)
  if (url.pathname.startsWith('/api/')) return;
  if (req.method !== 'GET') return;
  if (url.hostname.includes('supabase.co')) return;
  if (url.hostname === 'api.telegram.org') return;

  const isOwn = url.hostname === self.location.hostname;
  const isCDN = ['cdn.jsdelivr.net', 'unpkg.com', 'tile.openstreetmap.org'].includes(url.hostname);
  if (!isOwn && !isCDN) return;

  // ─── ناوبری (HTML): Network-First با timeout 3s، بعد cache ───
  if (req.mode === 'navigate') {
    event.respondWith(
      Promise.race([
        fetch(req).then(res => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(cache => cache.put('./index.html', clone));
          }
          return res;
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000))
      ])
      .catch(() => caches.match('./index.html').then(c => c || caches.match('./')))
    );
    return;
  }

  // ─── فایل‌های استاتیک: Cache-First (سرعت بالا + آفلاین) ───
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => {
      if (cached) {
        // در پس‌زمینه از شبکه آپدیت کن
        fetch(req).then(res => {
          if (res && res.status === 200) {
            caches.open(CACHE_NAME).then(cache => cache.put(req, res.clone()));
          }
        }).catch(() => {});
        return cached;
      }
      // توی کش نبود — از شبکه بگیر
      return fetch(req).then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
        }
        return res;
      }).catch(() => new Response('', { status: 503 }));
    })
  );
});

// ─── پیام‌ها از اپ ───
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
`;

fs.writeFileSync(swPath, newSW, 'utf8');
console.log('✅ service-worker.js بازنویسی شد');
console.log('   - آفلاین: ✅');
console.log('   - آپدیت سریع: ✅');

console.log('\n✅ تمام!');