import type { RunnerSnapshot, WorldSnapshot } from '@shared/index';
import { asMeters, asMps, asRadians } from '@shared/branded';
import { headingYawFromForward, type CompiledTrack } from '@sim/track-math';
import { interpolateSampleAtS, trackToWorldPos } from '@sim/track-sampling';
import { computeBlendedStrideMeta, SIM_DT } from '@sim/index';
import { serviceRoad } from './course-supports';

export type PresentedRunner = RunnerSnapshot & { readonly afterLineSec?: number };
export const PHOTO_SECONDS = 0.84;
export const FINISH_SECONDS = 3.85;

/** After the photo, only the render clock advances. Preserve all official ticks and ranks. */
export const createRunOut = (track: CompiledTrack) => {
  const runoff = serviceRoad(track);
  const advance = (r: RunnerSnapshot, race: WorldSnapshot, seconds: number): PresentedRunner => {
    const age = r.finishTick === null ? 0 : (race.tick - r.finishTick) * SIM_DT;
    const left = r.finishTick === null ? (1 - r.progress01) * race.totalLength : 0;
    if (r.finishTick === null && (seconds <= 0 || left > 100)) return r;
    const pace = Math.min(28, r.speed + 7.5 * age);
    const approachSec = Math.min(seconds, left / Math.max(0.01, pace));
    const coastSec = age + seconds - approachSec;
    const floor = Math.min(3.2, pace);
    const braking = Math.min(coastSec, (pace - floor) / 7.5);
    const speed = Math.max(floor, pace - 7.5 * coastSec);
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
      const current = Math.max(floor, r.speed - 7.5 * elapsed);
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
      stridePhase: asRadians(r.stridePhase + cycles * Math.PI * 2),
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
