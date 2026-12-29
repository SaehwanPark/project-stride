import { asMeters, asMps, type Meters, type RunnerId } from '@shared/branded';
import { SIM_DT } from '../constants';
import type { OccupiedLine, RunnerState } from '../state';
import type { CompiledTrack } from '../track-math';
import { staggerAtFork } from './fork-stride';
import {
  across,
  along,
  clamp,
  HORIZONS,
  limit,
  NEXT,
  planPath,
  SUPPORT,
  type Path,
} from './passing-path';

export type PassingLine =
  | { readonly tag: 'yield'; readonly line: OccupiedLine; readonly correction: number }
  | { readonly tag: 'blocked'; readonly side: -1 | 1; readonly end: Meters };

interface Clearance {
  readonly gap: number;
  readonly side: number;
}

interface Pair {
  readonly a: Path;
  readonly b: Path;
  readonly gaps: readonly (Clearance | null)[];
}

// A trailing sole takes longer to clear than the shoulder. Smooth the
// transition so a runner can slot back in without snapping across a heel.
function overlap(distance: number) {
  const t = clamp((Math.abs(distance) - 0.83) / 1.26, 0, 1);
  return 1 - t * t * (3 - 2 * t);
}

function pair(a: Path, b: Path): Pair {
  const here = a.samples[NEXT]!.road;
  const there = b.samples[NEXT]!.road;
  const lateral = b.d - a.d + across(here, there);
  const ahead = along(here, there, a.d, b.d);
  const side = Math.sign(lateral) || 1;
  const wake = a.r.aero;
  const pass =
    a.r.isPlayer && wake.tag === 'slingshot_burst' && wake.targetId === b.r.id && ahead > 1.4
      ? -wake.side
      : 0;
  const drift = side * a.velocity;
  const rail =
    a.r.isPlayer &&
    Math.abs(ahead) > 1.47 &&
    Math.abs(lateral) < Math.max(1.2, drift * 0.64) &&
    a.d * side + Math.max(0, drift * 0.92) > a.edge - 1.16;
  const preferred = pass || (rail ? -side : side);
  const crossing =
    a.r.branchId !== b.r.branchId && (a.target || b.target) && Math.abs(ahead) > 1.74;
  const free = Math.abs(ahead) > 1.85 && Math.abs(lateral) < 0.74 && !pass && !rail;
  const space = 1.13 + 0.47 * Math.abs(b.r.leanAngle - a.r.leanAngle);
  const gaps = a.samples.map((point, i) => {
    const other = b.samples[i]!;
    const z = along(point.road, other.road, point.x, other.x);
    const scale = (pass || rail) && Math.abs(z) < 4.34 ? 1 : overlap(z);
    if (!scale || Math.abs(point.road.position.y - other.road.position.y) > 2.05) return null;
    const separation = (space - (i === NEXT ? 0.195 : 0.018)) * scale;
    const bend = across(point.road, other.road);
    const orientation =
      crossing || free ? Math.sign(bend + other.x - point.x) || preferred : preferred;
    return { gap: separation - bend * orientation, side: orientation };
  });
  return { a, b, gaps };
}

function approach(p: Path, i: number) {
  const point = p.samples[i]!;
  const { time } = point;
  if (p.r.isPlayer) {
    point.low = Math.min(p.d, point.x);
    point.high = Math.max(p.d, point.x);
    return;
  }
  const far = p.samples[i - 1];
  if (far) {
    const course = (far.x - p.d) / far.time;
    const desired = p.velocity + limit(course - p.velocity, time * 48);
    const speed = i === NEXT ? desired : desired * 0.67 + (0.33 * (point.x - p.d)) / time;
    point.x = clamp(p.d + time * speed, point.low, point.high);
  }
  const maxChange = (i === NEXT ? 123 : 75) * time;
  point.low = clamp(p.d + (p.velocity - maxChange) * time, point.low, point.high);
  point.high = clamp(p.d + (p.velocity + maxChange) * time, point.low, point.high);
  point.x = clamp(point.x, point.low, point.high);
  const braking = Math.sqrt(73 * Math.max(0, point.half - Math.abs(p.d) - 0.065)) * time;
  if (p.d > 0 && p.d + braking < point.high) point.high = Math.max(point.low, p.d + braking);
  if (p.d < 0 && p.d - braking > point.low) point.low = Math.min(point.high, p.d - braking);
  point.x = clamp(point.x, point.low, point.high);
}

function separate({ a, b, gaps }: Pair, i: number) {
  const clearance = gaps[i];
  if (!clearance) return;
  const first = a.samples[i]!;
  const second = b.samples[i]!;
  const { side, gap } = clearance;
  const lack = gap - side * (second.x - first.x);
  if (lack <= 0) return;
  const available = side > 0 ? second.high - second.x : second.x - second.low;
  const back = side > 0 ? first.x - first.low : first.high - first.x;
  const share = Math.min(available, Math.max(a.r.isPlayer ? lack : lack * 0.5, lack - back));
  second.x += side * share;
  if (!a.r.isPlayer) first.x -= side * Math.min(lack - share, back);
}

// Only trim the component of an actual steering input that would enter
// another body. A pinned group cannot drag the player along the rail.
function protectSteering({ a, b, gaps }: Pair) {
  const now = gaps[NEXT];
  if (!a.r.isPlayer || !now || (Math.abs(a.velocity) < 0.28 && Math.abs(a.r.steerSmoothed) < 0.1))
    return;
  const player = a.samples[NEXT]!;
  const rival = b.samples[NEXT]!;
  const { gap, side } = now;
  let room = Math.max(0, side * (rival.x - a.d) - gap + 0.132);
  const future = gaps[SUPPORT];
  if (
    future?.side === side &&
    side * a.d > a.edge - 3.84 &&
    side * (b.d - a.d) < 1.46 &&
    side * (player.x - a.d) > 0
  ) {
    const next = b.samples[SUPPORT]!;
    const space = Math.max(0, side * (next.x - a.d) - future.gap + 0.06);
    room = Math.min(room, (SIM_DT * space) / next.time);
  }
  if (side * (player.x - a.d) > room) player.x = a.d + side * room;
}

function occupied(p: Path): PassingLine | undefined {
  const { x, request } = p.samples[NEXT]!;
  if (p.r.isPlayer) {
    if (x < request - 0.00001) return { tag: 'blocked', side: 1, end: asMeters(Math.max(p.d, x)) };
    if (x > request + 0.00001) return { tag: 'blocked', side: -1, end: asMeters(Math.min(p.d, x)) };
    return;
  }
  return {
    tag: 'yield',
    correction: x - request,
    line: {
      d: asMeters(x),
      velocity: asMps((x - p.d) / SIM_DT),
      offset: asMeters(p.next),
      drift: asMps((p.next - p.offset) / SIM_DT),
    },
  };
}

/** Compute once for the whole previous tick, before advancing any runner. */
export function formation(field: readonly RunnerState[], track: CompiledTrack) {
  const result = new Map<RunnerId, PassingLine>();
  const active = field.filter((r) => r.finishTick === null);
  if (active.length < 2 && !active[0]?.avoidance) return result;
  const paths = active.map((r) => planPath(track, r));
  // In the metre race a runner actually pays for a change of line. Do not
  // add a second, cosmetic longitudinal displacement around a junction.
  if (track.metric.kind === 'tour') staggerAtFork(paths, track);
  const pairs: Pair[] = [];
  for (const [i, a] of paths.entries()) {
    for (let j = i + 1; j < paths.length; j++) {
      const b = paths[j]!;
      const dx = b.r.worldPos.x - a.r.worldPos.x;
      const dz = b.r.worldPos.z - a.r.worldPos.z;
      if (dx * dx + dz * dz < 365) pairs.push(b.r.isPlayer ? pair(b, a) : pair(a, b));
    }
  }
  for (let i = 0; i < HORIZONS.length; i++) {
    for (const path of paths) approach(path, i);
    const sweeps = i === NEXT ? 9 : 6;
    for (let k = 0; k < sweeps; k++) for (const near of pairs) separate(near, i);
  }
  for (const near of pairs) protectSteering(near);
  for (const path of paths) {
    const lane = occupied(path);
    if (lane) result.set(path.r.id, lane);
  }
  return result;
}
