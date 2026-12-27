import type { ReplayTape } from '@shared/index';
import { stepRaceFrame, type CompiledTrack, type SimState } from '@sim/index';

const interval = 30;

/** Immutable snapshots from this race only. The tape remains the source of every visible step. */
export const createReplayIndex = (initial: SimState) => {
  const states = [initial];
  let lastPackTick = initial.tick;
  return {
    get lastPackTick() {
      return lastPackTick;
    },
    record(state: SimState) {
      if (state.tick % interval === 0) states.push(state);
      // Keep the whole run-in wide if the race tightens even after the proposed close-up.
      // A finished runner's simulation position stays at the line during their run-out.
      const player = state.runners[0]!;
      if (
        state.runners.some(
          (r) =>
            !r.isPlayer &&
            r.lap === player.lap &&
            r.branchId === player.branchId &&
            (r.finishTick === null || state.tick - r.finishTick <= 30) &&
            Math.abs(r.s - player.s) <= 10,
        )
      )
        lastPackTick = state.tick;
    },
    before(target: number, tape: ReplayTape, track: CompiledTrack): SimState {
      const frames = Math.max(0, target - 1);
      let state = states[Math.floor(frames / interval)] ?? initial;
      while (state.tick < frames) {
        state = stepRaceFrame(state, tape.playerFrames[state.tick]!, track).nextState;
      }
      return state;
    },
  };
};
