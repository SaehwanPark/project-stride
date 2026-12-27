import * as THREE from 'three';
import type { Paint } from './painted-faces';

// The island group is built in course coordinates. A shared map lets a
// shadow cross terrace triangles without touching houses or the horizon.
const span = 1280;
const x0 = -480;
const z0 = -728;
export const islandShade = () => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2560;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(canvas.width / span, canvas.height / span);
    ctx.translate(-x0, -z0);
  }
  const under = (x: number, z: number, height: number, width: number) => {
    if (!ctx) return;
    const radius = width * 0.417;
    const cast = height * 0.672;
    ctx.save();
    ctx.translate(x, z);
    ctx.rotate(Math.atan2(0.55, -0.48));
    ctx.fillStyle = 'rgba(50,78,109,.34)';
    const daub = (d: number, w: number, r: number) => {
      ctx.beginPath();
      ctx.ellipse(d, 0, w, r, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    daub(0.18 * cast, 0.323 * cast, 0.435 * radius);
    daub(0.706 * cast, 0.74 * radius + 0.277 * cast, radius);
    ctx.fillStyle = 'rgba(39,75,111,.562)';
    daub(0, radius * 0.506, radius * 0.486);
    ctx.restore();
  };
  const install = (group: THREE.Group, ground: Paint) => {
    if (!ctx) {
      ground.install(group);
      return;
    }
    const map = new THREE.CanvasTexture(canvas);
    map.flipY = false;
    const material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      map,
    });
    const { geometry } = ground.install(group, material);
    const position = geometry.getAttribute('position');
    const uv = new THREE.BufferAttribute(new Float32Array(position.count * 2), 2);
    for (let i = 0; i < position.count; i++)
      uv.setXY(i, (position.getX(i) - x0) / span, (position.getZ(i) - z0) / span);
    geometry.setAttribute('uv', uv);
  };
  return { under, install };
};
