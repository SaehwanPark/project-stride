import { describe, expect, it } from 'vitest';
import { asRunnerId, asTick, type CameraCut, type DomainEvent } from '@shared/index';
import { createReplayRank } from '@view/replay-rank';

const player = asRunnerId('player');
const bib04 = asRunnerId('rival_3');
const pack: CameraCut = {
  startTick: asTick(1590),
  endTick: asTick(1685),
  angle: 'low_hero',
  reason: 'ZONE',
  priority: 9,
  focusRunnerId: player,
  rivalId: asRunnerId('rival_1'),
};

const replay = () => {
  const strip = createReplayRank();
  let rank = 5;
  const step = (tick: number, next = rank, rival?: string, cut = pack) => {
    const events: DomainEvent[] = [];
    if (rival)
      events.push({
        tag: 'overtake',
        tick: asTick(tick),
        newRank: Math.min(rank, next),
        passerId: next < rank ? player : asRunnerId(rival),
        passedId: next < rank ? asRunnerId(rival) : player,
      });
    strip.step(tick, cut, rank, { id: player, rank: next }, events);
    rank = next;
    return strip.cue;
  };
  return { strip, step };
};

describe('Broadcast rank bar', () => {
  it('retains the start of the surge, then identifies the actual returning rival across camera cuts', () => {
    const { step } = replay();
    const chase: CameraCut = {
      ...pack,
      startTick: asTick(1757),
      endTick: asTick(1912),
      angle: 'chase',
      rivalId: undefined,
    };
    const profile: CameraCut = {
      ...chase,
      startTick: asTick(1685),
      endTick: asTick(1757),
      angle: 'side_track',
    };
    step(1597);
    expect(step(1598, 4, 'rival_6')).toBeUndefined();
    for (let t = 1599; t < 1619; t++) step(t);
    step(1619, 3, 'rival_4');
    step(1620, 2, 'rival_2');
    for (let t = 1621; t < 1634; t++) step(t);
    expect(step(1634, 1, bib04)).toEqual({ tag: 'gain', from: 5 });
    for (let t = 1635; t < 1685; t++) step(t);
    expect(step(1685, 1, undefined, profile)).toEqual({ tag: 'gain', from: 5 });
    for (let t = 1686; t < 1782; t++) step(t, 1, undefined, t < 1757 ? profile : chase);
    expect(step(1782, 1, undefined, chase)).toBeUndefined();
    expect(step(1783, 2, bib04, chase)).toEqual({ tag: 'counter', rivalId: bib04 });
  });

  it('never carries a pass across a lost draft or edit, or attributes a counter to an unrelated runner', () => {
    const { strip, step } = replay();
    step(1590);
    step(1591, 4, 'rival_2');
    const runner = { id: player, rank: 4 };
    strip.step(1592, pack, runner.rank, runner, [
      { tag: 'draft_lost', tick: asTick(1592), runnerId: player },
    ]);
    expect(step(1593, 3, bib04)).toBeUndefined();
    step(1650);
    expect(step(1651, 2, 'rival_4')).toBeUndefined();
    expect(step(1652, 1, 'rival_2')).toEqual({ tag: 'gain', from: 3 });
    expect(step(1653, 2, bib04)).toBeUndefined();
  });
});
