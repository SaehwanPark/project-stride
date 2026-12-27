import type { CameraCut, DomainEvent, RunnerId, RunnerSnapshot } from '@shared/index';

type Place = Pick<RunnerSnapshot, 'id' | 'rank'>;
type Cue =
  | { readonly tag: 'gain'; readonly from: number }
  | { readonly tag: 'counter'; readonly rivalId: RunnerId };

interface Run {
  readonly lens: number;
  readonly from: number;
  readonly passed: Set<RunnerId>;
  lastPass: number;
}

// Follow simulation steps, not paints. Two passes can be just one tick apart.
export const createReplayRank = () => {
  let previous = 0;
  let run: Run | undefined;
  let cue: Cue | undefined;
  let until = 0;
  return {
    get cue() {
      return cue;
    },
    step(
      tick: number,
      cut: CameraCut,
      before: number,
      player: Place,
      events: readonly DomainEvent[],
    ) {
      const jump = tick !== previous + 1;
      previous = tick;
      // Keep a named duel about that opponent. The following pack shot starts its own count.
      if (
        jump ||
        cut.angle === 'finish_photo' ||
        (cut.rivalId && cut.angle !== 'low_hero') ||
        events.some((e) => e.tag === 'draft_lost' && e.runnerId === player.id)
      ) {
        run = cue = undefined;
        return;
      }
      if (tick >= until) cue = undefined;
      if (before === player.rank) return;
      cue = undefined;
      const gaining = player.rank < before;
      const crossing = events.find(
        (e) => e.tag === 'overtake' && (gaining ? e.passerId : e.passedId) === player.id,
      );
      if (crossing?.tag === 'overtake' && gaining) {
        const lens = cut.lensStartTick ?? cut.startTick;
        if (!run || run.lens !== lens || tick - run.lastPass > 42) {
          run = { lens, from: before, passed: new Set(), lastPass: tick };
        }
        run.passed.add(crossing.passedId);
        run.lastPass = tick;
        if (run.passed.size >= 2) {
          cue = { tag: 'gain', from: run.from };
          until = tick + 108;
        }
        return;
      }
      // The response can come after a camera change, even once the summary has faded.
      if (
        crossing?.tag === 'overtake' &&
        run &&
        run.passed.size >= 2 &&
        tick - run.lastPass <= 180 &&
        run.passed.has(crossing.passerId)
      ) {
        cue = { tag: 'counter', rivalId: crossing.passerId };
        until = tick + 96;
      }
      run = undefined;
    },
  };
};
