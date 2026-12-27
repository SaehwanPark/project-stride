import { writeRGB, sequence, clamp, smooth, mix } from './linear-map.mjs';

// Longitude and the tangent of elevation have the same texel pitch at the horizon.
const W = 6144,
  H = W >> 3,
  tau = 2 * Math.PI,
  scale = W / tau;
const rng = sequence(775144);
const noise = Float32Array.from({ length: 512 * 512 }, () => rng() * 2 - 1);
function value(x, y) {
  const a = Math.floor(x),
    b = Math.floor(y);
  const i = a & 511,
    j = (a + 1) & 511,
    u = (b & 511) * 512,
    v = ((b + 1) & 511) * 512;
  const s = smooth(0, 1, x - a),
    t = smooth(0, 1, y - b);
  return mix(mix(noise[u + i], noise[u + j], s), mix(noise[v + i], noise[v + j], s), t);
}
const height = new Float32Array(W * H);
const index = (x, y) => ((x + W) % W) + y * W;
// Overlapping lobes share depth. The sunward side of the nearest lobe hides lower layers.
function shell(x, y, z, w, h, d) {
  for (let j = Math.max(0, Math.floor(y - h)); j <= Math.min(H - 1, y + h); j++) {
    const r = (j - y) / h;
    const lx = Math.sqrt(1 - r * r);
    for (let i = Math.floor(x - lx * w); i < x + lx * w; i++) {
      const k = index(i, j);
      const span = (i - x) / w;
      const dist = 1 - span * span - r * r;
      if (dist > 0) height[k] = Math.max(height[k], z + d * Math.sqrt(dist));
    }
  }
}
function rise(x, y, z, r, ratio, order) {
  shell(x, y, z, r, r * ratio, r);
  if (!order) return;
  const count = 3 + Math.floor(rng() * 5);
  for (let i = 0; i < count; i++) {
    const phi = (0.062 + (0.86 * (i + rng() * 0.85)) / count) * Math.PI;
    const size = 0.135 + rng() * 0.42;
    const b = 1.047 - size * 0.67;
    rise(
      x + Math.cos(phi) * r * b,
      y + r * ratio * Math.sin(phi) * b,
      z + r * (rng() - 0.35) * 0.93,
      r * size,
      ratio * (0.8 + 0.32 * rng()),
      order - 1,
    );
  }
}
function island(u, e, span, crest, knee) {
  const x = u * W,
    bottom = e * scale,
    wide = span * scale,
    h = crest * scale;
  const steps = Math.round(5 + wide * 0.016);
  for (let a = 0; a < steps; a++) {
    const k = (a + rng() * 0.7) / steps;
    const t = k - knee;
    const mound = (0.09 + 0.81 * Math.exp(-15 * t * t) + 0.19 * rng()) * (0.58 + 0.47 * rng());
    const top = h * mound;
    const at = x + (k - 0.5) * wide;
    const thick = (wide / steps) * (1.1 + rng()) + 0.177 * top;
    shell(at, bottom, 4, thick * 1.271, thick * 0.186, thick * 0.76);
    rise(at, bottom + 0.41 * top, 5, thick * 0.74, (top * 0.659) / thick, 3);
    rise(
      at - 0.148 * thick,
      bottom + 0.186 * top,
      thick * 0.65,
      thick * 0.78,
      0.337 + rng() * 0.23,
      2,
    );
  }
}
// Azimuth in turns, base, span, height, location of the tallest peak.
const groups = [
  [0.028, 0.094, 0.52, 0.19, 0.63],
  [0.131, 0.087, 0.35, 0.079, 0.34],
  [0.186, 0.053, 0.37, 0.123, 0.601],
  [0.268, 0.089, 0.69, 0.278, 0.43],
  [0.347, 0.087, 0.277, 0.107, 0.23],
  [0.425, 0.047, 0.408, 0.065, 0.47],
  [0.523, 0.091, 0.544, 0.268, 0.64],
  [0.609, 0.072, 0.396, 0.112, 0.54],
  [0.66, 0.077, 0.34, 0.152, 0.49],
  [0.761, 0.063, 0.547, 0.194, 0.4],
  [0.897, 0.081, 0.738, 0.273, 0.61],
];
groups.forEach((group) => island(...group));
for (let k = 0; k < 38; k++)
  island(
    rng(),
    0.018 + rng() * 0.019,
    0.049 + rng() * 0.251,
    0.012 + rng() * 0.036,
    0.32 + rng() * 0.49,
  );
const field = new Float32Array(W * H);
function turbulence(x, y) {
  return (
    value(x / 48, y / 48) * 8.6 +
    value(x / 24, y / 24) * 5.3 +
    value(x / 12, y / 12) * 3.1 +
    value(x / 6, y / 6) * 1.8 +
    value(x / 3, y / 3) * 0.96 +
    value(x / 1.5, y / 1.5) * 0.68
  );
}
// Only the last strip needs a blend to the corresponding noise on the next turn.
function fb(x, y, offset = 0) {
  const z = turbulence(x + offset, y);
  return x < W - 192 ? z : mix(z, turbulence(x - W + offset, y), smooth(W - 192, W, x));
}
for (let j = 0; j < H; j++)
  for (let i = 0; i < W; i++) {
    const x = i + Math.round(fb(i, j)),
      y = j + Math.round(fb(i, j + 466, 934) * 0.716);
    const h = height[index(x, y)];
    if (h > 0) field[index(i, j)] = Math.max(0, h + fb(i, j, 267) * 0.719);
  }
// R covers the low banks. G stores their lighting. The cirrus in B drift separately.
const data = new Uint8ClampedArray(3 * W * H);
for (let i = 0; i < W; i++) {
  const angle = (i / W - 0.5) * tau;
  const side = Math.cos(angle) * -0.611 + Math.sin(angle) * -0.534;
  for (let j = 0; j < H; j++) {
    const k = index(i, j);
    const p = field[k];
    const x = (scale * Math.cos(angle)) / (0.23 + j / scale),
      y = (scale * Math.sin(angle)) / (0.23 + j / scale);
    const local = x + 0.48 * y;
    const z = y - x * 0.35;
    const edge = 0.061 * local + fb(i, j * 0.131) * 0.69;
    const soft = value(local / 1160, z / 162);
    const fine = value(local / 437, (z + edge) / 42);
    const flow = value(local / 133, (z + edge) / 18);
    const furl = value(local / 78, (z + edge) / 8);
    const lace = smooth(0.133, 0.827, soft * 0.61 + fine * 0.28 + flow * 0.115 + furl * 0.071);
    data[k * 3 + 2] = Math.round(lace * 245 * smooth(0.03, 0.21, j / scale));
    if (p <= 0) continue;
    let obstruction = 0;
    for (let t = 0; t < 6; t++) {
      const d = 3.1 * 2 ** t;
      const h = field[index(i + Math.round(side * d), j + Math.round(0.78 * d))] || 0;
      obstruction += smooth(-0.44, 0.315, (h - p) / d) * Math.exp(-d / 95);
    }
    function at(rx, ry) {
      return field[index(i + rx, j + ry)] || 0;
    }
    const dx = (at(-4, 0) + at(-9, 0) - at(4, 0) - at(9, 0)) * 0.044;
    const dy = (at(0, -4) + at(0, -9) - at(0, 4) - at(0, 9)) * 0.044;
    const dot = (dx * side + dy * 0.849 + 0.23) / Math.sqrt(dx * dx + dy * dy + 1);
    const fill = 0.683 * clamp(1 - 0.223 * obstruction) + 0.274 * clamp(0.41 + 0.56 * dot);
    data[k * 3] = 255 * smooth(0, 3.5, p);
    data[k * 3 + 1] = 255 * fill;
  }
}
writeRGB(
  process.argv[2] ?? new URL('../../public/assets/scenery/sky.png', import.meta.url),
  W,
  H,
  data,
);
