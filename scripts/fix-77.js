const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');

function backup(relPath) {
  const full = path.join(__dirname, '..', relPath);
  const safeName = relPath.replace(/[\\\/]/g, '_');
  fs.copyFileSync(full, path.join(backupDir, `${safeName}.${ts}.bak`));
  console.log(`💾 بکاپ: ${relPath}`);
}

backup('public/icon.svg');
const iconPath = path.join(__dirname, '..', 'public', 'icon.svg');

// آیکون جدید: جعبه انبار + حروف DG
const newIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4f46e5"/>
      <stop offset="100%" stop-color="#7c3aed"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <circle cx="256" cy="256" r="200" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="4"/>
  <g transform="translate(256 230)">
    <path d="M-140 -20 L-70 -90 L70 -90 L140 -20 L140 110 L-140 110 Z"
          fill="none" stroke="#fff" stroke-width="26" stroke-linejoin="round"/>
    <path d="M-140 -20 L0 50 L140 -20" fill="none" stroke="#fff" stroke-width="26" stroke-linejoin="round"/>
    <path d="M0 50 L0 110" stroke="#fff" stroke-width="26" stroke-linecap="round"/>
  </g>
  <text x="256" y="430" text-anchor="middle" font-family="Vazirmatn,Tahoma,sans-serif" font-size="60" font-weight="900" fill="#fbbf24">DG</text>
</svg>`;

fs.writeFileSync(iconPath, newIcon, 'utf8');
console.log('✅ آیکون جدید ساخته شد');

const sharp = require('sharp');
const svgBuffer = fs.readFileSync(iconPath);

(async () => {
  const sizes = [192, 512, 180, 32];
  for (const size of sizes) {
    await sharp(svgBuffer).resize(size, size).png()
      .toFile(path.join(__dirname, '..', 'public', `icon-${size}.png`));
    console.log(`✅ icon-${size}.png`);
  }

  const innerSize = Math.round(512 * 0.6);
  const padding = Math.round((512 - innerSize) / 2);
  const innerBuffer = await sharp(svgBuffer).resize(innerSize, innerSize).png().toBuffer();

  await sharp({
    create: { width: 512, height: 512, channels: 4, background: { r: 79, g: 70, b: 229, alpha: 1 } }
  })
    .composite([{ input: innerBuffer, top: padding, left: padding }])
    .png()
    .toFile(path.join(__dirname, '..', 'public', 'icon-maskable-512.png'));

  console.log('✅ icon-maskable-512.png');
  console.log('\n✅ تمام!');
})();