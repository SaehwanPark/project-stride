import * as THREE from 'three';
import type { CompiledTrack } from '@sim/track-math';
import { bridge } from './port/bridge';
import { skyline } from './port/district';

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
  const frame: Batch = [],
    lights: Batch = [];
  skyline(group);
  bridge(track, group);
  freightTerminal(-395, -34, 1, frame, lights);
  freightTerminal(-183, -221, -1, frame, lights);
  observationWheel(frame, lights);
  install(group, frame, new THREE.MeshLambertMaterial());
  install(group, lights, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.46, 1.29) }));
};
