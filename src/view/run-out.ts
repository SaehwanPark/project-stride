import type { RunnerSnapshot, WorldSnapshot } from '@shared/index';
import { asMeters, asMps, asRadians } from '@shared/branded';
import { headingYawFromForward, type CompiledTrack } from '@sim/track-math';
import { interpolateSampleAtS, trackToWorldPos } from '@sim/track-sampling';
import { computeBlendedStrideMeta, SIM_DT } from '@sim/index';

import { lead } from '@sim/physics/foot-placement';
import {
  acrossAt,
  coastPaths,
  DECELERATION,
  distanceAt,
  speedAt,
  type CoastPath,
} from './finish-spacing';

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
  // Midpoint distance in cycle coordinates, split the step as the
  // stride contracts. Evaluate the departing shoe at the sample's tempo.
  const backward = (meters: number) => {
    const speed = Math.min(
      roadPoint.path.pace,
      Math.sqrt(r.speed * r.speed + 2 * DECELERATION * meters),
    );
    return computeBlendedStrideMeta(speed, r.style).strideLen;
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
  const rate = (t: number) =>
    computeBlendedStrideMeta(speedAt(path, t), path.runner.style).cyclesPerSec;
  if (age <= 0) return age * rate(0);
  const cool = Math.min(age, Math.max(0, (path.pace - 3.2) / DECELERATION));
  let total = 0;
  for (let t = 0; t < cool; t += SIM_DT) {
    const step = Math.min(cool - t, SIM_DT);
    total += step * rate(t + step * 0.5);
  }
  return total + (age - cool) * rate(cool);
}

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
    lateralVel: asMps((acrossAt(path, s + speed * SIM_DT) - d) / SIM_DT),
    stridePhase: asRadians(path.phase + 2 * Math.PI * cyclesAt(path, age)),
    runOut: { s, path },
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
