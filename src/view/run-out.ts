import {
  clampRatio01,
  type RunnerSnapshot,
  type StrideLoad,
  type WorldSnapshot,
} from '@shared/index';
import { fieldStride, footprint, isolStride, stepHeading, treadForward } from '@sim/isol-stride';
import { asMeters, asMps, asRadians } from '@shared/branded';
import { headingYawFromForward, type CompiledTrack } from '@sim/track-math';
import { interpolateSampleAtS, trackToWorldPos } from '@sim/track-sampling';
import { SIM_DT } from '@sim/index';

import { lead } from '@sim/physics/foot-placement';
import { acrossAt, coastPaths, distanceAt, speedAt, type CoastPath } from './finish-spacing';

export type PresentedRunner = RunnerSnapshot & {
  readonly afterLineSec?: number;
  readonly runOut?: { readonly s: number; readonly path: CoastPath };
};

export const PHOTO_SECONDS = 0.84;
export const FINISH_SECONDS = 3.85;

export type Support = Pick<
  NonNullable<RunnerSnapshot['lastContact']>,
  'contact' | 'forward' | 'up' | 'stance' | 'surface' | 'foot'
>;

// A runner in front of the lens may already be on the service road.
// Derive the catch and release from that runner's own time past the line.
// This leaves a planted step across the photo and a few gathering strides
// before the face and arms settle into the result take.
function afterLine(path: CoastPath, age: number): StrideLoad | undefined {
  const old = path.runner.strideLoad;
  if (!path.runner.isPlayer || age <= 0) return old;
  const ease = (t: number) => {
    const x = clampRatio01(t);
    return x * x * (3 - 2 * x);
  };
  const carry = 1 - ease(age / 0.41);
  const remaining = Math.max(0, path.pace - 3.2) / path.metric.deceleration - age;
  const brake = ease((age - 0.044) / 0.38) * ease(remaining / 0.56);
  return {
    shelter: clampRatio01((old?.shelter ?? 0) * carry),
    spurt: clampRatio01((old?.spurt ?? 0) * carry),
    accelerate: clampRatio01((old?.accelerate ?? 0) * (1 - ease(age / 0.23))),
    brake: clampRatio01(Math.max(brake, (old?.brake ?? 0) * carry)),
    ...(old?.brakePosture === undefined
      ? {}
      : { brakePosture: clampRatio01(Math.max(brake, old.brakePosture * carry)) }),
    fatigue: clampRatio01((old?.fatigue ?? 0) * (1 - ease(age / 1.92))),
  };
}

const strideAt = (path: CoastPath, t: number) =>
  path.runner.isPlayer
    ? isolStride(speedAt(path, t), path.runner.style, afterLine(path, t), path.metric)
    : fieldStride(speedAt(path, t), path.runner.style, path.metric);

// A post-race step is visual only. It must never emit a gameplay event.
export const coastStep = (
  track: CompiledTrack,
  r: PresentedRunner,
  phase: number,
  length: number,
): Support | undefined => {
  const roadPoint = r.runOut;
  if (!roadPoint) return;
  // The photo can fall inside a planted step. Keep its original contact
  // until the next half-cycle, including any timing-line overshoot.
  const last = roadPoint.path.runner.lastContact;
  const half = Math.floor(r.stridePhase / Math.PI);
  if (last && half === last.cycle * 2 + (last.foot === 'right' ? 1 : 0)) return last;
  const step = phase % 0.5;
  if (r.isPlayer) {
    // Integrate back to the last strike in the same changing clock as
    // cyclesAt. Never drag an old stamp along with the easing torso.
    const path = roadPoint.path;
    const age = r.afterLineSec ?? roadPoint.s / Math.max(path.pace, 0.1);
    let at = age;
    for (let i = 0; i < 4; i++) {
      const h = step / 4;
      const rate = Math.max(0.1, strideAt(path, at).cyclesPerSec);
      at -= h / Math.max(0.1, strideAt(path, at - h / (2 * rate)).cyclesPerSec);
    }
    const strike = isolStride(speedAt(path, at), r.style, afterLine(path, at), path.metric);
    const mark = distanceAt(path, at);
    const left = phase < 0.5;
    const speed = speedAt(path, at);
    const turn = stepHeading(speed, coastVelocity(path, mark, speed), r.stridePhase, path.metric);
    const pad = footprint(strike.lead, left ? -strike.width : strike.width, turn);
    const target = roadAt(track, mark + pad.advance);
    return {
      contact: trackToWorldPos(target, acrossAt(path, mark) + pad.across),
      up: target.up,
      forward: treadForward(target, turn),
      foot: left ? 'left' : 'right',
      stance: strike.stance * (path.metric.kind === 'metre' ? 1 : turn.cos),
      surface: target.surface,
    };
  }
  // Midpoint distance in cycle coordinates, split the step as the
  // stride contracts. Evaluate the departing shoe at the sample's tempo.
  const backward = (meters: number) => {
    const speed = Math.min(
      roadPoint.path.pace,
      Math.sqrt(r.speed * r.speed + 2 * roadPoint.path.metric.deceleration * meters),
    );
    return fieldStride(speed, r.style, track.metric).strideLen;
  };
  let back = 0;
  for (let i = 0; i < 4; i++) {
    const h = step * 0.25;
    back += h * backward(back + backward(back) * h * 0.5);
  }
  const mark = roadPoint.s + lead(backward(back)) - back;
  const target = roadAt(track, mark);
  const left = phase < 0.5;
  return {
    contact: trackToWorldPos(
      target,
      acrossAt(roadPoint.path, roadPoint.s - back) + (left ? -0.11 : 0.11),
    ),
    up: target.up,
    forward: target.forward,
    foot: left ? 'left' : 'right',
    stance: Math.min(0.16, 0.84 / length),
    surface: target.surface,
  };
};

const roadAt = (track: CompiledTrack, s: number) => {
  const service = track.serviceRoad;
  const length = service.at(-1)?.s ?? 0;
  if (s < 0) return interpolateSampleAtS(track.samples, track.totalLength + s);
  if (s < length) return interpolateSampleAtS(service, s);
  return interpolateSampleAtS(track.samples, s - length, track.totalLength);
};

// Integrate cadence over the deceleration. Applying the newest speed to
// the whole run-out can reverse the trailing shoe during a replay.
function cyclesAt(path: CoastPath, age: number) {
  const rate = (t: number) => strideAt(path, t).cyclesPerSec;
  if (age <= 0) return age * rate(0);
  const cool = Math.min(age, Math.max(0, (path.pace - 3.2) / path.metric.deceleration));
  let total = 0;
  for (let t = 0; t < cool; t += SIM_DT) {
    const step = Math.min(cool - t, SIM_DT);
    total += step * rate(t + step * 0.5);
  }
  return total + (age - cool) * rate(cool);
}

const coastVelocity = (path: CoastPath, s: number, speed: number) =>
  (acrossAt(path, s + speed * SIM_DT) - acrossAt(path, s)) / SIM_DT;

function advance(
  track: CompiledTrack,
  path: CoastPath,
  race: WorldSnapshot,
  seconds: number,
): PresentedRunner {
  const r = path.runner;
  const age = race.elapsedSec + seconds - path.at;
  if (age < 0 && seconds <= 0) return r;
  const s = distanceAt(path, age);
  if (s >= 0 && !track.serviceRoad.length && track.laps === 1) return r;
  const sample = roadAt(track, s);
  const d = acrossAt(path, s);
  const worldPos = trackToWorldPos(sample, d);
  const speed = speedAt(path, age);
  return {
    ...r,
    d: asMeters(d),
    worldPos,
    forward: sample.forward,
    right: sample.right,
    up: sample.up,
    headingYaw: headingYawFromForward(sample.forward),
    groundHeight: asMeters(worldPos.y),
    speed: asMps(speed),
    lateralVel: asMps(coastVelocity(path, s, speed)),
    stridePhase: asRadians(path.phase + 2 * Math.PI * cyclesAt(path, age)),
    runOut: { s, path },
    strideLoad: afterLine(path, age),
    afterLineSec: s < 0 ? undefined : Math.max(0, age),
    breathCount: r.breathCount + seconds * 1.7,
    lastContact: undefined,
    treadGoal: undefined,
    locomotion: { tag: 'cruising' },
    aero: { tag: 'clean_air' },
  };
}

/** After the photo, only the render clock advances. Keep all official ticks and ranks. */
export const createRunOut = (track: CompiledTrack) => {
  const rail = track.samples.at(-1)!.width * 0.5 - 0.54;
  return (race: WorldSnapshot, seconds: number): WorldSnapshot => {
    if (!seconds && !race.runners.some((r) => r.finishTick !== null)) return race;
    const paths = coastPaths(race, seconds, rail);
    const runners = new Map(paths.map((p) => [p.runner.id, advance(track, p, race, seconds)]));
    return {
      ...race,
      elapsedSec: race.elapsedSec + seconds,
      runners: race.runners.map((r) => runners.get(r.id) ?? r),
    };
  };
};
