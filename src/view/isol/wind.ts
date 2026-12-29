import * as THREE from 'three';
import type { AthleteFrame } from '../athlete-cue';
import { airLoad } from './air-load';
import { hemContact, hoodContact } from './cloth-contact';
import type { Performance } from './performance';
import type { Transfer } from './transfer';

const { clamp, lerp } = THREE.MathUtils;

// The poses already contain the movement within a stride. Only drive the
// *change* in load here. A seek starts at equilibrium, without a false gust.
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
  bend?: number;
}

function flow(frequency: number, damping: number) {
  const lift = sway(frequency, damping);
  const drift = sway(frequency * 0.94, damping);
  return (up: number, across: number, dt: number, cut: boolean) => ({
    lift: lift(up, dt, cut),
    drift: drift(across, dt, cut),
  });
}

function response(model: THREE.Group) {
  const measured = airLoad(model);
  const skirt = flow(19, 0.64);
  const fall = sway(13, 0.68);
  const roots = flow(17, 0.71);
  const ends = flow(12, 0.59);
  const loops = flow(30, 0.68);
  const tails = flow(22, 0.51);
  const jacket = flow(25, 0.76);
  let previous: number | undefined;
  let speed = 0;
  let lateral = 0;
  let bank = 0;
  return (frame: AthleteFrame, pose: Performance, weight: Transfer) => {
    const { time, lean, runner } = frame;
    const dt = previous === undefined ? 0 : time - previous;
    const cut = previous === undefined || dt < 0 || dt > 0.12 || frame.dt <= 0;
    const rate = cut || !dt ? 0 : 1 / dt;
    const forward = (frame.speed - speed) * rate;
    const side = (runner.lateralVel - lateral) * rate;
    const turning = (lean - bank) * rate;
    speed = frame.speed;
    lateral = runner.lateralVel;
    bank = lean;
    previous = time;

    if (frame.track.metric.kind === 'metre') {
      const load = measured(frame, pose, weight, rate);
      const root = roots(load.hair.lift, load.hair.drift, dt, cut);
      const loop = loops(load.silk.lift, load.silk.drift, dt, cut);
      return {
        pulse: load.pulse,
        drop: fall(load.drop, dt, cut),
        root,
        end: ends(root.lift, root.drift, dt, cut),
        loop,
        tail: tails(loop.lift, loop.drift, dt, cut),
        cloth: jacket(load.hood.lift, load.hood.drift, dt, cut),
        edge: skirt(load.hem.lift, load.hem.drift, dt, cut),
      };
    }

    const { jog, runDrive, fullSprint } = pose.gait;
    const ambient = frame.flyingStraight
      ? pose.gait.bodyStride * pose.gait.nominalCps
      : jog * 4.8 + runDrive * 12.6 + fullSprint * 20.976;
    const active = pose.fade * (frame.reduced ? 0.37 : 1);
    const pulse = active * Math.min(speed / 18, 1);
    // The run-out key already hangs under gravity. Unload the springs as
    // the runner slows, leaving the tips free to swing past their rest angle.
    const surge = Math.max(pose.release, 0.68 * pose.last);
    const shelter = runner.strideLoad?.shelter ?? 0;
    const effort = surge * 0.34 - shelter * 0.46 + 0.36 * weight.push - 0.28 * weight.load;
    // First the hood and knot overrun the body, then the long ends fall
    // as speed comes down. No stored impulse is replayed on a camera seek.
    const drift = 0.035 * clamp(forward, -12, 12) - 0.21 * weight.brake;
    const up = active * clamp((speed - ambient) * 0.067 + drift + effort, -0.7, 1);
    const turn = Math.sin((frame.phase - 0.08) * Math.PI * 2) * surge;
    const across =
      active * clamp(lateral * 0.14 + lean + side * 0.014 + turning * 0.08 + turn * 0.16, -1, 1);
    const root = roots(up, across, dt, cut);
    const loop = loops(up, across, dt, cut);
    const cloth = jacket(up, across, dt, cut);
    return {
      pulse,
      drop: 0,
      root,
      end: ends(root.lift, root.drift, dt, cut),
      loop,
      tail: tails(loop.lift, loop.drift, dt, cut),
      cloth,
      edge: cloth,
    };
  };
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
      const strand = Number(lock[1]);
      hair.push({
        bone: obj,
        phase: strand * 1.73 - 0.43 * link,
        bend: link === 4 ? 0.5 : link === 3 || link === 5 ? 0.25 : 0,
        gain: Math.min(1, link / 8),
        side: Math.sin(strand * 2.4),
      });
    } else if (tie) {
      const link = Number(tie[2]),
        side = tie[1] === 'L' ? 1 : -1;
      silk.push({ bone: obj, phase: side * 1.37 - 0.39 * link, gain: Math.min(1, link / 5), side });
    } else if (fold) {
      const phase = ((Number(fold[1]) - 1) * Math.PI) / 16;
      hem.push({ bone: obj, phase, gain: 0.66 - 0.28 * Math.cos(phase), side: Math.sin(phase) });
    } else if (/^(Wake|Pull|Cord|Wing)[LR]$/.test(obj.name) || obj.name === 'Hood') {
      const side = obj.name.endsWith('L') ? 1 : -1;
      jacket.push({
        bone: obj,
        phase: side * 1.4,
        gain: obj.name.startsWith('Pull') ? 1 : obj.name === 'Hood' ? 0.32 : 0.72,
        side,
      });
    }
  });
  const sample = response(root);
  const clearHood = hoodContact(root);
  const clearHem = hemContact(root);
  const angle = new THREE.Euler(),
    q = new THREE.Quaternion();
  function rotate(p: WindPoint, x: number, y: number, z: number) {
    p.bone.quaternion.multiply(q.setFromEuler(angle.set(x * p.gain, y * p.gain, z * p.gain)));
  }
  return (frame: AthleteFrame, pose: Performance, weight: Transfer) => {
    const t = frame.time;
    const { pulse, drop, root, end, loop, tail, cloth, edge } = sample(frame, pose, weight);
    for (const p of hair) {
      const lag = p.gain * (0.81 + 0.18 * p.side);
      const lift = lerp(root.lift, end.lift, lag);
      const drift = lerp(root.drift, end.drift, lag);
      const wave = Math.sin(p.phase + (7.1 + p.side) * t) * pulse;
      if (p.bend && drop) p.bone.rotateX(-p.bend * drop);
      rotate(p, 0.029 * lift + 0.009 * wave, -0.047 * drift + 0.01 * wave, 0.014 * drift * p.side);
    }
    for (const p of silk) {
      const lift = lerp(loop.lift, tail.lift, p.gain);
      const drift = lerp(loop.drift, tail.drift, p.gain);
      const wave = Math.sin(p.phase + 13.6 * t) * pulse;
      rotate(p, 0.044 * lift + 0.027 * wave, -0.052 * drift, 0.035 * wave * p.side - 0.02 * drift);
    }
    let peak = 0;
    for (const p of hem) {
      const up = 0.038 * Math.sin(p.phase * 3 - 12.1 * t) * pulse + 0.066 * edge.lift;
      const sway = frame.track.metric.kind === 'metre' ? edge.drift : tail.drift;
      rotate(p, up, -0.046 * edge.drift, 0.063 * sway + up * p.side);
      peak = Math.max(peak, p.bone.quaternion.angleTo(identity));
    }
    for (const p of jacket) {
      const gust = p.bone.name.startsWith('Wing') ? loop : cloth;
      const wave = 0.046 * Math.sin(8.3 * t + p.phase) * pulse;
      rotate(p, 0.081 * gust.lift + wave, -0.076 * gust.drift, wave * p.side);
    }
    if (frame.track.metric.kind === 'metre' && !frame.showcase) {
      clearHood();
      clearHem();
    }
    return {
      springWindStrength: Math.hypot(end.lift, end.drift),
      skirtMaxDeflectionDeg: peak * THREE.MathUtils.RAD2DEG,
    };
  };
}

const identity = new THREE.Quaternion();
