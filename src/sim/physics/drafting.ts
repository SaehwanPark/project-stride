import {
  asTick,
  SLINGSHOT_TICKS,
  clampRatio01,
  type AeroState,
  type DomainEvent,
  type InputFrame,
  type Tick,
} from '@shared/index';
import { tour, type RaceMetric } from '../course-scale';
import type { RunnerState } from '../state';

const CHARGE_TICKS = 72;

interface DraftStep {
  readonly aero: AeroState;
  readonly cooldown: number;
  readonly event?: Extract<
    DomainEvent,
    { tag: 'slipstream_locked' | 'draft_lost' | 'slingshot_triggered' }
  >;
}

const free = (cooldown: number): DraftStep => ({ aero: { tag: 'clean_air' }, cooldown });

export const stepDraft = (
  runner: RunnerState,
  others: readonly RunnerState[],
  input: InputFrame,
  steering: number,
  width: number,
  tick: Tick,
  metric: RaceMetric = tour,
): DraftStep => {
  const prev = runner.aero;
  const cooldown = Math.max(0, runner.draftCooldownTicks - 1);
  if (prev.tag === 'slingshot_burst') {
    return prev.remainingTicks > 1
      ? { aero: { ...prev, remainingTicks: asTick(prev.remainingTicks - 1) }, cooldown }
      : free(cooldown);
  }

  const pull = Math.abs(input.steer) >= 0.55;
  if (
    cooldown ||
    runner.speed < 4 ||
    runner.locomotion.tag === 'bonk' ||
    (!input.leanOrDraft && !pull) ||
    (prev.tag === 'clean_air' && pull)
  )
    return free(cooldown);

  let target: RunnerState | undefined;
  let nearest: number = metric.draftReach;
  for (const other of others) {
    if (
      other.id === runner.id ||
      other.finishTick !== null ||
      other.lap !== runner.lap ||
      other.branchId !== runner.branchId
    )
      continue;
    const gap = other.s - runner.s;
    const locked = prev.tag === 'drafting' && prev.targetId === other.id;
    if (gap <= 0.35 || gap > metric.draftReach || Math.abs(other.d - runner.d) > (locked ? 2.6 : 2.15)) continue;
    // A third runner cutting in cannot steal the accumulated charge.
    if (locked) {
      target = other;
      break;
    }
    if (gap < nearest) {
      nearest = gap;
      target = other;
    }
  }

  const runnerId = runner.id;
  if (pull) {
    if (prev.tag !== 'drafting') return free(0);
    const side = input.steer < 0 ? -1 : 1;
    if (prev.charge < 1 || prev.targetId !== target?.id || side * runner.d > width * 0.5 - 1.15) {
      return { ...free(24), event: { tag: 'draft_lost', runnerId, tick } };
    }
    // Wait for the same lateral response used by the steering physics.
    if (side * steering < 0.32) return { aero: prev, cooldown: 0 };
    const targetId = target.id;
    return {
      aero: { tag: 'slingshot_burst', targetId, side, remainingTicks: asTick(SLINGSHOT_TICKS) },
      cooldown: 150,
      event: { tag: 'slingshot_triggered', runnerId, targetId, side, tick },
    };
  }

  if (!target) return free(0);
  const targetId = target.id;
  const locked = prev.tag === 'drafting' && prev.targetId === targetId;
  const held = locked ? Math.round(prev.charge * CHARGE_TICKS) : 0;
  return {
    aero: { tag: 'drafting', targetId, charge: clampRatio01((held + 1) / CHARGE_TICKS) },
    cooldown: 0,
    ...(locked ? {} : { event: { tag: 'slipstream_locked', runnerId, targetId, tick } }),
  };
};
