import * as THREE from 'three';
import type { AthleteFrame } from '../athlete-cue';
import type { Performance } from './performance';

const { clamp, lerp } = THREE.MathUtils;

// S68 already contains the cyclic response of the cloth, locks and silk.
// These modes supply only the deviation caused by the displayed runner.
function sway(frequency: number, damping: number) {
  let offset = 0,
    velocity = 0;
  return (goal: number, dt: number, cut: boolean) => {
    if (cut) {
      offset = goal;
      velocity = 0;
    } else {
      const steps = Math.ceil(dt * 120);
      for (let i = 0; i < steps; i++) {
        const h = dt / steps;
        velocity +=
          h * (frequency * frequency * (goal - offset) - 2 * damping * frequency * velocity);
        offset += h * velocity;
      }
    }
    return offset;
  };
}

interface WindPoint {
  bone: THREE.Bone;
  phase: number;
  gain: number;
  side: number;
}

export function wind(root: THREE.Group, clips: readonly THREE.AnimationClip[]) {
  const moving = new Set(clips.flatMap((clip) => clip.tracks.map((track) => track.name)));
  const hair: WindPoint[] = [],
    silk: WindPoint[] = [],
    hem: WindPoint[] = [],
    jacket: WindPoint[] = [];
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Bone) || !moving.has(obj.name + '.quaternion')) return;
    const lock = /^Lock(\d+)_(\d+)$/.exec(obj.name);
    const tie = /^Silk([LR])_(\d+)$/.exec(obj.name);
    const fold = /^Edge(\d+)$/.exec(obj.name);
    if (lock) {
      const link = Number(lock[2]);
      hair.push({
        bone: obj,
        phase: Number(lock[1]) * 1.73 - 0.28 * link,
        gain: Math.min(1, link / 6),
        side: 1,
      });
    } else if (tie) {
      const link = Number(tie[2]),
        side = tie[1] === 'L' ? 1 : -1;
      silk.push({ bone: obj, phase: side * 1.37 - 0.39 * link, gain: Math.min(1, link / 5), side });
    } else if (fold) {
      const phase = ((Number(fold[1]) - 1) * Math.PI) / 16;
      hem.push({ bone: obj, phase, gain: 0.66 - 0.28 * Math.cos(phase), side: Math.sin(phase) });
    } else if (/^(Wake|Pull|Cord|Wing)[LR]$/.test(obj.name)) {
      const side = obj.name.endsWith('L') ? 1 : -1;
      jacket.push({
        bone: obj,
        phase: side * 1.4,
        gain: obj.name.startsWith('Pull') ? 1 : 0.45,
        side,
      });
    }
  });
  const pony = sway(12, 0.66),
    ribbon = sway(17, 0.53),
    fabric = sway(24, 0.79);
  const lag = sway(13, 0.72),
    curl = sway(18, 0.56);
  const angle = new THREE.Euler(),
    q = new THREE.Quaternion();
  let previous: number | undefined,
    speed = 0,
    lateral = 0;
  function rotate(p: WindPoint, x: number, y: number, z: number) {
    p.bone.quaternion.multiply(q.setFromEuler(angle.set(x * p.gain, y * p.gain, z * p.gain)));
  }
  return (frame: AthleteFrame, pose: Performance) => {
    const r = frame.runner;
    // The run-out snapshot already includes time beyond the line.
    const t = frame.time;
    const dt = previous === undefined ? 0 : t - previous;
    const cut = previous === undefined || dt < 0 || dt > 0.12 || frame.dt <= 0;
    const forward = cut || !dt ? 0 : (frame.speed - speed) / dt;
    const side = cut || !dt ? 0 : (r.lateralVel - lateral) / dt;
    speed = frame.speed;
    lateral = r.lateralVel;
    previous = t;
    const intensity = frame.reduced ? 0.37 : 1;
    const active = pose.fade * intensity;
    const ambient = pose.gait.jog * 4.8 + pose.gait.runDrive * 12.6 + pose.gait.fullSprint * 20.976;
    const air =
      clamp(
        (frame.speed - ambient) * 0.113 + forward * 0.029 - pose.tuck * 0.22 + pose.release * 0.19,
        -1,
        1,
      ) * active;
    const cross = clamp(r.lateralVel * 0.16 + frame.lean * 0.78 + side * 0.014, -1, 1) * active;
    const back = pony(air, dt, cut),
      stream = ribbon(air, dt, cut),
      edge = fabric(air, dt, cut);
    const tail = lag(cross, dt, cut),
      flutter = curl(cross, dt, cut);
    const pulse = active * lerp(0.13, 1, Math.min(frame.speed / 18, 1));
    for (const p of hair) {
      const lift = Math.sin(p.phase + 7.1 * t) * pulse;
      rotate(p, 0.021 * back + 0.0048 * lift, -0.027 * tail + 0.0062 * lift, 0.004 * lift);
    }
    for (const p of silk) {
      const lift = Math.sin(p.phase + 11.6 * t) * pulse;
      rotate(p, 0.023 * stream + 0.016 * lift, -0.03 * flutter, 0.022 * lift * p.side);
    }
    let peak = 0;
    for (const p of hem) {
      const up = 0.019 * Math.sin(p.phase * 3 - 12.1 * t) * pulse + 0.022 * edge;
      rotate(p, up, -0.02 * cross, 0.024 * flutter + up * p.side);
      peak = Math.max(peak, p.bone.quaternion.angleTo(identity));
    }
    for (const p of jacket) {
      const wave = 0.034 * Math.sin(8.3 * t + p.phase) * pulse;
      rotate(p, 0.048 * edge + wave, -0.043 * flutter, wave * p.side);
    }
    return {
      springWindStrength: Math.hypot(back, tail),
      skirtMaxDeflectionDeg: peak * THREE.MathUtils.RAD2DEG,
    };
  };
}

const identity = new THREE.Quaternion();
