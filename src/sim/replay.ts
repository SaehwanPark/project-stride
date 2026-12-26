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
import type { SimState } from './state';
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

/** The same input expansion drives the original race, replay seeks and headless verification. */
export const stepRaceFrame = (state: SimState, input: InputFrame, track: CompiledTrack) => {
  const inputs = new Map<RunnerId, InputFrame>();
  for (const runner of state.runners) {
    inputs.set(
      runner.id,
      runner.isPlayer ? input : generateAiInput(runner, state.runners, track, state.tick),
    );
  }
  return stepWorld(state, inputs, track);
};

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
    const outcome = stepRaceFrame(state, tape.playerFrames[i]!, track);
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
