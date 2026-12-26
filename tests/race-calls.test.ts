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

it('keeps calls current through a double pass, ZONE and the final hundred', () => {
  const track = compileTrack(TEST_OVAL_STAGE);
  const state = createInitialSimState({
    track,
    seed: 1,
    playerLoadout: DEFAULT_LOADOUT,
    rivalCount: 2,
  });
  const grid = buildWorldSnapshot(state, track, []);
  const say = createCommentary();
  const read = (at: number, rank: number, events: DomainEvent[] = [], left = 300) =>
    say({
      ...grid,
      tick: asTick(at),
      events,
      runners: grid.runners.map((r, i) => ({
        ...r,
        rank: i === 0 ? rank : i < rank ? i : i + 1,
        progress01: clampRatio01(1 - left / (grid.totalLength * grid.totalLaps)),
      })),
    });
  const pass = (at: number, newRank: number): DomainEvent => ({
    tag: 'overtake',
    tick: asTick(at),
    newRank,
    passerId: asRunnerId('player'),
    passedId: asRunnerId('rival_' + newRank),
  });
  expect(read(390, 3)).toBeNull();
  expect(read(400, 2, [pass(400, 2)])).toBeNull();
  expect(read(429, 1, [pass(429, 1)])).toBe('double');
  expect(read(449, 1)).toBe('double');
  expect(
    read(450, 1, [{ tag: 'zone_activated', runnerId: asRunnerId('player'), tick: asTick(450) }]),
  ).toBeNull();
  expect(read(551, 1)).toBeNull();
  expect(read(855, 1, [], 99)).toBe('final');
  expect(read(1002, 1, [], 61)).toBeNull();
  expect(read(1014, 1, [], 39)).toBe('close');
  expect(read(1300, 1, [], 28)).toBeNull();
});
