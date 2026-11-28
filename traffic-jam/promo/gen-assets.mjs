// Генерация промоматериалов (иконка, обложка, скриншоты уровней) без внешних зависимостей.
// Рендерит реальные доски из generateLevel() теми же цветами, что и игра.
// Запуск: node promo/gen-assets.mjs

import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateLevel } from '../src/lib/board.ts';

const OUT_DIR = dirname(fileURLToPath(import.meta.url));

const PALETTE = [
  [0xe8, 0x56, 0x4f],
  [0x4f, 0x8c, 0xe8],
  [0xf2, 0xc1, 0x4e],
  [0x5f, 0xbf, 0x6a],
  [0x9b, 0x6b, 0xe0],
  [0xf0, 0x8a, 0x3c],
];
const BG = [0x12, 0x16, 0x1c];
const CELL_BG = [0x19, 0x20, 0x2a];
const CELL_LINE = [0x26, 0x2f, 0x3c];
const LIGHT = [0xff, 0xf0, 0xaa];

function makeCanvas(w, h) {
  return { w, h, px: new Uint8ClampedArray(w * h * 4) };
}

function set(c, x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= c.w || y >= c.h) return;
  const i = (y * c.w + x) * 4;
  c.px[i] = r; c.px[i + 1] = g; c.px[i + 2] = b; c.px[i + 3] = a;
}

function fill(c, x0, y0, x1, y1, color) {
  const xa = Math.max(0, Math.round(x0));
  const ya = Math.max(0, Math.round(y0));
  const xb = Math.min(c.w, Math.round(x1));
  const yb = Math.min(c.h, Math.round(y1));
  for (let y = ya; y < yb; y += 1) {
    for (let x = xa; x < xb; x += 1) set(c, x, y, color[0], color[1], color[2]);
  }
}

function roundRect(c, x0, y0, x1, y1, rad, color) {
  const xa = Math.round(x0), ya = Math.round(y0), xb = Math.round(x1), yb = Math.round(y1);
  const r = Math.max(1, Math.round(rad));
  for (let y = ya; y < yb; y += 1) {
    for (let x = xa; x < xb; x += 1) {
      let dx = 0, dy = 0;
      if (x < xa + r) dx = xa + r - x; else if (x > xb - 1 - r) dx = x - (xb - 1 - r);
      if (y < ya + r) dy = ya + r - y; else if (y > yb - 1 - r) dy = y - (yb - 1 - r);
      if (dx * dx + dy * dy <= r * r) set(c, x, y, color[0], color[1], color[2]);
    }
  }
}

function circle(c, cx, cy, r, color) {
  const X = Math.round(cx), Y = Math.round(cy), R = Math.round(r);
  for (let y = -R; y <= R; y += 1) {
    for (let x = -R; x <= R; x += 1) {
      if (x * x + y * y <= R * R) set(c, X + x, Y + y, color[0], color[1], color[2]);
    }
  }
}

function diamond(c, cx, cy, r, color) {
  const X = Math.round(cx), Y = Math.round(cy), R = Math.round(r);
  for (let y = -R; y <= R; y += 1) {
    for (let x = -R; x <= R; x += 1) {
      if (Math.abs(x) + Math.abs(y) <= R) set(c, X + x, Y + y, color[0], color[1], color[2]);
    }
  }
}

function drawCar(c, board, car, x0, y0, cell) {
  const horizontal = car.dir === 'right' || car.dir === 'left';
  const wpx = horizontal ? cell * car.len : cell;
  const hpx = horizontal ? cell : cell * car.len;
  const px0 = x0 + car.col * cell;
  const py0 = y0 + car.row * cell;
  const gap = Math.max(1, cell * 0.09);
  const color = PALETTE[car.color % PALETTE.length];

  roundRect(c, px0 + gap, py0 + gap, px0 + wpx - gap, py0 + hpx - gap, cell * 0.22, color);

  const glassH = Math.max(2, cell * 0.28);
  if (horizontal) {
    fill(c, px0 + gap + 2, py0 + gap, px0 + wpx - gap - 2, py0 + gap + glassH, [255, 255, 255]);
  } else {
    fill(c, px0 + gap, py0 + gap + 2, px0 + gap + glassH, py0 + hpx - gap - 2, [255, 255, 255]);
  }

  const lx = horizontal ? px0 + wpx - gap - cell * 0.3 : px0 + cell * 0.5;
  const ly = horizontal ? py0 + cell * 0.5 : py0 + hpx - gap - cell * 0.3;
  fill(c, lx - 2, ly - 2, lx + 3, ly + 3, LIGHT);

  // мордочка смотрит в сторону движения (у переднего края)
  const unit = Math.min(wpx, hpx);
  let cx = px0 + wpx / 2;
  let cy = py0 + hpx / 2;
  const inset = unit * 0.44;
  if (car.dir === 'right') cx = px0 + wpx - inset;
  else if (car.dir === 'left') cx = px0 + inset;
  else if (car.dir === 'down') cy = py0 + hpx - inset;
  else cy = py0 + inset;

  const eyeR = unit * 0.085;
  const eyeGap = unit * 0.2;
  const eyeY = cy - unit * 0.04;
  circle(c, cx - eyeGap, eyeY, eyeR, [0x2a, 0x1c, 0x10]);
  circle(c, cx + eyeGap, eyeY, eyeR, [0x2a, 0x1c, 0x10]);
  const glint = Math.max(1, Math.round(eyeR * 0.32));
  circle(c, cx - eyeGap - eyeR * 0.3, eyeY - eyeR * 0.3, glint, [0xff, 0xff, 0xff]);
  circle(c, cx + eyeGap - eyeR * 0.3, eyeY - eyeR * 0.3, glint, [0xff, 0xff, 0xff]);
  const mouthR = unit * 0.16;
  const mouthY = Math.round(cy + unit * 0.16);
  for (let y = 0; y <= mouthR; y += 1) {
    for (let x = -mouthR; x <= mouthR; x += 1) {
      if (x * x + y * y <= mouthR * mouthR) set(c, Math.round(cx + x), mouthY + y, 0x2a, 0x1c, 0x10);
    }
  }
}

function renderBoard(c, board, cx, cy, maxW, maxH, pad) {
  const cell = Math.min((maxW - pad * 2) / board.cols, (maxH - pad * 2) / board.rows);
  const bw = cell * board.cols, bh = cell * board.rows;
  const x0 = Math.round(cx - bw / 2), y0 = Math.round(cy - bh / 2);

  fill(c, x0, y0, x0 + bw, y0 + bh, CELL_BG);
  for (let i = 1; i < board.cols; i += 1) {
    const x = Math.round(x0 + i * cell);
    fill(c, x, y0, x + 1, y0 + bh, CELL_LINE);
  }
  for (let j = 1; j < board.rows; j += 1) {
    const y = Math.round(y0 + j * cell);
    fill(c, x0, y, x0 + bw, y + 1, CELL_LINE);
  }
  for (const star of board.stars ?? []) {
    const sx = x0 + (star.col + 0.5) * cell;
    const sy = y0 + (star.row + 0.5) * cell;
    diamond(c, sx, sy, cell * 0.24, [0xff, 0xd2, 0x3f]);
    diamond(c, sx, sy, cell * 0.11, [0xff, 0xef, 0xa8]);
  }
  for (const car of board.cars) drawCar(c, board, car, x0, y0, cell);
}

function header(c, progressPct) {
  const pad = 20;
  fill(c, 0, 0, c.w, 92, [0x0c, 0x10, 0x16]);
  fill(c, pad, 40, pad + 10, 42, [0x8a, 0x96, 0xa4]);
  fill(c, pad + 10, 32, pad + 12, 50, [0x8a, 0x96, 0xa4]);
  fill(c, pad + 30, 36, c.w - pad - 90, 48, [0x26, 0x2f, 0x3c]);
  const trackW = (c.w - pad - 90) - (pad + 30);
  fill(c, pad + 30, 36, pad + 30 + trackW * progressPct, 48, [0x4f, 0x8c, 0xe8]);
  const cx0 = c.w - pad - 60;
  for (let k = 0; k < 3; k += 1) {
    const x = cx0 + k * 26;
    fill(c, x - 8, 32, x + 8, 52, [0x26, 0x2f, 0x3c]);
  }
}

function writePng(path, c) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(c.w, 0);
  ihdr.writeUInt32BE(c.h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  const raw = Buffer.alloc((c.w * 4 + 1) * c.h);
  let off = 0;
  for (let y = 0; y < c.h; y += 1) {
    raw[off++] = 0;
    for (let x = 0; x < c.w; x += 1) {
      const i = (y * c.w + x) * 4;
      raw[off++] = c.px[i];
      raw[off++] = c.px[i + 1];
      raw[off++] = c.px[i + 2];
      raw[off++] = c.px[i + 3];
    }
  }
  const idat = deflateSync(raw, { level: 9 });

  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])) >>> 0, 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  };

  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  writeFileSync(path, Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]));
}

mkdirSync(OUT_DIR, { recursive: true });

const icon = makeCanvas(512, 512);
fill(icon, 0, 0, 512, 512, BG);
renderBoard(icon, generateLevel(7), 256, 262, 512, 512, 36);
writePng(join(OUT_DIR, 'icon.png'), icon);

const cover = makeCanvas(800, 470);
fill(cover, 0, 0, 800, 470, BG);
renderBoard(cover, generateLevel(8), 400, 240, 800, 470, 28);
writePng(join(OUT_DIR, 'cover.png'), cover);

const shots = [1, 5, 10];
shots.forEach((level, idx) => {
  const s = makeCanvas(390, 844);
  fill(s, 0, 0, 390, 844, BG);
  header(s, 0.15 + idx * 0.25);
  renderBoard(s, generateLevel(level), 195, 480, 390, 640, 16);
  writePng(join(OUT_DIR, `screenshot-${idx + 1}.png`), s);
});

console.log('assets done');
