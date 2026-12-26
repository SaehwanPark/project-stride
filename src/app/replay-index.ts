import type { ReplayTape } from '@shared/index';
import { stepRaceFrame, type CompiledTrack, type SimState } from '@sim/index';

const interval = 30;

/** Immutable snapshots from this race only. The tape remains the source of every visible step. */
export const createReplayIndex = (initial: SimState) => {
  const states = [initial];
  return {
    record(state: SimState) {
      if (state.tick % interval === 0) states.push(state);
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
