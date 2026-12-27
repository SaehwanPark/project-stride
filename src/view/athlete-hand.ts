import * as THREE from 'three';
import type { Body } from './athlete-body';
import type { AthleteFrame, AthleteModel } from './athlete-cue';
const { smoothstep, clamp } = THREE.MathUtils;

// Lift the hand past the shorts as the blended drive and sprint
// paths converge. Fade in with the first running action.
const clearHip = (b: Body, phase: number, fade: number) => {
  if (!fade) return;
  const t = phase * Math.PI * 2;
  const sine = Math.sin(t - 1.15);
  const k = fade * smoothstep(Math.abs(sine), 0.24, 0.91);
  if (!k) return;
  b.start();
  const push = (d: number, j: typeof b.left) => {
    j.upper(0, -d * 3 * k, 3.7 * d * k);
    j.lower(0, d * 4 * k, 5.5 * d * k);
  };
  push(1, b.left);
  push(-1, b.right);
};

// Probe the inside curl of the fist relative to the wrist in its bind frame.
// A jog can pass closer to the hip than either of the faster actions.
export const createHandSwing = (root: THREE.Group, b: Body, model: AthleteModel) => {
  // Late turn of the wrist in cutting strides, earlier in a long backswing.
  const turns = {
    Iseol: [6.9, 0.41],
    Aoi: [4.6, 0.65],
    Mina: [7.9, 0.38],
    Ren: [6.1, 0.23],
    Kai: [5.4, 0.27],
    Sora: [7.2, 0.71],
    Yuzu: [8.2, 0.48],
    Aki: [4.8, 0.59],
  } as const satisfies Record<AthleteModel, readonly [number, number]>;
  const [angle, lag] = turns[model];
  const pelvis = root.getObjectByName('Pelvis')!;
  const p = new THREE.Vector3(),
    v = p.clone();
  const probe = (key: string, d: number) => {
    const hand = root.getObjectByName(key)!;
    const finger = new THREE.Vector3(-0.055 * d, -0.118, 0.016);
    finger.applyQuaternion(hand.getWorldQuaternion(new THREE.Quaternion()).invert());
    return () => {
      v.copy(finger);
      root.worldToLocal(hand.localToWorld(v)).sub(p);
      const close = 1 - smoothstep(Math.abs(v.z), 0.15, 0.29);
      const low = 1 - smoothstep(v.y, 0.013, 0.16);
      return d * close * low * clamp((0.206 - d * v.x) * 96, 0, 11);
    };
  };
  const l = probe('HandL', 1),
    r = probe('HandR', -1);
  return (frame: AthleteFrame, fade: number) => {
    const run =
      frame.cue === 'launch' || frame.cue === 'run'
        ? smoothstep(frame.time, 0, 0.19) *
          (1 - smoothstep(frame.runner.afterLineSec ?? 0, 0.34, 1.52))
        : 0;
    if (run) {
      const sweep = Math.sin(frame.phase * 2 * Math.PI - lag);
      const turn = Math.cos(frame.phase * 2 * Math.PI - lag);
      b.start();
      b.left.hand(2.8 * sweep * run, angle * turn * run, 2.6 * turn * run);
      b.right.hand(-2.8 * sweep * run, angle * turn * run, 2.6 * turn * run);
    }
    clearHip(b, frame.phase, fade);
    if (frame.cue !== 'run') return;
    root.worldToLocal(pelvis.getWorldPosition(p));
    const a = l(),
      c = r();
    if (!a && !c) return;
    b.start();
    if (a) b.left.upper(0, 0, a);
    if (c) b.right.upper(0, 0, c);
  };
};
