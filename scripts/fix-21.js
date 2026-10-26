const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');

fs.copyFileSync(swPath, path.join(backupDir, `service-worker.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let content = fs.readFileSync(swPath, 'utf8');

// ═══════════ بازنویسی کامل استراتژی fetch ═══════════
const newSW = `const CACHE_VERSION = 'v${Date.now()}';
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

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(c => Promise.allSettled(PRECACHE.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // API bypass
  if (url.pathname.startsWith('/api/')) return;
  if (req.method !== 'GET') return;
  if (url.hostname.includes('supabase.co')) return;

  const isOwn = url.hostname === self.location.hostname;
  const isCdn = ['cdn.jsdelivr.net', 'unpkg.com'].includes(url.hostname);
  if (!isOwn && !isCdn) return;

  // ⭐ استراتژی Network-First برای همه درخواست‌ها
  event.respondWith(
    fetch(req)
      .then(res => {
        // ذخیره در کش برای استفاده آفلاین
        if (res && res.status === 200) {
          const resClone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, resClone));
        }
        return res;
      })
      .catch(() => {
        // فقط در صورت قطعی شبکه از کش استفاده کن
        return caches.match(req, { ignoreSearch: true });
      })
  );
});
`;

fs.writeFileSync(swPath, newSW, 'utf8');
console.log('✅ service-worker.js کاملاً بازنویسی شد (استراتژی Scorched-Earth)');
console.log('\n✅ تمام!');