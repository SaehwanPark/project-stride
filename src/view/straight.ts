import * as THREE from 'three';
import type { RunnerSnapshot } from '@shared/index';
import { straight } from '@sim/straight';
import { DECK_LIFT } from '@sim/tread';

// These fixed offsets come from the fitted, flexed pair in the same bake.
export function straightTransfer(root: THREE.Group, take: 'Straight' | 'Race' = 'Straight') {
  const read = (side: 'L' | 'R') => {
    const v: unknown = root.userData.gait?.[take]?.transfer?.[side];
    if (!Array.isArray(v) || v.length !== 2 || !v.every(Number.isFinite)) {
      throw new Error('Missing straight tread transfer');
    }
    return { x: Number(v[0]), z: Number(v[1]) };
  };
  return { left: read('L'), right: read('R') };
}

export type StraightAngle = 'side' | 'fixed' | 'front' | 'quarter' | 'chase';
const { start, lane, speed, cyclesPerSec } = straight;

// A locked lateral camera covers exactly two cycles between tracking shots.
// No zoom, banking, velocity blur, or acceleration lag on a constant-speed pass.
export function straightAngle(seconds: number): StraightAngle {
  const cycle = seconds * cyclesPerSec;
  if (cycle < 4) return 'side';
  if (cycle < 6) return 'fixed';
  if (cycle < 10) return 'front';
  if (cycle < 14) return 'quarter';
  return 'chase';
}

export function straightCamera(
  camera: THREE.PerspectiveCamera,
  runner: RunnerSnapshot,
  view: StraightAngle,
) {
  const { x, z } = runner.worldPos;
  const centre = -(start + (5 * speed) / cyclesPerSec);
  const fixed = view === 'fixed';
  switch (view) {
    case 'side':
      camera.position.set(x - 3.24, 0.93, z);
      break;
    case 'fixed':
      camera.position.set(x - 8.7, 1.14, centre);
      break;
    case 'front':
      camera.position.set(x - 1.14, 1.01, z - 3.23);
      break;
    case 'quarter':
      camera.position.set(x - 1.97, 1.07, z + 2.78);
      break;
    case 'chase':
      camera.position.set(x - 1.29, 0.84, z + 3.14);
      break;
  }
  camera.fov = 43;
  camera.lookAt(x, 0.76, fixed ? centre : z - 0.04);
  camera.updateProjectionMatrix();
}

// All markings are pegged to the surveyed straight, including the near rail.
// The road shader and its sole shadows retain the production mesh UVs.
export function surveyMarks() {
  const marks = new THREE.Group();
  marks.name = 'Metre marks';
  const bars = new THREE.InstancedMesh(
    new THREE.BoxGeometry(),
    new THREE.MeshStandardMaterial({ roughness: 0.82 }),
    512,
  );
  let n = 0;
  const matrix = new THREE.Matrix4();
  const white = new THREE.Color(0xf4faff);
  const yellow = new THREE.Color(0xffbd22);
  const blue = new THREE.Color(0x123a62);
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    depth: number,
    color: THREE.Color,
  ) {
    bars.setMatrixAt(n, matrix.makeScale(w, h, depth).setPosition(x, DECK_LIFT + y, z));
    bars.setColorAt(n++, color);
  }
  for (let m = -10; m <= 130; m++) {
    const major = m % 5 === 0;
    const z = -(start + m);
    for (const sign of [-1, 1]) {
      box(
        lane + sign * 0.83,
        0.001,
        z,
        major ? 0.48 : 0.19,
        0.002,
        major ? 0.062 : 0.04,
        major ? yellow : white,
      );
    }
    if (!major) continue;
    box(lane + 2.19, 0.33, z, 0.118, 0.66, 0.16, blue);
    box(lane + 2.19, 0.6, z, 0.136, 0.09, 0.178, white);
    box(lane + 2.19, 0.712, z, 0.14, 0.104, 0.182, yellow);
  }
  bars.count = n;
  bars.receiveShadow = true;
  marks.add(bars);
  return marks;
}
