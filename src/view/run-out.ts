import type { RunnerSnapshot, WorldSnapshot } from '@shared/index';
import { asMeters, asMps, asRadians } from '@shared/branded';
import { headingYawFromForward, type CompiledTrack } from '@sim/track-math';
import { interpolateSampleAtS, trackToWorldPos } from '@sim/track-sampling';
import { computeBlendedStrideMeta, SIM_DT } from '@sim/index';

import { lead } from './athlete-stairs';
export type PresentedRunner = RunnerSnapshot & {
  readonly afterLineSec?: number;
  readonly runOut?: { readonly entryPace: number; readonly s: number };
};
const DECELERATION = 7.5;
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
  const step = phase % 0.5;
  // Midpoint distance in cycle coordinates, split the step as the
  // stride contracts. Evaluate the departing shoe at the sample's tempo.
  const backward = (meters: number) => {
    const speed = Math.min(
      roadPoint.entryPace,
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
  const road = track.serviceRoad.length && mark >= 0 ? track.serviceRoad : track.samples;
  const target = interpolateSampleAtS(road, mark < 0 ? track.totalLength + mark : mark);
  const left = phase < 0.5;
  return {
    contact: trackToWorldPos(target, r.d + (left ? -0.11 : 0.11)),
    up: target.up,
    forward: target.forward,
    foot: left ? 'left' : 'right',
    stance: Math.min(0.16, 0.84 / length),
    surface: target.surface,
  };
};

/** After the photo, only the render clock advances. Preserve all official ticks and ranks. */
export const createRunOut = (track: CompiledTrack) => {
  const runoff = track.serviceRoad;
  const advance = (r: RunnerSnapshot, race: WorldSnapshot, seconds: number): PresentedRunner => {
    const age = r.finishTick === null ? 0 : (race.tick - r.finishTick) * SIM_DT;
    const left = r.finishTick === null ? (1 - r.progress01) * race.totalLength : 0;
    if (r.finishTick === null && (seconds <= 0 || left > 100)) return r;
    const pace = Math.min(28, r.speed + DECELERATION * age);
    const approachSec = Math.min(seconds, left / Math.max(0.01, pace));
    const coastSec = age + seconds - approachSec;
    const floor = Math.min(3.2, pace);
    const braking = Math.min(coastSec, (pace - floor) / DECELERATION);
    const speed = Math.max(floor, pace - DECELERATION * coastSec);
    const distance = (braking * (pace + speed)) / 2 + floor * (coastSec - braking);
    const onCourse = left > approachSec * pace + 0.001;
    const road = onCourse || !runoff.length ? track.samples : runoff;
    if (!onCourse && !runoff.length && track.laps === 1) return r;
    const location = onCourse ? r.s + approachSec * pace : distance;
    const sample = interpolateSampleAtS(road, location);
    const worldPos = trackToWorldPos(sample, r.d);
    // Integrate cadence as the athlete slows. Re-evaluating the entire run-out
    // at the latest speed can make the trailing foot reverse.
    let cycles = 0;
    for (let i = 0; i < seconds; i += 1 / 30) {
      const dt = Math.min(seconds - i, 1 / 30);
      const elapsed = Math.max(0, i + dt / 2 - approachSec);
      const current = Math.max(floor, r.speed - DECELERATION * elapsed);
      cycles += dt * computeBlendedStrideMeta(current, r.style).cyclesPerSec;
    }
    return {
      ...r,
      worldPos,
      forward: sample.forward,
      right: sample.right,
      up: sample.up,
      headingYaw: headingYawFromForward(sample.forward),
      groundHeight: asMeters(worldPos.y),
      speed: asMps(speed),
      lateralVel: asMps(0),
      stridePhase: asRadians(r.stridePhase + cycles * Math.PI * 2),
      runOut: onCourse ? undefined : { entryPace: pace, s: location },
      afterLineSec: onCourse ? undefined : coastSec,
      breathCount: r.breathCount + seconds * 1.7,
      lastContact: undefined,
      locomotion: { tag: 'cruising' },
      aero: { tag: 'clean_air' },
    };
  };
  return (race: WorldSnapshot, seconds: number): WorldSnapshot => {
    if (!seconds && !race.runners.some((r) => r.finishTick !== null)) return race;
    return {
      ...race,
      elapsedSec: race.elapsedSec + seconds,
      runners: race.runners.map((r) => advance(r, race, seconds)),
    };
  };
};
