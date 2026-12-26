import { MAIN_BRANCH_ID } from '@shared/branded';
import { SIM_DT } from '../constants';
import type { CompiledTrack } from '../track-math';
import { limit, predict, project, type Path } from './passing-path';

type Crossing = { branch: Path; main: Path; lead: number; distance: number };

// At a fork two athletes can enter on opposite sides from their eventual
// routes. Let their strides stagger only until the two surfaces separate.
function crossings(paths: Path[], track: CompiledTrack) {
  const conflicts: Crossing[] = [];
  for (const branch of paths) {
    const a = branch.r;
    const route = track.branches.get(a.branchId);
    if (!route || a.s > 32) continue;
    for (const main of paths) {
      const b = main.r;
      if (b.branchId !== MAIN_BRANCH_ID || Math.abs(b.s - route.forkS - a.s) > 6) continue;
      const lateral = project(b, a, b.worldPos, a.worldPos, 'right') * route.side;
      const front = project(b, a, b.worldPos, a.worldPos, 'forward');
      if (lateral > 1.2 || Math.abs(front) > 3.65) continue;
      const speed = a.speed - b.speed;
      const lead = Math.sign(front + limit(speed * 0.31, 1.16)) || 1;
      const space = 2.48 - lead * (front + limit(speed * 0.13, 0.48));
      if (space > 0) conflicts.push({ branch, main, lead, distance: lead * space });
    }
  }
  return conflicts;
}

function stagger({ branch, main, lead, distance }: Crossing) {
  const delta = distance + branch.offset - main.offset - branch.target + main.target;
  if (delta * lead <= 0) return;
  const share = main.r.isPlayer ? 1 : branch.r.isPlayer ? 0 : 0.69;
  branch.target = limit(branch.target + share * delta, 1.82);
  main.target = limit(main.target - (1 - share) * delta, 1.82);
}

// Bring the offsets together *before* an official pass on the same lane.
// No timing point, player progress or route decision uses this correction.
function preserveOrder(a: Path, b: Path) {
  if (a.r.branchId !== b.r.branchId) return;
  const gap = a.r.s - b.r.s;
  const closing = Math.min(0, (a.r.speed - b.r.speed) * Math.sign(gap));
  const room = Math.max(0, (Math.abs(gap) + 0.34 * closing - 0.12) * 0.71);
  const diff = a.next - b.next;
  const excess = diff - limit(diff, room);
  if (!excess) return;
  const share = b.r.isPlayer ? 1 : a.r.isPlayer ? 0 : b.target ? 1 : a.target ? 0 : 0.5;
  a.next -= share * excess;
  b.next += (1 - share) * excess;
}

function resample(path: Path, track: CompiledTrack) {
  path.next = path.offset + limit(path.next - path.offset, 4.56 * SIM_DT);
  if (Math.abs(path.next) < 0.0001) path.next = 0;
  for (const sample of path.samples) {
    const offset =
      sample.time === SIM_DT
        ? path.next
        : path.offset + limit(path.target - path.offset, 4.3 * sample.time);
    if (offset) {
      const time = sample.time + offset / Math.max(1, path.r.speed);
      sample.road = predict(track, path.r, time, sample.x);
    }
  }
}

export function staggerAtFork(paths: Path[], track: CompiledTrack) {
  const conflicts = crossings(paths, track);
  if (!conflicts.length && !paths.some((p) => p.offset || p.r.avoidance?.drift)) return;
  for (let k = 0; k < 3; k++) for (const meeting of conflicts) stagger(meeting);
  for (const p of paths) {
    const drift = p.r.avoidance?.drift ?? 0;
    const goal = limit((p.target - p.offset) * (p.target ? 7.8 : 3.64), p.target ? 4.33 : 2.15);
    p.next = p.offset + (drift + limit(goal - drift, 32 * SIM_DT)) * SIM_DT;
  }
  for (let k = 0; k < 4; k++) {
    for (const [i, a] of paths.entries())
      for (let j = i + 1; j < paths.length; j++) preserveOrder(a, paths[j]!);
  }
  for (const p of paths) resample(p, track);
}
