import * as THREE from 'three';
import { MAIN_BRANCH_ID } from '@shared/branded';
import { sampleTrackAtNormalizedT, type CompiledTrack } from '@sim/track-math';
import { createViewRng } from './toon-utils';

type Point = [number, number, number];
type Part = { matrix: THREE.Matrix4; tint: number };
type Batch = Part[];

const up = new THREE.Vector3(0, 1, 0);
const box = (batch: Batch, tint: number, center: Point, size: Point) => {
  batch.push({ tint, matrix: new THREE.Matrix4().makeScale(...size).setPosition(...center) });
};
const span = (batch: Batch, tint: number, a: Point, b: Point, width: number) => {
  const center = new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), 0.5);
  const axis = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const scale = new THREE.Vector3(width, axis.length() + width * 0.3, width);
  const turn = new THREE.Quaternion().setFromUnitVectors(up, axis.normalize());
  batch.push({ tint, matrix: new THREE.Matrix4().compose(center, turn, scale) });
};
const install = (group: THREE.Group, batch: Batch, material: THREE.Material) => {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, batch.length);
  const color = new THREE.Color();
  batch.forEach(({ matrix, tint }, i) => {
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.setHex(tint));
  });
  group.add(mesh);
};

const steel = 0x3a4466;
const red = 0xf9442d;
const gold = 0xffca51;
const white = 0xffefe3;

const suspensionBridge = (track: CompiledTrack, structure: Batch, lights: Batch) => {
  const at = (t: number, offset: number, lift: number): Point => {
    const { position: p, right } = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, t);
    return [p.x + offset * right.x, p.y + lift, p.z + offset * right.z];
  };
  // Leave space for the 1000 m marker just before the first tower.
  const a = 0.3045;
  const b = 0.384;
  for (const t of [a, b]) {
    for (const side of [-1, 1]) {
      const base = at(t, 10 * side, 0);
      box(structure, steel, [base[0], 11, base[2]], [6.2, 30, 6.2]);
      box(structure, 0xc8b9ae, [base[0], 26, base[2]], [6.7, 3.2, 6.7]);
      span(structure, red, at(t, 10 * side, -5), at(t, 9 * side, 34), 2.25);
      span(structure, 0xff6540, at(t, 9.1 * side, 8), at(t, 4 * side, 15), 1.45);
      span(structure, red, at(t, 9 * side, 27), at(t, -9 * side, 16), 0.78);
      box(lights, gold, at(t, 9 * side, 35), [1.65, 0.72, 1.65]);
      span(lights, white, at(t, 8.9 * side, 0), at(t, 8.65 * side, 9.5), 0.14);
    }
    for (const h of [-2, 15, 27, 31]) {
      span(structure, red, at(t, -10, h), at(t, 10, h), 1.68);
      span(lights, gold, at(t + 0.00067, -9, h), at(t + 0.00067, 9, h), 0.19);
    }
  }
  // The two ends are anchored outside the running line, before the port fork.
  for (const side of [-1, 1]) {
    const cable = (t: number) => {
      const arc = ((t - a) / (b - a)) * 2 - 1;
      return at(t, 9 * side, 4.1 + 28 * arc * arc);
    };
    span(structure, red, at(0.265, side * 9, 0), cable(a), 0.56);
    span(structure, red, cable(b), at(0.398, side * 9, 0), 0.56);
    for (let j = 1; j <= 30; j++) {
      const t = a + ((b - a) * j) / 30;
      const prev = t - (b - a) / 30;
      span(structure, red, cable(prev), cable(t), 0.55);
      span(structure, 0xb33736, at(t, side * 9, -1.2), cable(t), 0.18);
      span(structure, red, at(prev, side * 9, -0.55), at(t, side * 9, -0.55), 1.5);
      span(lights, gold, at(prev, side * 8.16, -0.12), at(t, side * 8.16, -0.12), 0.24);
      box(lights, white, cable(t), [0.38, 0.38, 0.38]);
    }
  }
};

const windows = () => {
  const rng = createViewRng(52916);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const glass = ctx.createLinearGradient(0, 0, 0, 384);
  glass.addColorStop(0, '#df8789');
  glass.addColorStop(0.26, '#68558c');
  glass.addColorStop(1, '#1e335e');
  ctx.fillStyle = glass;
  ctx.fillRect(0, 0, 128, 384);
  for (let y = 8; y < 384; y += 12) {
    ctx.fillStyle = '#16233e73';
    ctx.fillRect(0, y, 128, 2);
    for (let x = 2; x < 128; x += 8) {
      ctx.fillStyle = rng() < 0.76 ? '#101c3538' : rng() < 0.82 ? '#ffc879' : '#abe3ff';
      ctx.fillRect(x, y + 3, 6, 5);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
};

const skyline = (buildings: Batch, structure: Batch, lights: Batch) => {
  const rng = createViewRng(8750);
  // Leave a break on the west side so the bridge frames the setting sun.
  for (const [x, z, dx, dz, count] of [
    [178, -552, -1, 0, 20],
    [218, -497, 0, 1, 22],
    [152, 302, -1, 0, 21],
    [-624, 208, 0, -1, 14],
  ] as const) {
    const length = count * 33;
    box(
      structure,
      steel,
      [x + (dx * length) / 2, -2, z + (dz * length) / 2],
      [90 + Math.abs(dx * length), 10, 90 + Math.abs(dz * length)],
    );
    for (let i = 0; i < count; i++) {
      const width = rng() * 13 + 17;
      const h = 18 + Math.pow(rng(), 1.7) * 89;
      const cx = x + dx * 33 * i + dz * (rng() - 0.5) * 48;
      const cz = z + dz * 33 * i + dx * (rng() - 0.5) * 48;
      const tint = [0xffd8cf, 0xbbccff, 0x95b1e2, 0xfff7ff][i % 4]!;
      box(buildings, tint, [cx, 2 + h / 2, cz], [width, h, width]);
      box(structure, steel, [cx, h + 2.4, cz], [width + 0.3, 1, width + 0.3]);
      if (i % 3 === 0) {
        box(buildings, tint, [cx, h + 9, cz], [width * 0.69, 13, width * 0.69]);
        box(structure, steel, [cx, h + 20, cz], [0.72, 13, 0.72]);
        box(lights, 0xff5250, [cx, h + 27, cz], [1, 1, 1]);
      } else if (i % 3 === 1) {
        box(lights, gold, [cx, h + 1, cz], [width + 0.3, 0.68, width + 0.3]);
      }
    }
  }
};

const freightTerminal = (x: number, z: number, direction: number, frame: Batch, light: Batch) => {
  box(frame, 0x56617c, [x, -1, z], [52, 8, 122]);
  box(frame, 0xb7a68e, [x, 3, z], [52, 0.7, 122]);
  const palette = [0xca453b, 0x398f9c, 0xff983d, 0xebebcd, 0x4471ab];
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 3 + (i % 3); j++) {
      box(
        frame,
        palette[(i * 3 + j) % 5]!,
        [x - direction * 10, 5.2 + j * 3.9, z - 49 + i * 12],
        [17.6, 3.74, 10.9],
      );
    }
  }
  for (const offset of [-38, 18]) {
    const cz = z + offset;
    const foot = x + 12 * direction;
    for (const side of [-1, 1]) {
      for (const column of [-1, 1]) {
        span(
          frame,
          red,
          [foot + column * 7, 3, cz + side * 7],
          [foot + column * 4, 33, cz + side * 3],
          1.6,
        );
      }
      span(
        frame,
        steel,
        [foot, 46, cz + side * 3],
        [foot + direction * 28, 31, cz + side * 3],
        0.38,
      );
      span(
        frame,
        steel,
        [foot, 46, cz + side * 3],
        [foot - direction * 27, 31, cz + side * 3],
        0.38,
      );
      box(frame, red, [foot, 36, cz + side * 3], [1.5, 20, 1.5]);
    }
    box(frame, 0xff6b35, [foot + direction * 4, 30, cz], [69, 3, 8]);
    box(light, gold, [foot, 46, cz], [2, 0.65, 8]);
    box(frame, 0xf0d08b, [foot - direction * 19, 34, cz], [10, 6, 9]);
    box(frame, steel, [foot + direction * 10, 24, cz], [0.38, 10, 0.38]);
    box(frame, 0xffb23c, [foot + direction * 10, 18, cz], [11, 3, 6]);
  }
};

const observationWheel = (frame: Batch, lights: Batch) => {
  const at = (angle: number, radius: number, depth: number): Point => [
    -133 + depth,
    38 + Math.cos(angle) * radius,
    -107 + Math.sin(angle) * radius,
  ];
  box(frame, steel, [-133, -1, -107], [38, 9, 82]);
  for (const side of [-1, 1]) {
    for (const foot of [-1, 1]) {
      span(frame, white, at(0, 0, 5 * side), [-133 + side * 9, 3, -107 + foot * 15], 1.32);
    }
    for (let i = 0; i < 48; i++) {
      const angle = (i * Math.PI) / 24;
      for (const radius of [27, 30]) {
        span(
          lights,
          radius === 27 ? 0xffa44d : white,
          at(angle, radius, 2.2 * side),
          at(angle + Math.PI / 24, radius, 2.2 * side),
          0.42,
        );
      }
      if (i % 2 === 0) {
        span(frame, white, at(0, 0, 2.2 * side), at(angle, 30, 2.2 * side), 0.21);
        if (side > 0) {
          const [x, y, z] = at(angle, 31, 0);
          box(frame, red, [x, y, z], [4.5, 3.2, 3.7]);
          box(lights, gold, [x, y + 0.2, z], [4.6, 1.35, 3.8]);
        }
      }
    }
  }
  box(frame, red, [-133, 38, -107], [11.8, 5.3, 5.3]);
};

export const buildHarbor = (group: THREE.Group, track: CompiledTrack) => {
  const buildings: Batch = [],
    frame: Batch = [],
    lights: Batch = [];
  skyline(buildings, frame, lights);
  suspensionBridge(track, frame, lights);
  freightTerminal(-395, -34, 1, frame, lights);
  freightTerminal(-183, -221, -1, frame, lights);
  observationWheel(frame, lights);
  install(group, buildings, new THREE.MeshBasicMaterial({ map: windows() }));
  install(group, frame, new THREE.MeshLambertMaterial());
  install(group, lights, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.46, 1.29) }));
};
