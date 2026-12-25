import { asTick } from '@shared/branded';
import type {
  DomainEvent,
  InputFrame,
  ReplayTape,
  RunnerId,
  StageId,
  TuningLoadout,
} from '@shared/index';
import { SIM_DT } from './constants';
import { generateAiInput } from './ai/strategy-ai';
import type { CompiledTrack } from './track-math';
import { createInitialSimState, stepWorld } from './world';

export const buildReplayTape = (
  stageId: StageId,
  seed: number,
  playerLoadout: TuningLoadout,
  rivalCount: number,
  playerFrames: readonly InputFrame[],
  eventTimeline: readonly DomainEvent[],
  finalState: {
    readonly tick: number;
    readonly playerPos: { x: number; y: number; z: number };
    readonly playerRank: number;
    readonly playerFinishTick: number | null;
  },
): ReplayTape => ({
  version: 1,
  stageId,
  seed,
  playerLoadout,
  rivalCount,
  playerFrames: [...playerFrames],
  totalTicks: asTick(finalState.tick),
  finalPlayerPos: { ...finalState.playerPos },
  finalPlayerRank: finalState.playerRank,
  finalPlayerTimeSec:
    finalState.playerFinishTick !== null ? finalState.playerFinishTick * SIM_DT : null,
  eventTimeline: [...eventTimeline],
});

export interface ReplayPlaybackResult {
  readonly finalPlayerPos: { x: number; y: number; z: number };
  readonly finalPlayerRank: number;
  readonly finalTick: number;
  readonly events: readonly DomainEvent[];
}

export const replayTapeHeadless = (
  tape: ReplayTape,
  track: CompiledTrack,
): ReplayPlaybackResult => {
  let state = createInitialSimState({
    track,
    seed: tape.seed,
    playerLoadout: tape.playerLoadout,
    rivalCount: tape.rivalCount,
  });

  const events: DomainEvent[] = [];
  for (let i = 0; i < tape.playerFrames.length; i++) {
    const inputs = new Map<RunnerId, InputFrame>();
    const playerInput = tape.playerFrames[i]!;
    for (const r of state.runners) {
      if (r.isPlayer) {
        inputs.set(r.id, playerInput);
      } else {
        inputs.set(r.id, generateAiInput(r, state.runners, track, state.tick));
      }
    }
    const outcome = stepWorld(state, inputs, track);
    state = outcome.nextState;
    events.push(...outcome.events);
  }

  const player = state.runners.find((r) => r.isPlayer)!;
  return {
    finalPlayerPos: player.worldPos,
    finalPlayerRank: player.rank,
    finalTick: state.tick as number,
    events,
  };
};
