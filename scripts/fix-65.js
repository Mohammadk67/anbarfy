const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');

fs.copyFileSync(swPath, path.join(backupDir, `service-worker.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

const newSW = `// ═══════════════════════════════════════════════════════════
// Service Worker — آفلاین + آپدیت سریع (fix-65)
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
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-180.png'
];

// ─── نصب ───
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.allSettled(PRECACHE.map(url => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

// ─── فعال‌سازی ───
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// ─── Fetch: استراتژی امن ───
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // API bypass
  if (url.pathname.startsWith('/api/')) return;
  if (req.method !== 'GET') return;
  if (url.hostname.includes('supabase.co')) return;
  if (url.hostname === 'api.telegram.org') return;
  if (url.hostname === 'tile.openstreetmap.org') return;

  const isOwn = url.hostname === self.location.hostname;
  const isCDN = ['cdn.jsdelivr.net', 'unpkg.com'].includes(url.hostname);
  if (!isOwn && !isCDN) return;

  // ⚠️ مهم: فقط برای درخواست‌هایی که mode=no-cors یا same-origin هستن
  // ناوبری صفحه (HTML) — Network-First با timeout
  if (req.mode === 'navigate') {
    event.respondWith(
      Promise.race([
        fetch(req, { redirect: 'follow' }).then(res => {
          // ⚠️ فقط پاسخ‌های 200 با type='basic' رو کش کن
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(cache => cache.put('./index.html', clone)).catch(() => {});
          }
          return res;
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000))
      ])
      .catch(() => {
        return caches.match('./index.html').then(c => 
          c || caches.match('./') || new Response('Offline', { status: 503 })
        );
      })
    );
    return;
  }

  // فایل‌های استاتیک — Cache-First
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => {
      if (cached) {
        // پس‌زمینه: از شبکه آپدیت کن
        fetch(req, { redirect: 'follow' }).then(res => {
          if (res && res.status === 200 && res.type === 'basic') {
            caches.open(CACHE_NAME).then(cache => cache.put(req, res.clone())).catch(() => {});
          }
        }).catch(() => {});
        return cached;
      }
      // توی کش نبود — از شبکه
      return fetch(req, { redirect: 'follow' }).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone)).catch(() => {});
        }
        return res;
      }).catch(() => new Response('', { status: 503 }));
    })
  );
});

// ─── پیام‌ها ───
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
`;

fs.writeFileSync(swPath, newSW, 'utf8');
console.log('✅ service-worker.js بازنویسی شد');
console.log('   - redirect: follow اضافه شد');
console.log('   - فقط پاسخ‌های basic کش میشن');
console.log('   - CDN ها فیلتر شدن');

console.log('\n✅ تمام!');