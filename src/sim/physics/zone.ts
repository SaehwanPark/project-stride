import type { ZoneStatus } from '@shared/index';
import type { RunnerState } from '../state';

/** Whether a spurt on the next tick can start ZONE. */
export function zoneStatus(runner: RunnerState): ZoneStatus {
  if (runner.locomotion.tag === 'zone') return 'active';
  if (runner.zoneCharge < 0.99) return 'charging';
  if (runner.locomotion.tag === 'bonk' || runner.stamina <= 18 || runner.finishTick !== null) {
    return 'blocked';
  }
  // The recovery tick can end in cruising while the player is still holding spurt.
  return runner.isPlayer && runner.spurtHeld ? 'repress' : 'ready';
}
