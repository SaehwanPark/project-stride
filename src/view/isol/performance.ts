import * as THREE from 'three';
import { SLINGSHOT_TICKS } from '@shared/index';
import { straightStride } from '@sim/straight';
import { isolStride, startTime, steps } from '@sim/isol-stride';
import { launchSeconds, type AthleteFrame } from '../athlete-cue';
import { attention } from './attention';
import { readDrive } from './drive';
import { sampler, type Layer } from './sampler';
import type { Take } from './slot';

const { smoothstep, clamp } = THREE.MathUtils;
type Gait = 'Piston' | 'Drive' | 'Sprint' | 'Race';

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
  const load = r.strideLoad;
  const drive = readDrive(r, frame.time);
  const release = drive?.extension ?? 0;
  const tired = load?.fatigue ?? r.recovery;
  const corner = smoothstep(Math.abs(lean), 0.014, 0.37);
  const tuck = Math.max(load?.shelter ?? 0, drive?.compression ?? 0);
  const last = load?.spurt ?? 0;
  const acceleration = (load?.accelerate ?? 0) * (1 - tired);
  // The garage cycles the full pass gesture. In a race that gesture
  // belongs to a close burst. Ordinary looks use attention(frame).
  const beat = (frame.time - 3) % 6.45;
  const pass =
    frame.showcase && frame.cue === 'run' && !frame.reduced
      ? smoothstep(beat, 0.09, 0.54) * (1 - smoothstep(beat, 2.23, 2.95))
      : glance(frame) * (1 - 0.53 * corner);
  return { corner, pass, tired, tuck, release, last, acceleration, attention: attention(frame) };
}

// The two legs have independent recovery arcs. Retiming an entire half
// cycle at each impact used to reverse the speed of both hands and the
// free knee at the other foot's release. Keep the arm stroke on the beat.
function supportPhase(p: number, support: number, span: number) {
  return p < support
    ? (span * p) / support
    : p + (span - support) * (1 - smoothstep(p, support, 0.5));
}

// Start continues on the Piston clock after the first right strike.
// At 6 m/s the toe must roll sooner than in that source take. Warp
// only the loaded leg, leaving the first push and arm clock intact.
function starting(launch: number, phase: number, support: number, measured: boolean) {
  const seconds = launchSeconds + launch;
  if (!measured || launch < startTime(0.5)) return { seconds };
  const { hz, support: span } = steps.Piston;
  const leg = (p: number) => seconds + (supportPhase(p, support, span) - p) / hz;
  return { seconds, legs: { leftLeg: leg(phase), rightLeg: leg((phase + 0.5) % 1) } };
}

function clock(phase: number, support: number, name: Gait, length: number) {
  const span = steps[name === 'Race' ? 'Straight' : name].support;
  const leg = (offset: number) => {
    const p = (phase + offset) % 1;
    // Settle back on the common clock by the opposite footfall.
    // A new stamp can change support at precisely that boundary.
    const mapped = supportPhase(p, support, span);
    return length * ((mapped + offset) % 1);
  };
  return { seconds: length * phase, legs: { leftLeg: leg(0), rightLeg: leg(0.5) } };
}

// The Tired action shares the Piston contact phase. Let the supporting
// knee and belt yield before the upper body, then the head and loose ends.
function fatigue(tired: number, time: ReturnType<typeof clock>): Layer {
  return {
    name: 'Tired',
    reference: 'Piston',
    ...time,
    weight: 1,
    regions: {
      lower: smoothstep(tired, 0, 0.85),
      leftLeg: smoothstep(tired, 0, 0.85),
      rightLeg: smoothstep(tired, 0, 0.85),
      torso: smoothstep(tired, 0.05, 0.9),
      upper: smoothstep(tired, 0.11, 0.93),
      head: smoothstep(tired, 0.23, 0.96),
      loose: smoothstep(tired, 0.27, 1),
    },
  };
}

export function performance(root: THREE.Group, clips: readonly THREE.AnimationClip[]) {
  const native = sampler(root, clips);
  const layers: Layer[] = [];
  return (frame: AthleteFrame) => {
    layers.length = 0;
    const { cue, time, runner: r, phase } = frame;
    const gait = frame.flyingStraight
      ? straightStride
      : isolStride(frame.speed, r.style, r.strideLoad, frame.track.metric);
    const event = r.lastContact;
    const support =
      event && event.pushOff !== 'start' && event.foot === (phase < 0.5 ? 'left' : 'right')
        ? THREE.MathUtils.lerp(event.stance, gait.stance, smoothstep(phase % 0.5, 0.3, 0.47))
        : gait.stance;
    const age = r.afterLineSec;
    const coast = age === undefined ? 0 : smoothstep(age, 0.21, 1.32);
    const launch = startTime(r.stridePhase / (2 * Math.PI));
    const fade = cue === 'launch' ? smoothstep(launch, 0.79, 1.29) : Number(cue === 'run');
    const timing = (name: Gait) => clock(phase, support, name, native.length(name));
    const cues = raceCues(frame);
    if (frame.flyingStraight) {
      layers.push({ name: 'Straight', seconds: phase * native.length('Straight'), weight: 1 });
    } else if (cue === 'idle') {
      layers.push({
        name: 'Ready',
        seconds: THREE.MathUtils.euclideanModulo(time - 3, native.length('Ready')),
        weight: 1,
      });
    } else if (cue === 'grid') {
      layers.push({ name: 'Start', seconds: clamp(time, 0, launchSeconds), weight: 1 });
    } else {
      if (gait.jog > 0) layers.push({ name: 'Piston', ...timing('Piston'), weight: 1 });
      if (gait.runDrive > 0)
        layers.push({
          name: 'Drive',
          ...timing('Drive'),
          weight: gait.runDrive / (gait.jog + gait.runDrive),
        });
      if (gait.fullSprint > 0) {
        const name = frame.track.metric.kind === 'metre' ? 'Race' : 'Sprint';
        layers.push({ name, ...timing(name), weight: gait.fullSprint });
      }
      if (fade < 1) {
        const start = starting(launch, phase, support, frame.track.metric.kind === 'metre');
        layers.push({ name: 'Start', ...start, weight: 1 - fade });
      }

      const delta = (name: Take, reference: Gait, strength: number, lower = 1) => {
        const weight = strength * fade * (1 - coast);
        if (weight > 0.00001) layers.push({ name, reference, ...timing(reference), weight, lower });
      };
      const { corner, tuck, pass, release, last, tired } = cues;
      const free = 1 - Math.abs(pass);
      const contest =
        cues.attention.contest * (1 - tired) * free * (1 - coast) * fade * (1 - 0.57 * corner);
      const slack = tired * fade * (1 - coast);
      if (slack > 0) layers.push(fatigue(slack, timing('Piston')));
      delta(frame.lean > 0 ? 'CornerR' : 'CornerL', 'Drive', corner);
      delta('Tuck', 'Drive', tuck * (1 - 0.38 * corner) * free * (1 - tired));
      delta('Release', 'Sprint', release * (1 - 0.42 * corner) * free);
      delta('Last', 'Sprint', last * free);
      if (frame.showcase && pass > 0) {
        // Preview the complete keyed look on its original arm and knee arc.
        layers.push({ name: 'PassR', ...timing('Drive'), weight: pass });
      } else {
        delta(pass > 0 ? 'PassR' : 'PassL', 'Drive', Math.abs(pass), gait.runDrive);
      }
      if (Math.abs(contest) > 0.00001) {
        // The head follows attention's earlier release. Use the pressure
        // and arm arc of the pass without forcing a second look at the rival.
        layers.push({
          name: contest > 0 ? 'PassR' : 'PassL',
          reference: 'Drive',
          ...timing('Drive'),
          weight: Math.abs(contest),
          regions: { head: 0, torso: 0.81, loose: 0.73 },
        });
      }
      // The catch stride remains active underneath the later reaction.
      // Never replay the unscaled legs of a fixed-duration celebration.
      if (gait.braking > 0) {
        // The chest checks the stride before the forearms and fingers
        // relax. Preserve the original arc as the braking demand fades.
        const easeOff = smoothstep(gait.braking, 0.19, 0.88);
        layers.push({
          name: 'Brake',
          reference: 'Drive',
          ...timing('Drive'),
          weight: gait.braking * fade * (1 - 0.52 * tired),
          regions: { upper: 0.37 + 0.63 * easeOff, head: 0.5 + 0.5 * easeOff },
        });
      }
      if (age !== undefined && coast > 0) {
        const name = r.rank === 1 ? 'Cheer' : 'Coast';
        layers.push({
          name,
          seconds: Math.min(age, native.length(name)),
          weight: 1,
          lower: 0,
          regions: {
            torso: coast,
            upper: smoothstep(age, 0.34, 1.38),
            head: smoothstep(age, 0.38, 1.58),
            loose: smoothstep(age, 0.52, 1.79),
          },
        });
      }
    }
    native.pose(layers);
    return { ...cues, fade, coast, gait, support };
  };
}

export type Performance = ReturnType<ReturnType<typeof performance>>;
