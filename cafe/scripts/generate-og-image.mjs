import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, '..', 'public');
const assetsDir = path.join(__dirname, '..', 'src', 'assets');

async function generate() {
  console.log('Generating OG Image and Schema Images...');

  const width = 1200;
  const height = 630;

  // Background: Rich dark luxury gradient with gold accent tint
  const svgBanner = `
  <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0F0F11" />
        <stop offset="50%" stop-color="#181716" />
        <stop offset="100%" stop-color="#08080A" />
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="30%" r="60%">
        <stop offset="0%" stop-color="#D4AF37" stop-opacity="0.18" />
        <stop offset="100%" stop-color="#D4AF37" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#D4AF37" />
        <stop offset="50%" stop-color="#F3E5AB" />
        <stop offset="100%" stop-color="#AA7C11" />
      </linearGradient>
    </defs>
    
    <!-- Background Base -->
    <rect width="${width}" height="${height}" fill="url(#bg)"/>
    <rect width="${width}" height="${height}" fill="url(#glow)"/>
    
    <!-- Decorative border -->
    <rect x="24" y="24" width="${width - 48}" height="${height - 48}" rx="20" fill="none" stroke="#D4AF37" stroke-opacity="0.3" stroke-width="2"/>
    <rect x="32" y="32" width="${width - 64}" height="${height - 64}" rx="14" fill="none" stroke="#FFFFFF" stroke-opacity="0.05" stroke-width="1"/>

    <!-- Subtle badge -->
    <rect x="460" y="70" width="280" height="36" rx="18" fill="#D4AF37" fill-opacity="0.12" stroke="#D4AF37" stroke-opacity="0.4" stroke-width="1"/>
    <text x="600" y="93" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="#D4AF37" letter-spacing="4" text-anchor="middle">THOOTHUKUDI, TN</text>

    <!-- Main Title -->
    <text x="600" y="270" font-family="system-ui, -apple-system, sans-serif" font-size="64" font-weight="900" fill="url(#gold)" letter-spacing="6" text-anchor="middle">R SPORTS &amp; CAFE</text>
    
    <!-- Subtitle / Categories -->
    <text x="600" y="340" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="500" fill="#F7F5EF" letter-spacing="3" text-anchor="middle">PREMIER SPORTS TURF  •  ARTISAN CAFE  •  GOURMET DINING</text>

    <!-- Dividing Line -->
    <line x1="380" y1="390" x2="820" y2="390" stroke="#D4AF37" stroke-opacity="0.35" stroke-width="1.5" />

    <!-- Feature Highlights -->
    <text x="320" y="460" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="600" fill="#FFFFFF" fill-opacity="0.9" letter-spacing="2" text-anchor="middle">⚽ FLOODLIT TURF</text>
    <text x="600" y="460" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="600" fill="#FFFFFF" fill-opacity="0.9" letter-spacing="2" text-anchor="middle">☕ CLOUD COFFEE &amp; BITES</text>
    <text x="880" y="460" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="600" fill="#FFFFFF" fill-opacity="0.9" letter-spacing="2" text-anchor="middle">🎉 PRIVATE CELEBRATIONS</text>

    <!-- Domain footer -->
    <text x="600" y="550" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="600" fill="#D4AF37" fill-opacity="0.8" letter-spacing="3" text-anchor="middle">RSPORTSCAFE.COM</text>
  </svg>
  `;

  // Render to PNG: og-image.png
  const ogImagePath = path.join(publicDir, 'og-image.png');
  await sharp(Buffer.from(svgBanner))
    .png({ quality: 95 })
    .toFile(ogImagePath);
  console.log('Created:', ogImagePath);

  // Also create r-sports-cafe-thoothukudi.jpg for Schema.org
  const schemaJpgPath = path.join(publicDir, 'r-sports-cafe-thoothukudi.jpg');
  await sharp(Buffer.from(svgBanner))
    .jpeg({ quality: 92 })
    .toFile(schemaJpgPath);
  console.log('Created:', schemaJpgPath);
}

generate().catch(err => {
  console.error(err);
  process.exit(1);
});

