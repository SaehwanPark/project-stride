import { MathUtils } from 'three';
import { fieldStride } from '@sim/isol-stride';
import type { AthleteFrame } from '../athlete-cue';

const { smoothstep } = MathUtils;

// Read the race clock and the pressure interval of the displayed foot. Seekable
// at a broadcast cut, including the first push and the service road after it.
export function racePace({ runner, cue, speed, phase, track }: AthleteFrame) {
  const gait = fieldStride(speed, runner.style, track.metric);
  const contact =
    (runner.runOut ? undefined : runner.lastContact?.stance) ??
    Math.min(0.16, 0.84 / gait.strideLen);
  const half = phase % 0.5;
  const cycle = (release: number) =>
    phase -
    half +
    (half <= contact
      ? (release * half) / contact
      : release + ((0.5 - release) * (half - contact)) / (0.5 - contact));
  const departure = phase < 0.5 ? Math.sqrt(0.5 * phase) : phase;
  const start = cue === 'launch' ? 1 - smoothstep(phase, 0.62, 0.84) : 0;
  const grid = Number(cue === 'grid');
  const idle = Number(cue === 'idle');
  const running = 1 - start - grid - idle;
  const velocity = track.metric.scale * speed;
  const lift = Math.max(0, runner.worldPos.y - runner.groundHeight);
  const flight = runner.locomotion.tag === 'airborne' ? smoothstep(lift, 0.004, 0.156) : 0;
  return { gait, velocity, cycle, start, grid, idle, departure, running, flight };
}

// Measure encounters in the road's actual local frame. This excludes a
// different path at the same station and the runners beyond the finish line.
export function neighbours(
  { runner: r, cue, field, track }: AthleteFrame,
  visit: (ahead: number, left: number, closingSpeed: number) => void,
) {
  if (cue !== 'run' || r.finishTick !== null) return;
  for (const other of field) {
    if (
      other.id === r.id ||
      other.branchId !== r.branchId ||
      other.lap !== r.lap ||
      other.finishTick !== null
    )
      continue;
    const x = other.worldPos.x - r.worldPos.x;
    const y = other.worldPos.y - r.worldPos.y;
    const z = other.worldPos.z - r.worldPos.z;
    const ahead = x * r.forward.x + y * r.forward.y + z * r.forward.z;
    const left = -(x * r.right.x + y * r.right.y + z * r.right.z);
    visit(ahead, left, (r.speed - other.speed) * track.metric.scale);
  }
}
