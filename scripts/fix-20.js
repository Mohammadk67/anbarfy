const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const swPath = path.join(__dirname, '..', 'public', 'service-worker.js');

fs.copyFileSync(swPath, path.join(backupDir, `service-worker.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let content = fs.readFileSync(swPath, 'utf8');

// ═══════════ تغییر استراتژی از cache-first به network-first ═══════════
const oldHandleAsset = /async function handleAsset\(req\) \{[\s\S]*?\n\}/;

const newHandleAsset = `async function handleAsset(req) {
  // ✅ استراتژی Network-First: اول از سرور، بعد از کش
  try {
    const res = await fetch(req);
    // اگر پاسخ موفق بود، آن را در کش ذخیره کن
    if (res && res.status === 200) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(req, res.clone());
    }
    return res;
  } catch (e) {
    // اگر شبکه در دسترس نبود، از کش برگردان
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    return new Response('', { status: 503 });
  }
}`;

if (!oldHandleAsset.test(content)) {
  console.error('❌ handleAsset پیدا نشد');
  process.exit(1);
}

content = content.replace(oldHandleAsset, newHandleAsset);
console.log('✅ handleAsset به network-first تغییر کرد');

// ═══════════ به‌روزرسانی CACHE_VERSION ═══════════
content = content.replace(/const CACHE_VERSION = 'v\\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
console.log('✅ CACHE_VERSION به‌روز شد');

fs.writeFileSync(swPath, content, 'utf8');
console.log('\\n✅ تمام!');