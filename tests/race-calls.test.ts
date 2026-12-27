import { expect, it } from 'vitest';
import { asRunnerId, asTick, clampRatio01 } from '@shared/branded';
import type { DomainEvent } from '@shared/index';
import {
  buildWorldSnapshot,
  compileTrack,
  createInitialSimState,
  DEFAULT_LOADOUT,
  TEST_OVAL_STAGE,
} from '@sim/index';
import { createCommentary } from '@view/race-calls';

const race = () => {
  const track = compileTrack(TEST_OVAL_STAGE);
  const state = createInitialSimState({
    track,
    seed: 1,
    playerLoadout: DEFAULT_LOADOUT,
    rivalCount: 3,
  });
  const grid = buildWorldSnapshot(state, track, []);
  const say = createCommentary();
  return (
    at: number,
    ranks: [number, number, number, number],
    events: DomainEvent[] = [],
    left = 300,
    gap = 1,
  ) =>
    say({
      ...grid,
      tick: asTick(at),
      events,
      runners: grid.runners.map((r, i) => {
        const rank = ranks[i] ?? r.rank;
        return {
          ...r,
          rank,
          progress01: clampRatio01(1 - (left + (rank - 1) * gap) / grid.totalLength),
        };
      }),
    });
};

const pass = (at: number, newRank: number): DomainEvent => ({
  tag: 'overtake',
  tick: asTick(at),
  newRank,
  passerId: asRunnerId('player'),
  passedId: asRunnerId('rival_' + newRank),
});

const zone = (at: number): DomainEvent => ({
  tag: 'zone_activated',
  runnerId: asRunnerId('player'),
  tick: asTick(at),
});

it('keeps calls current through a double pass, ZONE and the final hundred', () => {
  const read = race();
  expect(read(390, [4, 1, 2, 3])).toBeNull();
  expect(read(400, [3, 1, 2, 4], [pass(400, 3)])).toBeNull();
  expect(read(429, [2, 1, 3, 4], [pass(429, 2)], 300, 5)).toBe('double');
  expect(read(449, [2, 1, 3, 4])).toBe('double');
  expect(read(450, [2, 1, 3, 4], [zone(450)])).toBeNull();
  expect(read(551, [2, 1, 3, 4])).toBeNull();
  expect(read(855, [1, 2, 3, 4], [], 99)).toBe('final');
  expect(read(1002, [1, 2, 3, 4], [], 61)).toBeNull();
  expect(read(1014, [1, 2, 3, 4], [], 39)).toBe('close');
  expect(read(1300, [1, 2, 3, 4], [], 28)).toBeNull();
});

it('saves the lead call for a sustained player pass after the shout and clears it on loss', () => {
  const read = race();
  read(260, [4, 2, 1, 3]);
  read(264, [4, 1, 2, 3]);
  expect(read(290, [4, 1, 2, 3])).toBeNull();
  read(670, [2, 1, 3, 4]);
  expect(read(675, [1, 2, 3, 4], [pass(675, 1)])).toBeNull();
  expect(read(694, [1, 2, 3, 4])).toBeNull();
  expect(read(700, [2, 1, 3, 4])).toBeNull();

  read(1567, [4, 1, 2, 3], [zone(1567)]);
  read(1589, [3, 1, 2, 4], [pass(1589, 3)]);
  expect(read(1620, [2, 1, 3, 4], [pass(1620, 2)])).toBeNull();
  expect(read(1630, [2, 1, 3, 4])).toBeNull();
  expect(read(1634, [1, 2, 3, 4], [pass(1634, 1)])).toBeNull();
  expect(read(1658, [1, 2, 3, 4])).toBe('lead');
  expect(read(1680, [2, 1, 3, 4])).toBeNull();
  read(1900, [1, 2, 3, 4], [pass(1900, 1)]);
  expect(read(1924, [1, 2, 3, 4])).toBeNull();
});
