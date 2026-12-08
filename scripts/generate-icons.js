import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function createPNG(width, height, drawFn) {
  // Color type 6 = RGBA (4 bytes per pixel)
  // Each scanline begins with a filter byte (0 = None)
  const rowStride = 1 + width * 4;
  const rawData = Buffer.alloc(rowStride * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowStride;
    rawData[rowOffset] = 0; // Filter: None
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = drawFn(x, y, width, height);
      const pixelOffset = rowOffset + 1 + x * 4;
      rawData[pixelOffset] = r;
      rawData[pixelOffset + 1] = g;
      rawData[pixelOffset + 2] = b;
      rawData[pixelOffset + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData);

  function createChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);

    const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = crc32(typeAndData);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc, 0);

    return Buffer.concat([len, typeAndData, crcBuf]);
  }

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // color type: RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace

  const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrChunk = createChunk('IHDR', ihdrData);
  const idatChunk = createChunk('IDAT', compressed);
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([pngHeader, ihdrChunk, idatChunk, iendChunk]);
}

// CRC32 implementation
function crc32(buf) {
  let table = [];
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }

  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Tanjiro brand colors
// Dark base: #1B1B1B (27, 27, 27)
// Emerald green: #00C975 (0, 201, 117)
// Vibrant orange: #FC6E20 (252, 110, 32)
// Warm cream: #FFE7D0 (255, 231, 208)
// Border dark: #323232 (50, 50, 50)

function drawTanjiroIcon(isMaskable) {
  return function (x, y, w, h) {
    const cx = w / 2;
    const cy = h / 2;
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // If maskable, safe zone is inner 80% (dist < w * 0.40)
    // Background
    let r = 27, g = 27, b = 27, a = 255;

    // Checkered pattern inside a circle
    const maxRadius = isMaskable ? w * 0.38 : w * 0.44;

    if (dist < maxRadius) {
      // 8x8 check grid
      const gridSize = (maxRadius * 2) / 8;
      const gx = Math.floor((x - (cx - maxRadius)) / gridSize);
      const gy = Math.floor((y - (cy - maxRadius)) / gridSize);

      if ((gx + gy) % 2 === 0) {
        // Emerald green
        r = 0; g = 201; b = 117;
      } else {
        // Dark
        r = 27; g = 27; b = 27;
      }
    }

    // Central circular badge
    const badgeRadius = maxRadius * 0.58;
    if (dist < badgeRadius) {
      // Dark disc
      r = 27; g = 27; b = 27;
      // Orange ring around badge
      if (dist > badgeRadius - (w * 0.025)) {
        r = 252; g = 110; b = 32; // #FC6E20
      } else {
        // Inner symbol: stylized fire / flame / T
        const fireDist = dist / badgeRadius;
        if (fireDist < 0.6) {
          // Flame shape
          if (Math.abs(dx) < badgeRadius * 0.35 && dy < badgeRadius * 0.35 && dy > -badgeRadius * 0.45) {
            // Orange flame
            r = 252; g = 110; b = 32;
            // Center warm cream
            if (Math.abs(dx) < badgeRadius * 0.18 && dy < badgeRadius * 0.2 && dy > -badgeRadius * 0.25) {
              r = 255; g = 231; b = 208;
            }
          }
        }
      }
    }

    return [r, g, b, a];
  };
}

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// 192x192
const buf192 = createPNG(192, 192, drawTanjiroIcon(false));
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), buf192);

// 512x512
const buf512 = createPNG(512, 512, drawTanjiroIcon(false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), buf512);

// 512x512 maskable (has safe zone margin for Android adaptive icons)
const bufMaskable = createPNG(512, 512, drawTanjiroIcon(true));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), bufMaskable);

// apple-touch-icon 180x180
const bufApple = createPNG(180, 180, drawTanjiroIcon(false));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), bufApple);

console.log('Successfully generated all PWA icon PNGs in public/ directory!');
