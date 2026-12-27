import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
const u32 = (value) => {
  const buf = Buffer.alloc(4);
  buf.writeUInt32BE(value);
  return buf;
};
const section = (tag, data) => {
  const contents = Buffer.concat([Buffer.from(tag), data]);
  return Buffer.concat([u32(data.length), contents, u32(crc32(contents))]);
};
// Linear three-channel data. Sample zero is the southern edge of the map.
export function writeRGB(path, width, height, pixels) {
  const step = 3 * width;
  const bytes = Buffer.alloc((step + 1) * height);
  for (let j = 0; j < height; j++) {
    const out = (height - 1 - j) * (step + 1);
    const src = j * step;
    bytes[out] = 1;
    for (let i = 0; i < step; i++)
      bytes[out + 1 + i] = pixels[src + i] - (i < 3 ? 0 : pixels[src + i - 3]);
  }
  const header = Buffer.concat([u32(width), u32(height), Buffer.from([8, 2, 0, 0, 0])]);
  const image = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    section('IHDR', header),
    section('IDAT', deflateSync(bytes, { level: 9 })),
    section('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(path, image);
}
export function sequence(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export const clamp = (x) => Math.max(0, Math.min(1, x));
export function smooth(a, b, t) {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
}
export const mix = (a, b, t) => a + (b - a) * t;
