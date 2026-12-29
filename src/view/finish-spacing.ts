import { raceMetric, type RaceMetric } from '@sim/course-scale';
import { fieldStride, isolStride } from '@sim/isol-stride';
import type { RunnerSnapshot, WorldSnapshot } from '@shared/index';
import { SIM_DT } from '@sim/index';

export interface CoastPath {
  readonly metric: RaceMetric;
  readonly runner: RunnerSnapshot;
  readonly at: number;
  readonly pace: number;
  readonly phase: number;
  readonly earliest: number;
  readonly start: number;
  readonly span: number;
  readonly offset: number;
}

const floor = (path: CoastPath) => Math.min(3.2, path.pace);

export const speedAt = (path: CoastPath, age: number) =>
  Math.max(floor(path), path.pace - path.metric.deceleration * Math.max(0, age));

export function distanceAt(path: CoastPath, age: number) {
  // Negative distance is the approach of a rival still behind the photo.
  if (age < 0) return age * path.pace;
  const braking = Math.min(age, (path.pace - floor(path)) / path.metric.deceleration);
  return 0.5 * braking * (path.pace + speedAt(path, age)) + floor(path) * (age - braking);
}

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export const acrossAt = (path: CoastPath, distance: number) =>
  path.runner.d + path.offset * ease((distance - path.start) / path.span);

function entryFor(runner: RunnerSnapshot, race: WorldSnapshot): CoastPath {
  const metric = raceMetric(race.stageId);
  const pace = runner.finishEntry?.pace ?? runner.speed;
  const left = (1 - runner.progress01) * race.totalLength;
  const approach = left / Math.max(0.1, pace);
  const at = runner.finishTick === null ? race.elapsedSec + approach : runner.finishTick * SIM_DT;
  const phase =
    runner.finishEntry?.stridePhase ??
    runner.stridePhase +
      2 *
        Math.PI *
        approach *
        (runner.isPlayer
          ? isolStride(pace, runner.style, runner.strideLoad, metric)
          : fieldStride(pace, runner.style, metric)
        ).cyclesPerSec;
  const earliest = runner.finishTick === null ? -left : 0;
  return { metric, runner, at, pace, phase, earliest, offset: 0, start: 0, span: 1 };
}

interface Neighbour {
  readonly at: number;
  readonly x: number;
  readonly width: number;
}

// Sample the whole braking interval, including the projected approach once
// the official clock stops. After this interval both athletes jog at 3.2 m/s.
function neighbours(path: CoastPath, earlier: CoastPath[]) {
  const start = path.earliest / Math.max(0.1, path.pace);
  const marks: Neighbour[] = [];
  for (const other of earlier) {
    const lag = path.at - other.at;
    for (let i = 0; i <= 200; i++) {
      const age = start + (i * (4.8 - start)) / 200;
      const at = distanceAt(path, age);
      const ahead = distanceAt(other, lag + age);
      const gap = Math.abs(ahead - at) * path.metric.scale;
      if (gap > 2.35) continue;
      const width = 1.215 * Math.sqrt(1 - (gap / 2.35) ** 2);
      marks.push({ at, x: acrossAt(other, ahead), width });
    }
  }
  return marks.sort((a, b) => a.at - b.at);
}

// Try the current lane first, then one shoe width farther on either side.
// Score every point along the change, not just the destination.
function selectPath(path: CoastPath, marks: Neighbour[], rail: number) {
  if (!marks.length) return path;
  const clearBy = marks[0]!.at;
  let best = path;
  let score = Infinity;
  for (let k = 0; k <= 60; k++) {
    const offset = (k % 2 === 0 ? -1 : 1) * Math.ceil(k * 0.5) * 0.124;
    if (Math.abs(path.runner.d + offset) > rail) continue;
    const span = Math.max(3.75, path.pace * 0.198 * Math.abs(offset));
    const start = Math.max(path.earliest, clearBy - span - 1.24);
    let penalty = Math.abs(offset);
    for (const mark of marks) {
      const gap = Math.abs(mark.x - path.runner.d - offset * ease((mark.at - start) / span));
      penalty += Math.min(1, Math.max(0, mark.width - gap)) ** 3 * 320;
      if (penalty > score) break;
    }
    if (penalty < score) {
      best = { ...path, offset, span, start };
      score = penalty;
    }
    if (score <= Math.abs(offset)) break;
  }
  return best;
}

export function coastPaths(race: WorldSnapshot, seconds: number, rail: number) {
  const entries = race.runners
    .filter(
      (r) => r.finishTick !== null || (seconds > 0 && (1 - r.progress01) * race.totalLength <= 100),
    )
    .map((r) => entryFor(r, race))
    .sort((a, b) => a.at - b.at || a.runner.rank - b.runner.rank);
  // No later arrival can change an earlier athlete's path. Rebuild from
  // immutable crossing data so cuts and replay seeks need no saved history.
  const paths: CoastPath[] = [];
  for (const entry of entries) paths.push(selectPath(entry, neighbours(entry, paths), rail));
  return paths;
}
