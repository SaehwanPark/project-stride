import type { Effort } from './athlete-effort';
import * as THREE from 'three';
import { launchSeconds, type AthleteFrame } from './athlete-cue';

const { clamp, smoothstep, DEG2RAD } = THREE.MathUtils;

// Angles in the illustrator's +Y-up, +Z-forward frame. The parent carries the
// accumulated bends. A link contributes only its own part of the curve.
const swivel = (bone: THREE.Object3D) => {
  const bind = bone.getWorldQuaternion(new THREE.Quaternion());
  const basis = bone.quaternion.clone().multiply(bind.clone().invert());
  const angles = new THREE.Euler(0, 0, 0, 'YZX');
  return (pitch: number, yaw: number, roll = 0) => {
    angles.set(pitch * DEG2RAD, yaw * DEG2RAD, roll * DEG2RAD);
    bone.quaternion.setFromEuler(angles).premultiply(basis).multiply(bind);
  };
};

export const createHair = (root: THREE.Group) => {
  const joint = (name: string) => root.getObjectByName(name)!;
  const head = joint('Head');
  const tie = joint('Tail0');
  const span = tie
    .getWorldPosition(new THREE.Vector3())
    .distanceTo(joint('Tail3').getWorldPosition(new THREE.Vector3()));
  const tail = Array.from({ length: 4 }, (_, i) => swivel(joint('Tail' + i)));
  const left = swivel(joint('BowL')),
    right = swivel(joint('BowR'));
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
    // A short bob turns about the occiput. Its temple locks clear the ear
    // independently, with less angular travel at the rooted layer.
    if (span < 0.16) {
      const liftTip = flow * (12 + pressure * 0.46 - 3.8 * cover) - 4.4;
      tail[0]!(liftTip * 0.55 + q * 0.89, drift * 0.4, roll * 2.6);
      tail[1]!(0.63 * liftTip + q * 0.78 + wind(0.8) * 4, drift * 0.48, -2);
      tail[2]!(0.38 * q - 1.12 * v + wind(1.74) * 6, 4 * roll * Math.cos(p), 2);
      tail[3]!(1.2 * q - 1.2 * v + wind(3.12) * 10, 5 * roll * Math.sin(p), -3);
      const flick = 1.28 * q + liftTip + 7.2 * wind(2);
      left(flick - v, -flow * 4 + 0.42 * drift, flow * 2);
      right(flick + v + 4 * wind(1.2), flow * 5 + 0.46 * drift, -flow * 3);
      return;
    }
    // The arm rises behind the head on a deep drive. Hold the arch above
    // that corridor. On an upright, spent torso the ends should drop again.
    const wake = flow * (1 - 0.86 * sag) * (0.74 + 0.26 * lift);
    const arch = wake * (17.6 + 8.9 * cover);
    tail[0]!(
      arch - 23 + 17 * lift + flow * 2 - 11 * cover + pressure + sag * 19 + q * 0.34,
      -18 + 6 * wake + drift * 0.63 - 4 * roll * Math.sin(p),
      7,
    );
    tail[1]!(
      -21 + 15 * lift + wake * 3.2 + v * 0.48 + q * 0.87 + 4.6 * wind(0.77),
      -12 + drift * 0.23 - 4 * roll * Math.sin(p - 1.13),
      3,
    );
    tail[2]!(
      -12 + 11 * lift + q * 1.42 + 8.3 * wind(2.21),
      -7 + 5.3 * roll * Math.cos(p - 1.33),
      -7,
    );
    tail[3]!(
      -6 + 17 * lift + q * 0.96 - v * 1.82 + 12.4 * wind(3.86),
      11 + 8.5 * roll * Math.cos(p - 2.27),
      2,
    );
    const base = -22 + 19 * lift + sag * 11 + q * 1.66;
    left(base - 5 + 10 * wind(2.01), -14 + drift * 0.36, 7);
    right(base + 4 + v + 12 * wind(1.39), 17 + 0.55 * drift, -4);
  };
};
