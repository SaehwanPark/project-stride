import * as THREE from 'three';
import { createViewRng } from '../toon-utils';

// deckStrip and fanSteps pack sixteen steps in one turn of the texture.
// Along +s each tread runs from .02 to .93. Canvas y increases the other way.
export function steps() {
  const r = createViewRng(11112);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  ctx.fillStyle = '#776e63';
  ctx.fillRect(0, 0, 1024, 1024);
  const tones = ['#baa995', '#bdb19f', '#b5a899', '#bab0a1', '#bfb3a2', '#b1a499'];
  const edge = 0.07 * 64;
  const length = 0.91 * 64;
  for (let row = 0; row < 16; row++) {
    const y = row * 64 + edge;
    let x = row % 2 ? -78 : -25;
    while (x < 1024) {
      const w = 114 + Math.round(r() * 40);
      const d = r() * 2.5;
      ctx.fillStyle = tones[Math.floor(r() * tones.length)]!;
      ctx.beginPath();
      ctx.moveTo(x, y + d);
      ctx.lineTo(x + 4, y);
      ctx.lineTo(x + w - 6, y);
      ctx.lineTo(x + w - 1.4, y + 0.9);
      ctx.lineTo(x + w - 1.4, y + length - 1);
      ctx.lineTo(x + w - 4, y + length);
      ctx.lineTo(x, y + length);
      ctx.fill();
      ctx.fillStyle = '#f4edda75';
      ctx.fillRect(x + 1, y + 1.2, 1.4, length - 2.3);
      const ramp = ctx.createLinearGradient(0, y, 0, y + length);
      ramp.addColorStop(0, '#ffffe0b3');
      ramp.addColorStop(0.029, '#ffe1bb6e');
      ramp.addColorStop(0.061, '#f8e9d400');
      ramp.addColorStop(0.8, '#44343d00');
      ramp.addColorStop(1, '#3d334330');
      ctx.fillStyle = ramp;
      ctx.fillRect(x + 0.8, y, w - 2.4, length);
      if (x < 218 || x > 750) {
        for (let i = 0; i < 17; i++) {
          const u = x + r() * 14 - 7,
            v = y + length - 2 - r() * 7;
          ctx.fillStyle = r() < 0.55 ? '#42583158' : '#8c9a4864';
          ctx.beginPath();
          ctx.ellipse(u, v, 1 + r() * 7, 0.62 + r() * 2, 0.17, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (let i = 0; i < 24; i++) {
        const lengthwise = r() * 15 + 4;
        const u = x + 4 + r() * (w - lengthwise - 8),
          v = y + length * (0.06 + r() * 0.86);
        ctx.fillStyle = r() > 0.53 ? '#4039570c' : '#fffce61a';
        ctx.beginPath();
        ctx.moveTo(u, v);
        ctx.lineTo(u + lengthwise, v - 2);
        ctx.lineTo(u + lengthwise * 0.7, v + 1 + r() * 2);
        ctx.lineTo(u - 1, v + 1);
        ctx.fill();
      }
      x += w;
    }
    for (const left of [0, 969]) {
      ctx.fillStyle = '#8f4232';
      ctx.fillRect(left, y, 55, length);
      ctx.fillStyle = '#cd6448';
      ctx.fillRect(left + 3, y + 1.3, 49, length - 2.6);
      ctx.fillStyle = '#ffe8bb';
      ctx.fillRect(left === 0 ? 55 : 960, y, 9, length);
      ctx.fillStyle = '#ffba82';
      ctx.fillRect(left + 3, y, 49, 1.3);
    }
  }
  for (let k = 0; k < 54400; k++) {
    ctx.fillStyle = r() > 0.42 ? '#41334b24' : '#fffbdd40';
    ctx.fillRect(r() * 1024, r() * 1024, 0.82 + 2.24 * r(), 0.6 + 1.03 * r());
  }
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}
