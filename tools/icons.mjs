// Custom geometric house + parcel grid emblem for BE Onroerende Voorheffing.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function isRoofOrHouse(nx, ny) {
  // Normalized coordinates [-0.5, 0.5]
  const ax = Math.abs(nx);
  // Roof outline
  const roofTop = -0.28;
  const roofEdgeY = roofTop + ax * 0.72;
  if (ny >= roofEdgeY - 0.055 && ny <= roofEdgeY + 0.025 && ax <= 0.34) return true;
  // Left/right walls & floor
  if (ny > -0.08 && ny <= 0.27 && ax >= 0.205 && ax <= 0.275) return true;
  if (ny >= 0.21 && ny <= 0.275 && ax <= 0.275) return true;
  // Inner cadastral % / parcel line motif
  if (ny >= -0.01 && ny <= 0.14 && ax <= 0.095) {
    if (Math.abs(nx + 0.04) < 0.025 && Math.abs(ny - 0.02) < 0.025) return true;
    if (Math.abs(nx - 0.04) < 0.025 && Math.abs(ny - 0.10) < 0.025) return true;
    if (Math.abs((ny - 0.06) + nx * 1.15) < 0.022) return true;
  }
  return false;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n - 0.5;
      const ny = (y + 0.5) / n - 0.5;
      const ink = isRoofOrHouse(nx, ny);
      data.writeUIntBE(ink ? 0xf5f3ec : 0x345747, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
