import * as THREE from 'three';
import { createViewRng } from '../toon-utils';

type Brush = CanvasRenderingContext2D;
type Dice = () => number;

function roll(seed: number, colors: string[], paint: (ctx: Brush, pick: Dice) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1536;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(1.5, 1.5);
  const wash = ctx.createLinearGradient(0, 0, 1024, 0);
  colors.forEach((c, i) => wash.addColorStop(i / (colors.length - 1), c));
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 1024, 1024);
  paint(ctx, createViewRng(seed));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

// Draw in track coordinates. Repeat strokes straddling the join at the opposite end.
function scatter(
  n: number,
  reach: number,
  r: Dice,
  draw: (x: number, y: number, k: number) => void,
) {
  for (let i = 0; i < n; i++) {
    const x = r() * 1024,
      y = r() * 1024,
      k = r();
    draw(x, y, k);
    if (y < reach) draw(x, 1024 + y, k);
    else if (y > 1024 - reach) draw(x, y - 1024, k);
  }
}

function margin(ctx: Brush, color: string, shade: string, stone: boolean) {
  for (let side = 0; side < 2; side++) {
    ctx.save();
    if (side) {
      ctx.translate(1024, 0);
      ctx.scale(-1, 1);
    }
    const grad = ctx.createLinearGradient(0, 0, 91, 0);
    grad.addColorStop(0, '#141b3c9e');
    grad.addColorStop(0.58, '#20163144');
    grad.addColorStop(1, '#11183000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 91, 1024);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 40, 1024);
    for (let y = 0; y < 1024; y += 256) {
      ctx.fillStyle = color;
      ctx.fillRect(0, y, 40, 128);
    }
    ctx.fillStyle = '#131b36a3';
    ctx.fillRect(38, 0, 4, 1024);
    ctx.fillStyle = '#fffacd6a';
    ctx.fillRect(28, 0, 6, 1024);
    if (stone) {
      for (let y = 0; y < 1024; y += 128) {
        ctx.fillStyle = '#10284444';
        ctx.fillRect(0, y, 37, 2);
        ctx.fillStyle = '#23283ecc';
        ctx.fillRect(44, y, 11, 34);
        ctx.fillStyle = '#62687e';
        for (let n = 0; n < 4; n++) ctx.fillRect(44, y + 7 + n * 8, 11, 2);
      }
    }
    ctx.fillStyle = '#fffae8e6';
    ctx.fillRect(62, 0, 9, 1024);
    ctx.restore();
  }
}

function tarmac(ctx: Brush, r: Dice) {
  scatter(715, 45, r, (x, y, k) => {
    ctx.fillStyle = k < 0.5 ? '#2a324909' : '#9cabc608';
    ctx.beginPath();
    ctx.ellipse(x, y, 6 + 21 * k, 8 + 35 * k, -0.21 + 0.37 * k, 0, Math.PI * 2);
    ctx.fill();
  });
  for (const x of [132, 892]) {
    ctx.fillStyle = '#2934477a';
    ctx.fillRect(x, 0, 1.1, 1024);
    ctx.fillStyle = '#c1c5ce40';
    ctx.fillRect(x + 1.1, 0, 2, 1024);
  }
  margin(ctx, '#e33948', '#fff1d8', true);
  ctx.fillStyle = '#e2edf6ae';
  for (let y = 60; y < 1024; y += 256) ctx.fillRect(507, y, 10, 110);
  scatter(51360, 3, r, (x, y, k) => {
    ctx.fillStyle = k < 0.32 ? '#23213620' : k < 0.61 ? '#f2ecf017' : '#30386a1a';
    ctx.fillRect(x, y, 0.78 + 1.95 * k, 1.4 + k * 1.56);
  });
}

function lawn(ctx: Brush, r: Dice) {
  for (let y = 0; y < 1024; y += 512) {
    ctx.fillStyle = '#e6f6780f';
    ctx.fillRect(0, y, 1024, 256);
  }
  scatter(2570, 26, r, (x, y, k) => {
    const w = 7 + 28 * (1 - k);
    ctx.fillStyle = k < 0.54 ? '#366c490f' : '#e0ec660f';
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.lineTo(x + 2, y - 5 - 15 * k);
    ctx.lineTo(x + w, y - 6 * k);
    ctx.lineTo(x, y + 7 + 8 * k);
    ctx.fill();
  });
  margin(ctx, '#f8f4cb', '#2d9660', false);
  // The central lane is worn smooth. Keep the taller, broken blades
  // next to the rail as a speed cue, away from the planted foot.
  ctx.save();
  scatter(8240, 25, r, (x, y, k) => {
    if (x < 41 || (x < 74 && k < 0.78) || x > 983 || (x > 950 && k < 0.78)) return;
    ctx.globalAlpha = 0.31 + 0.69 * THREE.MathUtils.smoothstep(Math.abs(x - 512), 233, 465);
    const h = 3.3 + 9 * k;
    const d = 5 * Math.sin(x * 0.052 + Math.cos((y * Math.PI) / 32) * 0.9) + 2;
    ctx.fillStyle = k < 0.49 ? '#0b562844' : '#e4f78663';
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x - 9 + d * 0.5, y - h * 0.51);
    ctx.lineTo(x - 2, y - 2);
    ctx.lineTo(x + d - 3, y - h * 1.25);
    ctx.lineTo(x + 1, y - 1);
    ctx.lineTo(x + d + 6, y - h * 0.82);
    ctx.lineTo(x + 4, y);
    ctx.fill();
  });
  ctx.restore();
  scatter(27000, 7, r, (x, y, k) => {
    ctx.fillStyle = k > 0.64 ? '#faffaa1a' : '#164c3518';
    ctx.fillRect(x, y, 1.8 + 1.2 * k, 1 + 5 * k);
  });
}

function clay(ctx: Brush, r: Dice) {
  // The track is pressed flat in the middle. Loose clay collects by the edges.
  scatter(2100, 33, r, (x, y, k) => {
    ctx.fillStyle = k > 0.39 ? '#f9d1800f' : '#ac544110';
    ctx.beginPath();
    ctx.ellipse(x, y, 6 + 14 * k, 6 + 26 * k, k - 0.52, 0, Math.PI * 2);
    ctx.fill();
  });
  scatter(1970, 18, r, (x, y, k) => {
    const sign = k < 0.5 ? -1 : 1;
    ctx.fillStyle = '#8d46201b';
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + 2 * k, 4 + 10 * k, 0.55 * sign, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffda972b';
    ctx.fillRect(x - 3, y - 5, 2, 8);
  });
  scatter(28700, 4, r, (x, y, k) => {
    ctx.fillStyle = k < 0.5 ? '#6a31251b' : '#fff3bb23';
    ctx.fillRect(x, y, k * 2 + 0.95, k * 2.5 + 1);
  });
  scatter(4300, 8, r, (x, y, k) => {
    if (Math.abs(x - 512) < 240 + 156 * k) return;
    ctx.fillStyle = '#81402c40';
    ctx.fillRect(x - 2, y, 5, 2.6);
    ctx.fillStyle = '#ffd08983';
    ctx.beginPath();
    ctx.ellipse(x + 1, y, 2.2 + 3 * k, 2.8, k, 0, Math.PI * 2);
    ctx.fill();
  });
  margin(ctx, '#cc6138', '#fee4b3', false);
}

export const dryCourse = () => ({
  asphalt: roll(1702, ['#454e65', '#626c81', '#505e77', '#626c81', '#454e65'], tarmac),
  turf: roll(1948, ['#397c58', '#7cb561', '#95c269', '#80b663', '#397c58'], lawn),
  dirt: roll(2923, ['#a5694d', '#cd975e', '#d4a46e', '#cd975e', '#a5694d'], clay),
});
