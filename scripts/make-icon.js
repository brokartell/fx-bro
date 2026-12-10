// Erzeugt das App-Icon (Pixel-Art) als PNG und ICO ohne externe Abhängigkeiten.
'use strict';
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

// FX-Bro-Symbol: der Bro aus Pixel Bro mit lila Kopfhörern auf FX-Gelb (32 × 32 Pixel, Entwurf izec313)
const art = [
  '................................',
  '................................',
  '....########################....',
  '....########################....',
  '..##aaaaaahhhhhhhhhhhhaaaaaa##..',
  '..##aaaaaahhhhhhhhhhhhaaaaaa##..',
  '..##aaaahhpppppppppppphhaaaa##..',
  '..##aaaahhpppppppppppphhaaaa##..',
  '..##aahhpppppppppppppppphhaa##..',
  '..##aahhpppppppppppppppphhaa##..',
  '..##aahhppsssssssssspppphhaa##..',
  '..##aahhppsssssssssspppphhaa##..',
  '..##hhhhsssssssssssssssshhhh##..',
  '..##hhhhsssssssssssssssshhhh##..',
  '..##hhhhsskkkksssskkkksshhhh##..',
  '..##hhHHsskkkksssskkkkssHHhh##..',
  '..##hhHHkkkkkkkkkkkkkkkkHHhh##..',
  '..##hhHHkkkkkkkkkkkkkkkkHHhh##..',
  '..##hhHHsskkkksssskkkkssHHhh##..',
  '..##hhhhsskkkksssskkkksshhhh##..',
  '..##aahhsssssssssssssssshhaa##..',
  '..##aahhsssssssssssssssshhaa##..',
  '..##aaaassssswwwwwwsssssaaaa##..',
  '..##aaaassssswwwwwwsssssaaaa##..',
  '..##aaaaaassssssssssssaaaaaa##..',
  '..##aaaaaassssssssssssaaaaaa##..',
  '..##aaaaaaaassssssssaaaaaaaa##..',
  '..##aaaaaaaassssssssaaaaaaaa##..',
  '....########################....',
  '....########################....',
  '................................',
  '................................',
];
const C = {
  '.': [0, 0, 0, 0], '#': [36, 26, 5, 255], a: [255, 176, 32, 255], h: [124, 92, 255, 255], H: [80, 56, 200, 255],
  p: [255, 122, 198, 255], s: [255, 214, 150, 255], k: [20, 20, 30, 255], w: [255, 255, 255, 255],
};
const N = art.length; // Rastergröße (32 × 32)
function px(x, y) {
  return C[art[y][x]];
}
/** Farbe eines Zielpixels: ab 32 px genau das Raster, darunter Mittelwert der überdeckten Rasterpunkte. */
function sample(x, y, size) {
  if (size >= N) { const sc = size / N; return px(Math.floor(x / sc), Math.floor(y / sc)); }
  const f = N / size, acc = [0, 0, 0, 0];
  let n = 0;
  for (let yy = Math.floor(y * f); yy < Math.ceil((y + 1) * f); yy++) {
    for (let xx = Math.floor(x * f); xx < Math.ceil((x + 1) * f); xx++) {
      const c = px(xx, yy); const al = c[3] / 255;
      acc[0] += c[0] * al; acc[1] += c[1] * al; acc[2] += c[2] * al; acc[3] += c[3]; n++;
    }
  }
  const a = acc[3] / n;
  return a ? [acc[0] / (acc[3] / 255), acc[1] / (acc[3] / 255), acc[2] / (acc[3] / 255), a].map(Math.round) : [0, 0, 0, 0];
}

function png(size, out) {
  const file = pngBuffer(size);
  if (out) fs.writeFileSync(out, file);
  return file;
}

function pngBuffer(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const c = sample(x, y, size);
      raw.set(c, y * (size * 4 + 1) + 1 + x * 4);
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const file = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
  return file;
}

// ICO-Datei mit eingebetteten PNGs (Windows Vista+)
function ico(sizes, out) {
  const imgs = sizes.map((s) => pngBuffer(s));
  const header = Buffer.alloc(6 + 16 * imgs.length);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(imgs.length, 4);
  let offset = header.length;
  imgs.forEach((img, i) => {
    const e = 6 + i * 16, s = sizes[i];
    header[e] = s >= 256 ? 0 : s; header[e + 1] = s >= 256 ? 0 : s;
    header[e + 2] = 0; header[e + 3] = 0;
    header.writeUInt16LE(1, e + 4); header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(img.length, e + 8); header.writeUInt32LE(offset, e + 12);
    offset += img.length;
  });
  fs.writeFileSync(out, Buffer.concat([header, ...imgs]));
}

const root = path.join(__dirname, '..');
png(256, path.join(root, 'src', 'icon.png'));
png(512, path.join(root, 'build', 'icon.png'));
ico([16, 24, 32, 48, 64, 128, 256], path.join(root, 'build', 'icon.ico'));
console.log('Icons erzeugt.');
