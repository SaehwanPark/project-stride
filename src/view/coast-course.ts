import * as THREE from 'three';
import type { CompiledTrack, SplineSample } from '@sim/track-math';
import { createViewRng } from './toon-utils';

// Clumps of sunlight break through a cool canopy. One texture spans 48 metres of track.
export const canopy = () => {
  const random = createViewRng(418);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1536;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0a2445';
  ctx.fillRect(0, 0, 512, 1536);
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 43; i++) {
    const x = 50 + random() * 412;
    const y = random() * 1536;
    for (let j = 0; j < 40; j++) {
      const dx = (random() + random() - 1) * 136;
      const dy = (random() + random() - 1) * 73 - dx * 0.43;
      const size = 4 + random() * 22;
      ctx.globalAlpha = 0.28 + random() * 0.57;
      for (const wrap of [-1536, 0, 1536]) {
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy + wrap, size, size * 0.48, random() * 1.5 - 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0.53,
    depthWrite: false,
    vertexColors: true,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  return material;
};

export const coastalMarkers = (group: THREE.Group, track: CompiledTrack) => {
  const parts: { matrix: THREE.Matrix4; color: number }[] = [];
  const dummy = new THREE.Object3D();
  const place = (
    s: SplineSample,
    side: number,
    h: number,
    height: number,
    color: number,
    width: number,
  ) => {
    dummy.position
      .copy(s.position)
      .addScaledVector(new THREE.Vector3().copy(s.right), side * (s.width * 0.5 + 0.12));
    dummy.position.y += h;
    dummy.rotation.y = Math.atan2(s.forward.x, s.forward.z);
    dummy.scale.set(width, height, 0.21);
    dummy.updateMatrix();
    parts.push({ matrix: dummy.matrix.clone(), color });
  };
  const paint = (samples: readonly SplineSample[], branch: boolean) => {
    let cursor = 0;
    for (const s of samples) {
      if (s.s < cursor) continue;
      if (branch ? s.s < 32 || s.s > samples.at(-1)!.s - 32 : s.t < 0.15 || s.t > 0.55) continue;
      cursor = s.s + (s.t < 0.31 && !branch ? 9 : 13);
      for (const side of [-1, 1]) {
        if (
          !branch &&
          track.branchList.some(
            (b) =>
              side === b.side && (Math.abs(s.s - b.forkS) < 36 || Math.abs(s.s - b.mergeS) < 36),
          )
        )
          continue;
        place(s, side, 0.71, 1.54, 0x163a59, 0.18);
        place(s, side, 1.54, 0.34, branch ? 0xf19539 : 0x17c4df, 0.23);
        place(s, side, 1.78, 0.14, 0xfff5ab, 0.24);
      }
    }
  };
  paint(track.samples, false);
  for (const b of track.branchList) if (b.forkT < 0.55) paint(b.samples, true);
  const poles = new THREE.InstancedMesh(
    new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial(),
    parts.length,
  );
  parts.forEach(({ matrix, color }, i) => {
    poles.setMatrixAt(i, matrix);
    poles.setColorAt(i, new THREE.Color(color));
  });
  group.add(poles);
  return poles;
};
