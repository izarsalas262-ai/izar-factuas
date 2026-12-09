const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Create PNG buffer using pure Node.js (zlib)
function createPNG(width, height, pixelData) {
  // pixelData is RGBA buffer of length width * height * 4
  const rawScanlines = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    rawScanlines[y * (1 + width * 4)] = 0; // Filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const srcIdx = (y * width + x) * 4;
      const dstIdx = y * (1 + width * 4) + 1 + x * 4;
      rawScanlines[dstIdx] = pixelData[srcIdx];         // R
      rawScanlines[dstIdx + 1] = pixelData[srcIdx + 1]; // G
      rawScanlines[dstIdx + 2] = pixelData[srcIdx + 2]; // B
      rawScanlines[dstIdx + 3] = pixelData[srcIdx + 3]; // A
    }
  }

  const compressed = zlib.deflateSync(rawScanlines);

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    
    // Calculate CRC32
    let c = 0xffffffff;
    const combined = Buffer.concat([typeBuf, data]);
    for (let i = 0; i < combined.length; i++) {
      c ^= combined[i];
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
    }
    crcBuf.writeInt32BE(~c, 0);

    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // Bit depth: 8
  ihdr[9] = 6; // Color type: 6 (RGBA)
  ihdr[10] = 0; // Compression: 0
  ihdr[11] = 0; // Filter: 0
  ihdr[12] = 0; // Interlace: 0

  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

// Draw the YG purple icon
function generateYGIconBuffer(size) {
  const buf = Buffer.alloc(size * size * 4);
  const radius = size * 0.22;
  const padding = size * 0.04;
  const cornerR = size * 0.18;

  function roundedRectDist(x, y, w, h, r) {
    const cx = Math.max(r, Math.min(x, w - r));
    const cy = Math.max(r, Math.min(y, h - r));
    return Math.hypot(x - cx, y - cy);
  }

  // Draw background & border
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = x / size;
      const ny = y / size;

      // Squircle bounds
      const minX = padding;
      const maxX = size - padding;
      const minY = padding;
      const maxY = size - padding;

      if (x < minX - 2 || x > maxX + 2 || y < minY - 2 || y > maxY + 2) {
        // Outside
        buf[idx] = 0;
        buf[idx + 1] = 0;
        buf[idx + 2] = 0;
        buf[idx + 3] = 0;
        continue;
      }

      // Check distance inside rounded box
      let dist = 0;
      if (x < minX + cornerR && y < minY + cornerR) dist = Math.hypot(x - (minX + cornerR), y - (minY + cornerR)) - cornerR;
      else if (x > maxX - cornerR && y < minY + cornerR) dist = Math.hypot(x - (maxX - cornerR), y - (minY + cornerR)) - cornerR;
      else if (x < minX + cornerR && y > maxY - cornerR) dist = Math.hypot(x - (minX + cornerR), y - (maxY - cornerR)) - cornerR;
      else if (x > maxX - cornerR && y > maxY - cornerR) dist = Math.hypot(x - (maxX - cornerR), y - (maxY - cornerR)) - cornerR;
      else {
        const dx = Math.max(minX - x, 0, x - maxX);
        const dy = Math.max(minY - y, 0, y - maxY);
        dist = Math.max(dx, dy);
      }

      if (dist > 1.5) {
        // Transparent
        buf[idx] = 0;
        buf[idx + 1] = 0;
        buf[idx + 2] = 0;
        buf[idx + 3] = 0;
      } else {
        // Gradient from dark indigo to vivid electric purple
        // Top: #130a47 (19, 10, 71)
        // Mid: #3b0a7d (59, 10, 125)
        // Bot: #7400f9 (116, 0, 249)
        const t = Math.max(0, Math.min(1, ny));
        let r, g, b;
        if (t < 0.5) {
          const lt = t / 0.5;
          r = Math.round(19 + lt * (59 - 19));
          g = Math.round(10 + lt * (10 - 10));
          b = Math.round(71 + lt * (125 - 71));
        } else {
          const lt = (t - 0.5) / 0.5;
          r = Math.round(59 + lt * (116 - 59));
          g = Math.round(10 + lt * (0 - 10));
          b = Math.round(125 + lt * (249 - 125));
        }

        // Inner/Outer borders
        if (dist > -2 && dist <= 0.5) {
          // Outer thin light purple border
          r = 210; g = 180; b = 255;
        } else if (dist > -5 && dist <= -3.5) {
          // Inner subtle highlight border
          r = Math.min(255, r + 70);
          g = Math.min(255, g + 50);
          b = 255;
        }

        // Anti-aliasing alpha
        let alpha = 255;
        if (dist > -0.5 && dist <= 1.5) {
          alpha = Math.round(255 * (1 - (dist + 0.5) / 2));
        }

        buf[idx] = r;
        buf[idx + 1] = g;
        buf[idx + 2] = b;
        buf[idx + 3] = alpha;
      }
    }
  }

  // Draw "Y:G" raster characters
  // Let's define vector-like stroke segments for Y, :, G
  function fillQuad(x1, y1, x2, y2, x3, y3, x4, y4, color) {
    const minX = Math.floor(Math.min(x1, x2, x3, x4));
    const maxX = Math.ceil(Math.max(x1, x2, x3, x4));
    const minY = Math.floor(Math.min(y1, y2, y3, y4));
    const maxY = Math.ceil(Math.max(y1, y2, y3, y4));

    for (let py = minY; py <= maxY; py++) {
      if (py < 0 || py >= size) continue;
      for (let px = minX; px <= maxX; px++) {
        if (px < 0 || px >= size) continue;
        // Check point in polygon
        const pts = [[x1, y1], [x2, y2], [x3, y3], [x4, y4]];
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const xi = pts[i][0], yi = pts[i][1];
          const xj = pts[j][0], yj = pts[j][1];
          const intersect = ((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi);
          if (intersect) inside = !inside;
        }
        if (inside) {
          const idx = (py * size + px) * 4;
          buf[idx] = color[0];
          buf[idx + 1] = color[1];
          buf[idx + 2] = color[2];
          buf[idx + 3] = color[3];
        }
      }
    }
  }

  function fillRect(x, y, w, h, color) {
    for (let py = Math.floor(y); py < Math.floor(y + h); py++) {
      if (py < 0 || py >= size) continue;
      for (let px = Math.floor(x); px < Math.floor(x + w); px++) {
        if (px < 0 || px >= size) continue;
        const idx = (py * size + px) * 4;
        buf[idx] = color[0];
        buf[idx + 1] = color[1];
        buf[idx + 2] = color[2];
        buf[idx + 3] = color[3];
      }
    }
  }

  // Draw shadow first (offset +4px, +4px) then white foreground
  const layers = [
    { offX: size * 0.015, offY: size * 0.015, col: [60, 60, 60, 240] },
    { offX: 0, offY: 0, col: [255, 255, 255, 255] }
  ];

  for (const layer of layers) {
    const ox = layer.offX;
    const oy = layer.offY;
    const col = layer.col;

    // --- Letter 'Y' ---
    // Left diagonal branch
    fillQuad(
      size * 0.19 + ox, size * 0.39 + oy,
      size * 0.26 + ox, size * 0.39 + oy,
      size * 0.34 + ox, size * 0.52 + oy,
      size * 0.28 + ox, size * 0.52 + oy,
      col
    );
    // Right diagonal branch
    fillQuad(
      size * 0.44 + ox, size * 0.39 + oy,
      size * 0.37 + ox, size * 0.39 + oy,
      size * 0.28 + ox, size * 0.52 + oy,
      size * 0.34 + ox, size * 0.52 + oy,
      col
    );
    // Vertical stem of Y
    fillRect(size * 0.285 + ox, size * 0.50 + oy, size * 0.065, size * 0.16, col);

    // --- Colon ':' ---
    fillRect(size * 0.475 + ox, size * 0.44 + oy, size * 0.055, size * 0.07, col);
    fillRect(size * 0.475 + ox, size * 0.58 + oy, size * 0.055, size * 0.07, col);

    // --- Letter 'G' ---
    // Top bar
    fillRect(size * 0.60 + ox, size * 0.39 + oy, size * 0.22, size * 0.06, col);
    // Left spine
    fillRect(size * 0.58 + ox, size * 0.40 + oy, size * 0.068, size * 0.24, col);
    // Bottom bar
    fillRect(size * 0.60 + ox, size * 0.60 + oy, size * 0.22, size * 0.06, col);
    // Right lower vertical stem
    fillRect(size * 0.75 + ox, size * 0.50 + oy, size * 0.07, size * 0.15, col);
    // Middle horizontal crossbar
    fillRect(size * 0.68 + ox, size * 0.50 + oy, size * 0.12, size * 0.06, col);
  }

  return buf;
}

// Generate multi-size ICO file containing 16x16, 32x32, 48x48, 64x64, 128x128, 256x256
function createICO(sizes) {
  const pngBuffers = sizes.map(s => ({
    size: s,
    buf: createPNG(s, s, generateYGIconBuffer(s))
  }));

  // ICO header: 6 bytes
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // 1 = ICO
  header.writeUInt16LE(pngBuffers.length, 4); // Number of images

  // Directory entries: 16 bytes each
  const dirEntries = [];
  let offset = 6 + 16 * pngBuffers.length;

  for (const item of pngBuffers) {
    const entry = Buffer.alloc(16);
    entry[0] = item.size >= 256 ? 0 : item.size; // Width
    entry[1] = item.size >= 256 ? 0 : item.size; // Height
    entry[2] = 0; // Colors
    entry[3] = 0; // Reserved
    entry.writeUInt16LE(1, 4); // Color planes
    entry.writeUInt16LE(32, 6); // Bits per pixel
    entry.writeUInt32LE(item.buf.length, 8); // Size of image data
    entry.writeUInt32LE(offset, 12); // Offset of image data
    dirEntries.push(entry);
    offset += item.buf.length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngBuffers.map(p => p.buf)]);
}

// Generate files
const outDirs = [
  path.join(__dirname, '../public'),
  path.join(__dirname, '../electron'),
  path.join(__dirname, '../dist')
];

for (const d of outDirs) {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
}

// 512x512 PNG
const png512 = createPNG(512, 512, generateYGIconBuffer(512));
fs.writeFileSync(path.join(__dirname, '../public/icon.png'), png512);
fs.writeFileSync(path.join(__dirname, '../electron/icon.png'), png512);

// ICO (16, 32, 48, 64, 128, 256)
const ico = createICO([16, 32, 48, 64, 128, 256]);
fs.writeFileSync(path.join(__dirname, '../public/favicon.ico'), ico);
fs.writeFileSync(path.join(__dirname, '../electron/icon.ico'), ico);

console.log('Icons generated successfully!');
