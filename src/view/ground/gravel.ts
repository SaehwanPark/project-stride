import * as THREE from 'three';
import { createViewRng } from '../toon-utils';

const drawCurbsAndLines = (
  ctx: CanvasRenderingContext2D,
  size: number,
  curbA: string,
  curbB: string,
): void => {
  const curbW = Math.round(size * 0.056);
  const segH = Math.round(size * 0.125);
  for (let y = 0; y < size; y += segH) {
    ctx.fillStyle = (y / segH) % 2 === 0 ? curbA : curbB;
    ctx.fillRect(0, y, curbW, segH);
    ctx.fillRect(size - curbW, y, curbW, segH);
  }
  // Subtle AO groove between curb and running lane
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fillRect(curbW, 0, 5, size);
  ctx.fillRect(size - curbW - 5, 0, 5, size);

  // Crisp inner white border line separating curb from running lane
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(curbW + 5, 0, Math.round(size * 0.015), size);
  ctx.fillRect(size - curbW - 5 - Math.round(size * 0.015), 0, Math.round(size * 0.015), size);
};

export function gravel() {
  const size = 1024;
  const rng = createViewRng(1337);

  // Underwater gravel. The moving reflection belongs to the film above it.
  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = size;
  waterCanvas.height = size;
  const wCtx = waterCanvas.getContext('2d')!;
  const gradient = wCtx.createLinearGradient(0, 0, 1024, 0);
  gradient.addColorStop(0, '#35696e');
  gradient.addColorStop(0.31, '#49777d');
  gradient.addColorStop(0.72, '#55878a');
  gradient.addColorStop(1, '#295863');
  wCtx.fillStyle = gradient;
  wCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 7400; i++) {
    const x = rng() * size,
      y = rng() * size;
    const length = 2 + Math.pow(rng(), 2) * (Math.abs(x - 512) > 0.32 * size ? 14 : 7);
    const angle = (rng() - 0.48) * 2;
    wCtx.fillStyle = '#16344969';
    wCtx.beginPath();
    wCtx.ellipse(x - 2, y + 1, length, length * 0.62, angle, 0, 2 * Math.PI);
    wCtx.fill();
    wCtx.fillStyle = rng() < 0.65 ? '#76a09fba' : '#9bb0a8bf';
    wCtx.beginPath();
    wCtx.ellipse(x, y, length * 0.93, length * 0.55, angle, 0, 2 * Math.PI);
    wCtx.fill();
  }
  drawCurbsAndLines(wCtx, size, '#bcdcd7', '#344f5b');

  const map = new THREE.CanvasTexture(waterCanvas);
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
