import { asRadians, type InputFrame, type TuningLoadout } from '@shared/index';
import { SIM_DT } from '@sim/constants';
import { savedKit } from './saved-kit';

interface Change {
  readonly start: number;
  readonly input: InputFrame;
}

export interface RecordedRun {
  readonly version: 1;
  readonly seed: number;
  readonly kit: TuningLoadout;
  readonly changes: readonly Change[];
}

function matches(a: InputFrame, b: InputFrame) {
  return (
    a.steer === b.steer &&
    a.throttle === b.throttle &&
    a.brake === b.brake &&
    a.spurt === b.spurt &&
    a.leanOrDraft === b.leanOrDraft &&
    a.lookYaw === b.lookYaw
  );
}

export function recordRun(
  seed: number,
  kit: TuningLoadout,
  frames: readonly InputFrame[],
): RecordedRun {
  const changes: Change[] = [];
  for (const [start, input] of frames.entries()) {
    const prev = changes.at(-1);
    if (!prev || !matches(prev.input, input)) changes.push({ start, input });
  }
  return { version: 1, seed, kit, changes };
}

const axis = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

export function readRun(raw: unknown, count: number, seconds: number): RecordedRun | undefined {
  if (!raw || typeof raw !== 'object') return;
  const { version, seed, kit: rawKit, changes } = raw as Partial<RecordedRun>;
  const size = Math.round(seconds / SIM_DT);
  const kit = savedKit(rawKit);
  if (
    version !== 1 ||
    !axis(seed, 0, 0xffffffff) ||
    !Number.isInteger(seed) ||
    !kit ||
    size < 1 ||
    Math.abs(size * SIM_DT - seconds) > 0.00001 ||
    count !== Math.floor(size / 6) + 1 ||
    !Array.isArray(changes) ||
    !changes.length ||
    changes.length > size
  )
    return;
  const checked: Change[] = [];
  let prev = -1;
  for (const item of changes) {
    const { start, input } = item ?? {};
    if (
      !Number.isInteger(start) ||
      start <= prev ||
      start >= size ||
      (prev === -1 && start !== 0) ||
      !input
    )
      return;
    const { steer, throttle, brake, spurt, leanOrDraft, lookYaw } = input;
    if (
      !axis(steer, -1, 1) ||
      !axis(throttle, 0, 1) ||
      !axis(brake, 0, 1) ||
      typeof spurt !== 'boolean' ||
      typeof leanOrDraft !== 'boolean' ||
      !Number.isFinite(lookYaw)
    )
      return;
    checked.push({
      start,
      input: { steer, throttle, brake, spurt, leanOrDraft, lookYaw: asRadians(lookYaw) },
    });
    prev = start;
  }
  return { version, seed, kit, changes: checked };
}
