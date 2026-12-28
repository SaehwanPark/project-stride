import { MathUtils } from 'three';

const { smoothstep, lerp } = MathUtils;
type Shot = readonly [
  angle: number,
  radius: number,
  eye: number,
  height: number,
  lead: number,
  fov: number,
  lateral?: number,
];
export const handoffTime = 1.495;

const setPose = (load: number): Shot => [
  1.376 + 0.243 * load,
  2.698 + 0.147 * load,
  0.553 - 0.194 * load,
  0.817 - 0.135 * load,
  0.465 + 0.029 * load,
  43.25,
  0.02,
];

// Hold either side of the blink and the inhale. Never cross the direction
// of the push when handing off from the last low angle to the tracking rig.
export const assembly = (t: number, reduced: boolean): Shot => {
  if (reduced) return [Math.PI, 4.24, 1.78, 1.13, 2.1, 52];
  if (t < 0.794) return [-1.297 + 0.236 * t, 1.724, 0.141, 0.167, 0.062, 21.182];
  if (t < 2.305) {
    const breathe = smoothstep(t, 0.823, 1.284) * (1 - smoothstep(t, 1.704, 2.206));
    // The steeper end of the old orbit put the mouth up against the
    // far cheek. Keep the near jaw taper and the same portrait height
    // through the inhale without touching the face or expression keys.
    const turn = smoothstep(t, 0.794, 2.305);
    return [
      lerp(0.275, 0.409, turn),
      1.62,
      1.487 + 0.052 * breathe,
      1.438 + 0.08 * breathe,
      0.113 - 0.15 * breathe,
      lerp(21.77, 21.65, turn),
      -0.019,
    ];
  }
  if (t < 3.47) {
    const lower = smoothstep(t, 2.314, 3.57);
    return [
      0.861 + 0.384 * lower,
      2.684,
      0.722 - 0.217 * lower,
      0.886 - 0.102 * lower,
      0.335 + 0.18 * lower,
      44.27,
    ];
  }
  return setPose(smoothstep(t, 3.459, 5.164));
};

export const fromBlocks = (time: number, range: number, fov: number): Shot => {
  const t = smoothstep(time, 0.368, handoffTime);
  const [angle, d, y, h, z, wide, x = 0] = setPose(1);
  return [
    lerp(angle, Math.PI, t),
    lerp(d, range, t),
    lerp(y, 1.78, t),
    lerp(h, 1.13, t),
    lerp(z, 2.1, t),
    lerp(wide, fov, t),
    x * (1 - t),
  ];
};

export const frameStart = (angle: number, aspect: number) => {
  // Allow room for both shoes when the garage panel stacks underneath.
  const required = angle < 0 ? 1.36 : angle < 0.85 ? 0.91 : 1.16;
  return Math.max(1, required / aspect);
};
