import * as THREE from 'three';

export const createGhostLabel = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 80;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#072539';
  ctx.strokeStyle = '#80efff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(4, 4, 184, 72, 32);
  ctx.fill();
  ctx.stroke();
  ctx.font = 'bold italic 50px Arial';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bafaff';
  ctx.fillText('PB', 96, 58);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false }));
  label.position.y = 2.04;
  label.scale.set(0.67, 0.28, 1);
  return label;
};
