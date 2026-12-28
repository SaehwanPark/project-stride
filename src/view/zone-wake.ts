import * as THREE from 'three';
import type { RunnerSnapshot } from '@shared/index';
import type { createProbe } from './athlete-probe';
import type { Drive } from './isol/drive';

const { clamp, smoothstep, lerp } = THREE.MathUtils;
const rows = 30;
const widths = [0.034, 0.014, 0.008];
const profile = [-2.8, -0.8, 0, 0.8, 2.8];

export interface ZoneWake {
  readonly runner: Pick<RunnerSnapshot, 'forward' | 'right' | 'lateralVel' | 'lastContact'>;
  readonly speed: number;
  readonly release: number;
  readonly remainingTicks?: number;
  readonly kind?: Drive['kind'];
  readonly leg?: ReturnType<typeof createProbe>['leg'];
}

const inks = {
  zone: [0x10dfff, 0x9ffaff],
  exit: [0x87eee0, 0xfff2ad],
  slingshot: [0xffb633, 0xffef99],
  spurt: [0xff7032, 0xffc671],
} as const;

// The six ribbons share one translucent surface. Their cores and edges move
// together so a bend cannot separate the bright line from its soft fringe.
const createRibbons = () => {
  const geometry = new THREE.BufferGeometry();
  const columns = profile.length;
  const size = 2 * widths.length * (rows + 1) * columns;
  const position = new THREE.BufferAttribute(new Float32Array(3 * size), 3);
  const color = new THREE.BufferAttribute(new Float32Array(4 * size), 4);
  const indices: number[] = [];
  for (let i = 0; i < 2 * widths.length; i++) {
    for (let j = 0; j <= rows; j++) {
      for (let k = 0; k < columns; k++) {
        const a = (i * (rows + 1) + j) * columns + k;
        if (j === rows || k === columns - 1) continue;
        const b = a + columns;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position', position.setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', color.setUsage(THREE.DynamicDrawUsage));
  // Include the full swept area, even if first drawn during compression.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -1), 2.5);
  const row = (
    index: number,
    side: number,
    x: number,
    y: number,
    z: number,
    width: number,
    alpha: number,
  ) => {
    for (const [k, offset] of profile.entries()) {
      const a = index * columns + k;
      position.setXYZ(a, x + side * width * offset, y + width * offset * 0.78, z);
      color.setW(a, alpha * (offset === 0 ? 1 : Math.abs(offset) < 1 ? 0.46 : 0));
    }
  };
  let last: Drive['kind'] | undefined;
  const ink = new THREE.Color();
  const tint = (kind: Drive['kind']) => {
    if (kind === last) return;
    last = kind;
    const count = (rows + 1) * columns;
    for (let band = 0; band < 2 * widths.length; band++) {
      ink.setHex(inks[kind][band < 4 ? 0 : 1]);
      for (let a = band * count; a < (band + 1) * count; a++) color.setXYZ(a, ink.r, ink.g, ink.b);
    }
  };
  return { geometry, position, color, row, tint };
};

export const createZoneWake = (root: THREE.Group) => {
  const ribbons = createRibbons();
  const hip = new THREE.Vector3(),
    ankle = hip.clone(),
    right = hip.clone(),
    motion = hip.clone();
  const undo = new THREE.Quaternion();
  const paint = (frame: ZoneWake, phase: number, reduced: boolean) => {
    const { runner, speed, release, remainingTicks = Infinity, leg, kind } = frame;
    ribbons.tint(kind ?? 'zone');
    const pace = clamp(speed / 29, 0, 1.1);
    const amplitude = reduced ? 0.26 : 1;
    const strength = (reduced ? 0.53 : 1) * release * (kind === 'exit' ? 0.8 : 1);
    // Track heading and lateral steering are independent of the smoothed body yaw.
    motion
      .copy(runner.forward)
      .multiplyScalar(speed)
      .addScaledVector(right.copy(runner.right), runner.lateralVel)
      .normalize()
      .applyQuaternion(undo.copy(root.quaternion).invert());

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1;
      const stride = phase * Math.PI * 2 + i * Math.PI;
      if (leg) {
        leg(i === 0 ? 'left' : 'right', hip, ankle);
        root.worldToLocal(hip);
        root.worldToLocal(ankle);
      } else {
        // The optional replacement rig has no Blender landmarks.
        hip.set(0.1 * side, 0.82, 0);
        ankle.set(0.11 * side, 0.32 - 0.21 * Math.cos(stride), -0.45 * Math.sin(stride));
      }
      const contact = (runner.lastContact?.stance ?? 0.13) * 2 * Math.PI;
      for (const [line, width] of widths.entries()) {
        const band = line * 2 + i;
        // The low stroke leaves the solved ankle. Only the finer threads
        // climb to the moving hip, keeping the gap between the legs clear.
        const low = kind && line === 0;
        const x0 = low
          ? side * Math.max(0.17, side * ankle.x + 0.075)
          : hip.x * 0.8 + ankle.x * 0.16 + side * (kind ? 0.135 : 0.075);
        const y0 = low
          ? Math.max(0.065, ankle.y - 0.044)
          : hip.y * (kind ? 0.84 : 0.56) + ankle.y * 0.26;
        const z0 = low ? ankle.z - 0.06 : hip.z * 0.68 + clamp(ankle.z * 0.24, -0.14, 0.07) - 0.08;
        const reach = !kind || kind === 'zone' ? 1 : kind === 'slingshot' ? 0.81 : 0.63;
        const span = (1.01 + 0.93 * pace - 0.17 * line) * (reduced ? 0.66 : 1) * reach;
        const cut = 1 - smoothstep(remainingTicks, 0, 11 + line);
        for (let j = 0; j <= rows; j++) {
          const t = j / rows;
          // Delay the same push farther down each ribbon. This stays continuous
          // across a stride wrap and does not carry history across replay cuts.
          const lag = kind
            ? stride - contact - t * (1.75 + 0.35 * line) - line * 0.28
            : stride - t * (4.85 + 0.35 * line) - line * 0.88;
          const push = 0.5 + 0.5 * (kind ? Math.cos(lag) : Math.sin(lag));
          const crest = lerp(0.55, kind ? push ** 3 : push * push, amplitude);
          const wave = Math.sin(lag - 1.35) * amplitude;
          const back = t * span;
          const arch = Math.sin(Math.PI * t);
          const x =
            x0 - motion.x * back + side * (line * 0.027 + 0.34 * t + (0.11 + 0.073 * wave) * arch);
          const y =
            lerp(y0 + 0.077 * line, 0.175 + 0.042 * line, 1 - (1 - t) ** 2) -
            motion.y * back +
            0.075 * arch * wave;
          const z = z0 - 0.094 * line - motion.z * back;
          const taper = smoothstep(t, 0, 0.13) * (1 - smoothstep(t, 0.38, 1));
          const light = kind
            ? 0.045 + 1.12 * crest
            : line === 0
              ? 0.37 + 0.63 * crest
              : 0.065 + 0.93 * crest;
          // Both fronts travel away from the shoe. The last wisp is spent
          // before the mode changes, so no expired ZONE can follow a new action.
          const arrival = smoothstep(release, t * 0.76, t * 0.76 + 0.2);
          const tail = smoothstep(t, cut * 1.21 - 0.18, cut * 1.21 + 0.06);
          const radius = width * (0.57 + 0.53 * crest) * Math.sqrt(taper);
          const alpha = strength * arrival * tail * light * taper * (1 - 0.14 * line);
          ribbons.row(band * (rows + 1) + j, side, x, y, z, radius, alpha);
        }
      }
    }
    ribbons.position.needsUpdate = ribbons.color.needsUpdate = true;
  };
  return { geometry: ribbons.geometry, paint };
};
