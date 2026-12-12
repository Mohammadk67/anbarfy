const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');

// بکاپ از فایل فعلی
fs.copyFileSync(swPath, path.join(backupDir, `service-worker.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

// ═══════════ نوشتن Service Worker خودتخریب‌گر ═══════════
const scorchedEarthSW = `// ═══════════════════════════════════════════════════════════
// Service Worker خودتخریب‌گر (Scorched-Earth)
// این SW باعث می‌شود مرورگر فوراً نسخه جدید را دریافت کند
// ═══════════════════════════════════════════════════════════

self.addEventListener('install', () => {
  // بلافاصله فعال شود
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    // کنترل همه تب‌های باز
    clients.claim()
      .then(() => {
        // پاک کردن تمام کش‌های قدیمی
        return caches.keys().then(names => {
          return Promise.all(names.map(name => caches.delete(name)));
        });
      })
      .then(() => {
        // خودتخریبی: این Service Worker خودش را unregister می‌کند
        return self.registration.unregister();
      })
      .then(() => {
        // به همه کلاینت‌ها بگو که صفحه را رفرش کنند
        return self.clients.matchAll().then(clients => {
          clients.forEach(client => {
            client.postMessage({ type: 'SW_SELF_DESTRUCT' });
          });
        });
      })
  );
});

// فایل‌های استاتیک را از شبکه بگیر (بدون کش)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // API bypass
  if (url.pathname.startsWith('/api/')) return;
  if (event.request.method !== 'GET') return;
  if (url.hostname.includes('supabase.co')) return;
  
  // برای همه درخواست‌ها، مستقیم از شبکه بگیر
  event.respondWith(fetch(event.request));
});
`;

fs.writeFileSync(swPath, scorchedEarthSW, 'utf8');
console.log('✅ service-worker.js با استراتژی Scorched-Earth بازنویسی شد');

console.log('\\n✅ تمام!');