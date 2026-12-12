const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');

function backup(relPath) {
  const full = path.join(__dirname, '..', relPath);
  const safeName = relPath.replace(/[\\\/]/g, '_');
  fs.copyFileSync(full, path.join(backupDir, `${safeName}.${ts}.bak`));
  console.log(`💾 بکاپ: ${relPath}`);
}

const publicDir = path.join(__dirname, '..', 'public');
const svgPath = path.join(publicDir, 'icon.svg');

if (!fs.existsSync(svgPath)) {
  console.error('❌ icon.svg پیدا نشد');
  process.exit(1);
}

const svgBuffer = fs.readFileSync(svgPath);
const sizes = [192, 512, 180, 32];

// ═══════════════════════════════════════════
// ۱. ساخت PNG ها
// ═══════════════════════════════════════════
(async () => {
  for (const size of sizes) {
    const outPath = path.join(publicDir, `icon-${size}.png`);
    await sharp(svgBuffer)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(outPath);
    console.log(`✅ icon-${size}.png ساخته شد`);
  }

  // نسخه maskable برای اندروید ۱۲+ (با حاشیه امن ۲۰٪)
  const maskableSize = 512;
  const innerSize = Math.round(maskableSize * 0.6);
  const padding = Math.round((maskableSize - innerSize) / 2);
  const innerBuffer = await sharp(svgBuffer).resize(innerSize, innerSize).png().toBuffer();

  await sharp({
    create: {
      width: maskableSize,
      height: maskableSize,
      channels: 4,
      background: { r: 79, g: 70, b: 229, alpha: 1 } // رنگ #4f46e5
    }
  })
    .composite([{ input: innerBuffer, top: padding, left: padding }])
    .png()
    .toFile(path.join(publicDir, 'icon-maskable-512.png'));
  console.log('✅ icon-maskable-512.png ساخته شد');

  // ═══════════════════════════════════════════
  // ۲. به‌روزرسانی manifest.json
  // ═══════════════════════════════════════════
  const manifestPath = path.join(publicDir, 'manifest.json');
  backup('public/manifest.json');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.icons = [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ];
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log('✅ manifest.json به‌روز شد');

  // ═══════════════════════════════════════════
  // ۳. به‌روزرسانی index.html (اضافه کردن apple-touch-icon)
  // ═══════════════════════════════════════════
  const htmlPath = path.join(publicDir, 'index.html');
  backup('public/index.html');
  let html = fs.readFileSync(htmlPath, 'utf8');

  const appleIconMarker = '<link rel="apple-touch-icon" href="icon.svg">';
  const newAppleIcons = `<link rel="apple-touch-icon" sizes="180x180" href="icon-180.png">
  <link rel="icon" type="image/png" sizes="32x32" href="icon-32.png">`;

  if (html.includes(appleIconMarker)) {
    html = html.replace(appleIconMarker, newAppleIcons);
    fs.writeFileSync(htmlPath, html, 'utf8');
    console.log('✅ index.html به‌روز شد');
  } else {
    console.log('⏭️ marker apple-touch-icon پیدا نشد');
  }

  // ═══════════════════════════════════════════
  // ۴. CACHE_VERSION
  // ═══════════════════════════════════════════
  const swPath = path.join(publicDir, 'service-worker.js');
  backup('public/service-worker.js');
  let sw = fs.readFileSync(swPath, 'utf8');
  sw = sw.replace(/const CACHE_VERSION = 'v\d+';/, `const CACHE_VERSION = 'v${Date.now()}';`);
  fs.writeFileSync(swPath, sw, 'utf8');
  console.log('✅ CACHE_VERSION به‌روز شد');

  console.log('\n✅ تمام! همه آیکون‌ها ساخته شدن');
})().catch(err => {
  console.error('❌ خطا:', err.message);
  process.exit(1);
});