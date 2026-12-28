import { expect, it } from 'vitest';
import { asMeters, asMps, asRadians, NEUTRAL_INPUT } from '@shared/index';
import {
  compileTrack,
  createInitialSimState,
  DEFAULT_LOADOUT,
  stepRaceFrame,
  TEST_OVAL_STAGE,
} from '@sim/index';
import { strideLoad } from '@sim/physics/stride-load';
import type { RunnerState } from '@sim/state';

it('carries the side of an actual pass through flight until the next planted step', () => {
  const track = compileTrack(TEST_OVAL_STAGE);
  const start = createInitialSimState({
    track,
    seed: 31,
    playerLoadout: DEFAULT_LOADOUT,
    rivalCount: 1,
  });
  const { nextState } = stepRaceFrame(start, { ...NEUTRAL_INPUT, throttle: 1 }, track);
  const runner = {
    ...nextState.runners[0]!,
    speed: asMps(20),
    stridePhase: asRadians(0),
    d: asMeters(0),
  };
  expect(runner.lastContact).toBeDefined();
  const peer = { ...runner, id: nextState.runners[1]!.id, isPlayer: false, d: asMeters(1.2) };
  const side = (who: RunnerState, field: RunnerState[]) =>
    strideLoad(who, who.speed, who.aero, who.locomotion, field);
  const passing = side(runner, [runner, peer]);
  expect(passing.contest).toBeGreaterThan(0);
  expect(side(runner, [{ ...peer, d: asMeters(-1.2) }]).contest).toBeCloseTo(-passing.contest!);
  expect(side(runner, [{ ...peer, s: asMeters(peer.s + 3) }]).contest).toBe(0);
  const planted = { ...runner, strideLoad: passing };
  const flight = { ...planted, stridePhase: asRadians(0.8 * Math.PI) };
  expect(side(planted, []).contest).toBeGreaterThan(0);
  expect(side(flight, []).contest).toBeGreaterThan(side(planted, []).contest!);
  expect(side(flight, []).contest).toBeLessThan(passing.contest!);
});
