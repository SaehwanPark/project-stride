import { createIsolHair } from './isol-hair';
import { haircuts, type HairRig } from './athlete-haircuts';
import type { AthleteModel } from './athlete-cue';
import type { Effort } from './athlete-effort';
import * as THREE from 'three';
import { launchSeconds, type AthleteFrame } from './athlete-cue';

const { clamp, smoothstep, DEG2RAD } = THREE.MathUtils;

// Angles in the illustrator's +Y-up, +Z-forward frame. The parent carries the
// accumulated bends. A link contributes only its own part of the curve.
export const swivel = (bone: THREE.Object3D) => {
  const bind = bone.getWorldQuaternion(new THREE.Quaternion());
  const basis = bone.quaternion.clone().multiply(bind.clone().invert());
  const angles = new THREE.Euler(0, 0, 0, 'YZX');
  return (pitch: number, yaw: number, roll = 0) => {
    angles.set(pitch * DEG2RAD, yaw * DEG2RAD, roll * DEG2RAD);
    bone.quaternion.setFromEuler(angles).premultiply(basis).multiply(bind);
  };
};

export const createHair = (root: THREE.Group, model: AthleteModel) => {
  const joint = (name: string) => {
    const bone = root.getObjectByName(name);
    if (!(bone instanceof THREE.Bone)) throw new Error('Missing hair joint ' + name);
    return bone;
  };
  const head = joint('Head');
  const tie = joint('Tail0');
  const rig: HairRig = {
    tail: [swivel(tie), swivel(joint('Tail1')), swivel(joint('Tail2')), swivel(joint('Tail3'))],
    left: swivel(joint('BowL')),
    right: swivel(joint('BowR')),
  };
  const shape = model === 'Iseol' ? undefined : haircuts[model];
  const braid = model === 'Iseol' ? createIsolHair(rig, (name) => swivel(joint(name))) : undefined;
  const pos = new THREE.Vector3(),
    turn = new THREE.Quaternion(),
    undo = new THREE.Quaternion();
  const aim = new THREE.Euler(0, 0, 0, 'YXZ');
  const inv = head.getWorldQuaternion(new THREE.Quaternion()).invert();
  let last = -100;
  const sample = (frame: AthleteFrame) => {
    const t = frame.time + (frame.cue === 'grid' ? -launchSeconds : 0);
    const dt = t - last;
    last = t;
    root.worldToLocal(tie.getWorldPosition(pos));
    root.getWorldQuaternion(undo).invert();
    aim.setFromQuaternion(head.getWorldQuaternion(turn).premultiply(undo).multiply(inv));
    return {
      dt,
      yaw: aim.y / DEG2RAD,
      flow: smoothstep(frame.speed, 0, 15.5),
      amt: frame.reduced ? 0.3 : 1,
    };
  };

  const rib = joint('Rib');
  const rest = rib.getWorldQuaternion(new THREE.Quaternion()).invert();
  const spine = new THREE.Vector3();
  let h = 0,
    sway = 0,
    pluck = 0,
    turning = 0,
    lean = 0;
  return (
    frame: AthleteFrame,
    cover: number,
    { crush, burst, hold, sprint }: Effort,
    sag: number,
  ) => {
    const { dt, amt, flow, yaw } = sample(frame);
    const p = Math.PI * 2 * frame.phase;
    spine
      .set(0, 1, 0)
      .applyQuaternion(rib.getWorldQuaternion(turn).premultiply(undo).multiply(rest));
    const lift = smoothstep(spine.z, 0.199, 0.637);
    const reset = dt < -0.00001 || dt > 0.118;
    const corner = frame.lean * 24;
    if (reset) {
      pluck = 0;
      sway = 0;
      turning = 0;
      lean = corner;
    }
    if (dt > 0.00001 && !reset) {
      const steps = Math.ceil(210 * dt),
        sub = dt / steps;
      const rise = clamp((h - pos.y) / dt, -1.36, 1.36);
      for (let i = 0; i < steps; i++) {
        pluck += sub * (rise * 1060 - 29 * pluck - 1180 * sway);
        sway += sub * pluck;
        turning += sub * (487 * (corner - lean) - 19 * turning);
        lean += sub * turning;
      }
    }
    h = pos.y;
    const q = clamp(sway * 3.1, -6.5, 7.3) * amt;
    const v = clamp(pluck * 0.061, -5, 5) * amt;
    const drift = (lean + Math.min(12, Math.max(-12, turning * 0.054)) - 0.61 * yaw) * amt;

    const pressure = amt * (burst * 9 - 8 * crush + hold * 4 + sprint * 2);
    const roll = amt * flow * (1 - 0.61 * cover) * (1 + 0.27 * hold - 0.18 * sprint);
    const wind = (offset: number) => Math.cos(2 * p - offset) * roll;
    const motion = {
      lift,
      yaw,
      lean,
      flow,
      pressure,
      cover,
      sag,
      drift,
      swing: q,
      kick: v,
      phase: p,
      roll,
      wind,
    };
    const air = { dt, reset, flow, shelter: cover, lift, amt };
    shape?.(rig, motion);
    braid?.(motion, air, frame.speed, aim.x / DEG2RAD);
    return air;
  };
};

export type GarmentWind = ReturnType<ReturnType<typeof createHair>>;
