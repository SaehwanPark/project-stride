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
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  return {
    material,
    dispose() {
      map.dispose();
      material.dispose();
    },
  };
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

// Stepped volcanic shelves below the cape, with a wind-swept green cap.
export const seaStacks = (group: THREE.Group) => {
  const rng = createViewRng(612);
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 1,
  });
  const vertices: number[] = [];
  const colors: number[] = [];
  const triangle = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, hex: number) => {
    const color = new THREE.Color(hex).multiplyScalar(0.88 + rng() * 0.19);
    for (const v of [a, b, c]) {
      vertices.push(v.x, v.y, v.z);
      colors.push(color.r, color.g, color.b);
    }
  };
  const cliff = (x: number, z: number, radius: number, top: number, far: boolean) => {
    const sides = 13;
    const shape = Array.from({ length: sides }, (_, i) => {
      const a = (i * Math.PI * 2) / sides;
      const r = radius * (0.76 + rng() * 0.32);
      return { x: Math.cos(a) * r, z: Math.sin(a) * r * 0.79, y: rng() * 0.30 };
    });
    let last: THREE.Vector3[] = [];
    for (const [level, scale, tint] of [
      [-0.5, 1.24, 0x4b687b],
      [0.27, 1.1, 0x8193a0],
      [0.35, 1.05, 0x465975],
      [0.68, 0.79, 0x566d7a],
      [0.82, 0.67, 0x8d968c],
      [0.87, 0.53, 0x27785b],
      [1.03, 0, 0x4a964c],
    ] as const) {
      const ring = shape.map(
        (p) =>
          new THREE.Vector3(x + p.x * scale + radius * (1-scale) * 0.38, -4 + top * (level + p.y * scale), z + p.z * scale),
      );
      if (last.length)
        for (let i = 0; i < sides; i++) {
          const j = (i + 1) % sides;
          const hue = far ? (level > 0.9 ? 0x89acb4 : 0x7894a8) : tint;
          triangle(last[i]!, ring[i]!, last[j]!, hue);
          triangle(ring[i]!, ring[j]!, last[j]!, hue);
        }
      last = ring;
    }
  };
  for (const [x, z, r, h] of [
    [37, -573, 33, 40],
    [105, -552, 20, 28],
    [228, -544, 52, 47],
    [259, -548, 35, 61],
    [450, -424, 53, 37],
    [444, -249, 49, 43],
  ] as const) {
    cliff(x, z, r, h, false);
    cliff(x - r * 0.97, z + r * 0.31, r * 0.51, h * 0.59, false);
  }
  for (let i = 0; i < 9; i++) {
    const a = -1.97 + i * 0.335;
    cliff(118 + Math.cos(a) * 610, -310 + Math.sin(a) * 590, 95, 18 + rng() * 40, true);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const rocks = new THREE.Mesh(geometry, mat);
  group.add(rocks);
  return rocks;
};
