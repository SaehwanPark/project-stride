import * as THREE from 'three';
import { SLINGSHOT_TICKS } from '@shared/index';
import type { AthleteFrame } from './athlete-cue';
import type { Body } from './athlete-body';

const rest = { shelter: 0, look: 0, breath: 0, check: 0 } as const;
export type DraftMotion = Readonly<Record<keyof typeof rest, number>>;
const { smoothstep, clamp } = THREE.MathUtils;
export const createDraft = (root: THREE.Group, body: Body) => {
  const head = root.getObjectByName('Head'),
    left = root.getObjectByName('HandL'),
    right = root.getObjectByName('HandR');
  if (!head || !left || !right) throw new Error('Missing hand or head');
  const face = new THREE.Vector3(),
    tip = face.clone();
  let shelter = 0,
    last = -1,
    gaze = 0;
  return ({ runner: r, field, phase, time, cue }: AthleteFrame): DraftMotion => {
    const a = r.aero;
    const target = a.tag === 'clean_air' ? null : field.find((q) => q.id === a.targetId);
    const t = a.tag === 'slingshot_burst' ? SLINGSHOT_TICKS - a.remainingTicks : -1;
    const ready = a.tag === 'drafting' ? smoothstep(a.charge, 0, 0.86) : 0;
    const gap = target ? target.s - r.s : 14;
    const offset = target ? target.d - r.d : 0;
    const direction = clamp(offset / Math.max(1.1, 1.1 * gap), -1, 1);
    const drive = smoothstep(t, 0, 7) * (1 - smoothstep(t, 11, 26));
    const throwSide = a.tag === 'slingshot_burst' ? drive * a.side : 0;
    const check =
      smoothstep(t, 21, 38) *
      (1 - smoothstep(t, 76, 95)) *
      (1 - smoothstep(Math.abs(gap), 0.47, 1.14));
    const cover =
      cue === 'run' ? (a.tag === 'slingshot_burst' ? 1 - smoothstep(t, 0, 4) : ready) : 0;
    const look = cue === 'run' ? direction * (ready + check) + throwSide * 0.57 : 0;
    const dt = time - last;
    last = time;
    const reset = dt < 0 || dt > 0.14 || cue !== 'run';
    shelter += (cover - shelter) * (reset ? 1 : 1 - Math.exp(-dt * 22));
    gaze += (look - gaze) * (reset ? 1 : 1 - Math.exp(-dt * 25));
    if (cue !== 'run' || shelter + drive + Math.abs(gaze) < 0.001) return rest;
    const tuck = shelter;
    const exhale = smoothstep(t, 0, 4) * (1 - smoothstep(t, 8, 18));
    const bank = throwSide;
    const cycle = phase * 2 * Math.PI;
    body.start();
    body.move(-0.045 * bank, -0.052 * tuck - 0.017 * drive, 0.022 * tuck + 0.045 * drive);
    body.pelvis(2 * tuck, 5 * bank, 2 * bank);
    body.spine(7 * tuck + 1.4 * drive, -3 * gaze - 3 * bank, 8 * bank);
    body.chest(10 * tuck + 2.7 * drive, -6 * gaze - 9 * bank, 14 * bank);
    body.neck(3 * tuck, -12 * gaze - 2 * bank, 9 * bank);
    body.head(-2 * tuck - 1.4 * drive, -22 * gaze, 4 * bank);
    root.worldToLocal(head.getWorldPosition(face));
    // Widen only the front of the arc as the hand reaches eye level.
    // Both wrists travel in body space, independent of the active camera.
    const pass = (x: number, arm: typeof body.left) => {
      const outside = Math.max(0, x * bank);
      const wave = Math.cos(cycle - 0.1) * x;
      const hand = x > 0 ? left : right;
      root.worldToLocal(hand.getWorldPosition(tip));
      const wing =
        smoothstep(tip.z - face.z, -0.15, 0.23) * smoothstep(tip.y - face.y, -0.4, -0.067);
      const carry = wing * (11 * tuck + 32 * outside + 5 * drive);
      arm.shoulder(6 * tuck, -5 * gaze - 8 * bank, 15 * bank + x * 5 * outside);
      arm.upper(
        wave * (drive * 6 - tuck * 4) + outside * 3,
        -4 * gaze - 9 * bank + x * carry,
        12 * bank + x * (6 * drive + 4 * tuck),
      );
      arm.lower(
        3 * tuck + 6 * outside,
        -3 * gaze - 7 * bank + x * (5 * drive + carry),
        13 * bank + x * 5 * drive,
      );
      arm.hand(3 * tuck + 9 * outside, -3 * gaze - bank * 6 + x * carry, bank * 9);
      arm.thigh(-drive * wave * 3);
      arm.calf();
      arm.foot();
    };
    pass(1, body.left);
    pass(-1, body.right);
    return { shelter, look: gaze, breath: exhale, check };
  };
};
