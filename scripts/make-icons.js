// Génère les icônes de l'app (brique sombre sur fond jaune) sans dépendance.
// Usage : node scripts/make-icons.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const OUT = path.join(__dirname, '..', 'assets');
fs.mkdirSync(OUT, { recursive: true });

const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc32 = (buf) => {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgba, alpha) {
  const ch = alpha ? 4 : 3;
  const raw = Buffer.alloc((w * ch + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * ch + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const o = y * (w * ch + 1) + 1 + x * ch;
      raw[o] = rgba[i];
      raw[o + 1] = rgba[i + 1];
      raw[o + 2] = rgba[i + 2];
      if (alpha) raw[o + 3] = rgba[i + 3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = alpha ? 6 : 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const INK = hex('#16161A');
const INK_HI = hex('#2B2B33');
const Y1 = hex('#FFD24D');
const Y2 = hex('#F5B700');

// distance signée à un rectangle arrondi centré en (cx, cy)
function sdRoundRect(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
}

/** Distance à la brique (unités : fraction de la taille), centrée en 0.5,0.5, largeur = scale. */
function brickDist(u, v, scale) {
  const bw = 0.56 * scale, bh = 0.32 * scale, sw = 0.17 * scale, sh = 0.09 * scale;
  const top = 0.5 - (bh + sh) / 2;
  const bodyCy = top + sh + bh / 2;
  const body = sdRoundRect(u, v, 0.5, bodyCy, bw / 2, bh / 2, 0.045 * scale);
  const studCy = top + sh / 2 + 0.01 * scale;
  const s1 = sdRoundRect(u, v, 0.5 - bw / 4, studCy, sw / 2, sh / 2 + 0.01 * scale, 0.03 * scale);
  const s2 = sdRoundRect(u, v, 0.5 + bw / 4, studCy, sw / 2, sh / 2 + 0.01 * scale, 0.03 * scale);
  const highlight = v < top + sh + bh * 0.32;
  return { d: Math.min(body, s1, s2), highlight };
}

function render(size, { bg, scale }) {
  const px = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size, v = (y + 0.5) / size;
      const i = (y * size + x) * 4;
      let r = 0, g = 0, b = 0, a = 0;
      if (bg) {
        const t = v;
        r = Y1[0] + (Y2[0] - Y1[0]) * t;
        g = Y1[1] + (Y2[1] - Y1[1]) * t;
        b = Y1[2] + (Y2[2] - Y1[2]) * t;
        a = 255;
      }
      const { d, highlight } = brickDist(u, v, scale);
      const cov = Math.max(0, Math.min(1, 0.5 - d * size)); // anticrénelage 1 px
      if (cov > 0) {
        const c = highlight ? INK_HI : INK;
        if (bg) {
          r = r + (c[0] - r) * cov; g = g + (c[1] - g) * cov; b = b + (c[2] - b) * cov;
        } else {
          r = c[0]; g = c[1]; b = c[2]; a = 255 * cov;
        }
      }
      px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
    }
  }
  return px;
}

const jobs = [
  ['icon.png', 1024, { bg: true, scale: 1 }, false], // iOS : pas de transparence
  ['adaptive-icon.png', 1024, { bg: false, scale: 0.72 }, true], // Android : zone sûre 66 %
  ['splash-icon.png', 1024, { bg: false, scale: 1.4 }, true],
  ['favicon.png', 48, { bg: true, scale: 1 }, false],
];
for (const [name, size, opts, alpha] of jobs) {
  fs.writeFileSync(path.join(OUT, name), png(size, size, render(size, opts), alpha));
  console.log('✓', name);
}
