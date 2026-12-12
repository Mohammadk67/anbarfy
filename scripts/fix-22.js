const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');

fs.copyFileSync(swPath, path.join(backupDir, `service-worker.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let content = fs.readFileSync(swPath, 'utf8');

// ═══════════ ۱. بازنویسی install با skipWaiting ═══════════
content = content.replace(
  /self\.addEventListener\('install',[\s\S]*?\}\);/,
  `self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(c => Promise.allSettled(PRECACHE.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});`
);

// ═══════════ ۲. بازنویسی activate با clients.claim ═══════════
content = content.replace(
  /self\.addEventListener\('activate',[\s\S]*?\}\);/,
  `self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => clients.claim())
  );
});`
);

// ═══════════ ۳. بازنویسی fetch با Network-First + Timeout ═══════════
const newFetch = `self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // API bypass
  if (url.pathname.startsWith('/api/')) return;
  if (req.method !== 'GET') return;
  if (url.hostname.includes('supabase.co')) return;

  const isOwn = url.hostname === self.location.hostname;
  const isCdn = ['cdn.jsdelivr.net', 'unpkg.com'].includes(url.hostname);
  if (!isOwn && !isCdn) return;

  // ⭐ Navigation requests: Network-First با Timeout 3 ثانیه
  if (req.mode === 'navigate') {
    event.respondWith(
      Promise.race([
        fetch(req).then(res => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
          }
          return res;
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('timeout')), 3000)
        )
      ])
      .catch(() => caches.match(req, { ignoreSearch: true }))
      .then(cached => cached || caches.match('./index.html'))
    );
    return;
  }

  // ⭐ سایر درخواست‌ها: Network-First ساده
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
`;

content = content.replace(/self\.addEventListener\('fetch',[\s\S]*?\n\}\);/, newFetch);

// ═══════════ ۴. به‌روزرسانی CACHE_VERSION ═══════════
content = content.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);

fs.writeFileSync(swPath, content, 'utf8');
console.log('✅ service-worker.js بازنویسی شد');
console.log('✅ skipWaiting + clients.claim + Network-First با Timeout 3s');
console.log('\n✅ تمام!');