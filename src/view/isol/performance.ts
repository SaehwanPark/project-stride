import * as THREE from 'three';
import { BONK_TICKS, SLINGSHOT_TICKS } from '@shared/index';
import { computeBlendedStrideMeta, GAIT_STRIDE_TABLE } from '@sim/constants';
import { firstStep, launchSeconds, type AthleteFrame } from '../athlete-cue';
import { attention } from './attention';
import { readDrive } from './drive';
import { sampler, type Layer } from './sampler';
import type { Take } from './slot';

const { smoothstep, clamp } = THREE.MathUtils;
type Gait = 'Piston' | 'Drive' | 'Sprint';
const lengths = {
  Piston: GAIT_STRIDE_TABLE.jogStrideLen,
  Drive: GAIT_STRIDE_TABLE.driveStrideLen,
  Sprint: GAIT_STRIDE_TABLE.sprintStrideLen,
};

// A glance is tied to the other runner's position. A distant release is
// still a burst, but never an invitation to look into the camera.
function glance({ runner: r, field }: AthleteFrame) {
  const aero = r.aero;
  if (aero.tag !== 'slingshot_burst') return 0;
  const other = field.find((peer) => peer.id === aero.targetId);
  if (!other || other.branchId !== r.branchId) return 0;
  const gap = other.s - r.s;
  const width = other.d - r.d;
  const age = SLINGSHOT_TICKS - aero.remainingTicks;
  const near = smoothstep(gap, -1.42, -0.28) * (1 - smoothstep(gap, 0.58, 2.52));
  const visible =
    smoothstep(Math.abs(width), 0.28, 0.81) * (1 - smoothstep(Math.abs(width), 2.7, 4.3));
  return (
    Math.sign(width) *
    near *
    visible *
    smoothstep(age, 2, 11) *
    smoothstep(aero.remainingTicks, 0, 11)
  );
}

function raceCues(frame: AthleteFrame) {
  const { runner: r, lean } = frame;
  const { aero, locomotion } = r;
  const drive = readDrive(r, frame.time);
  const release = drive?.extension ?? 0;
  const tired =
    locomotion.tag === 'bonk'
      ? smoothstep(BONK_TICKS - locomotion.recoveryTicks, 0, 8)
      : r.recovery;
  const corner = smoothstep(Math.abs(lean), 0.014, 0.37);
  const tuck = Math.max(
    aero.tag === 'drafting' ? 0.28 + 0.72 * aero.charge : 0,
    drive?.compression ?? 0,
  );
  const last = drive?.kind === 'spurt' ? drive.release : 0;
  // The garage cycles the full pass gesture. In a race that gesture
  // belongs to a close burst. Ordinary looks use attention(frame).
  const beat = (frame.time - 3) % 6.45;
  const pass =
    frame.showcase && frame.cue === 'run' && !frame.reduced
      ? smoothstep(beat, 0.09, 0.54) * (1 - smoothstep(beat, 2.23, 2.95))
      : glance(frame) * (1 - 0.53 * corner);
  return { corner, pass, tired, tuck, release, last, attention: attention(frame) };
}

// The loaded arc has its own duration. Both strikes and both toe-offs
// stay aligned when a style changes the length of the stride.
function phaseAt(phase: number, support: number, name: Gait) {
  const span = Math.min(0.16, 0.84 / lengths[name]);
  const p = phase % 0.5;
  const active =
    p < support ? (span * p) / support : span + ((0.5 - span) * (p - support)) / (0.5 - support);
  return phase - p + active;
}

// The tired take has a shorter stride. Borrow its low heel only between
// toe-off and the next reach, leaving the loaded leg and root on the race gait.
function fatigue(frame: AthleteFrame, support: number, tired: number, seconds: number): Layer {
  const { runner: r, phase } = frame;
  const age = r.locomotion.tag === 'bonk' ? BONK_TICKS - r.locomotion.recoveryTicks : BONK_TICKS;
  const swing = (t: number) =>
    0.68 * smoothstep(t, support + 0.03, 0.31) * (1 - smoothstep(t, 0.44, 0.71));
  return {
    name: 'Tired',
    seconds,
    weight: tired,
    lower: 0,
    regions: {
      leftLeg: swing(phase),
      rightLeg: swing((phase + 0.5) % 1),
      torso: smoothstep(age, 1, 9),
      head: smoothstep(age, 3, 12),
      loose: smoothstep(age, 5, 17) * (1 - 0.56 * smoothstep(frame.speed, 11, 23)),
    },
  };
}

export function performance(root: THREE.Group, clips: readonly THREE.AnimationClip[]) {
  const native = sampler(root, clips);
  const layers: Layer[] = [];
  return (frame: AthleteFrame) => {
    layers.length = 0;
    const { cue, time, runner: r, phase } = frame;
    const gait = computeBlendedStrideMeta(frame.speed, r.style);
    const support = Math.min(0.16, 0.84 / gait.strideLen);
    const age = r.afterLineSec;
    const coast = age === undefined ? 0 : smoothstep(age, 0.06, 0.46);
    const launch = firstStep(phase);
    const fade = cue === 'launch' ? smoothstep(launch, 1.168, 1.294) : Number(cue === 'run');
    const timing = (name: Gait) => native.length(name) * phaseAt(phase, support, name);
    const cues = raceCues(frame);
    if (cue === 'idle') {
      layers.push({
        name: 'Ready',
        seconds: THREE.MathUtils.euclideanModulo(time - 3, native.length('Ready')),
        weight: 1,
      });
    } else if (cue === 'grid') {
      layers.push({ name: 'Start', seconds: clamp(time, 0, launchSeconds), weight: 1 });
    } else {
      if (gait.jog > 0) layers.push({ name: 'Piston', seconds: timing('Piston'), weight: 1 });
      if (gait.runDrive > 0)
        layers.push({ name: 'Drive', seconds: timing('Drive'), weight: 1 - gait.jog });
      if (gait.fullSprint > 0)
        layers.push({ name: 'Sprint', seconds: timing('Sprint'), weight: gait.fullSprint });
      if (fade < 1)
        layers.push({ name: 'Start', seconds: launchSeconds + launch, weight: 1 - fade });

      const delta = (name: Take, reference: Gait, strength: number, lower = 1) => {
        const weight = strength * fade * (1 - coast);
        if (weight > 0.00001)
          layers.push({ name, reference, seconds: timing(reference), weight, lower });
      };
      const { corner, tuck, pass, release, last, tired } = cues;
      const free = 1 - Math.abs(pass);
      const slack = tired * fade * (1 - coast);
      if (slack > 0) layers.push(fatigue(frame, support, slack, timing('Piston')));
      delta(frame.lean > 0 ? 'CornerR' : 'CornerL', 'Drive', corner);
      delta('Tuck', 'Drive', tuck * (1 - 0.38 * corner) * free * (1 - tired));
      delta('Release', 'Sprint', release * (1 - 0.42 * corner) * free, 0.72);
      delta('Last', 'Sprint', last * free);
      if (frame.showcase && pass > 0) {
        // Preserve the full original gesture, including the far hand and
        // early knee extension. The timing still belongs to the chosen style.
        layers.push({ name: 'PassR', seconds: timing('Drive'), weight: pass });
      } else {
        delta(pass > 0 ? 'PassR' : 'PassL', 'Drive', Math.abs(pass), gait.runDrive);
      }
      // Run-out distance, planted feet and step timing still belong to the
      // displayed runner. Only the upper performance changes after the line.
      if (age !== undefined && coast > 0) {
        const name = r.rank === 1 ? 'Cheer' : 'Coast';
        layers.push({ name, seconds: Math.min(age, native.length(name)), weight: coast, lower: 0 });
      }
    }
    native.pose(layers);
    return { ...cues, fade, coast, gait };
  };
}

export type Performance = ReturnType<ReturnType<typeof performance>>;
