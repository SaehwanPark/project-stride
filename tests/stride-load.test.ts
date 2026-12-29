import { expect, it } from 'vitest';
import { asMeters, asMps, asRadians, NEUTRAL_INPUT } from '@shared/index';
import {
  compileTrack,
  createInitialSimState,
  DEFAULT_LOADOUT,
  stepRaceFrame,
  TEST_OVAL_STAGE,
} from '@sim/index';
import { raceMetric, METRE_RACE_ID } from '@sim/course-scale';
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

it('looks before drawing level and answers a counter from the same side without reading rank', () => {
  const metric = raceMetric(METRE_RACE_ID);
  const { runners } = createInitialSimState({
    track: compileTrack(TEST_OVAL_STAGE),
    seed: 31,
    playerLoadout: DEFAULT_LOADOUT,
    rivalCount: 1,
  });
  const runner = { ...runners[0]!, speed: asMps(8.5), d: asMeters(0) };
  const peer = (ahead: number, width: number, speed: number) => {
    const { worldPos: p, forward: f, right: r } = runner;
    return {
      ...runners[1]!,
      speed: asMps(speed),
      d: asMeters(width),
      worldPos: {
        x: p.x + f.x * ahead + r.x * width,
        y: p.y + f.y * ahead + r.y * width,
        z: p.z + f.z * ahead + r.z * width,
      },
    };
  };
  const next = (who: RunnerState, ...field: RunnerState[]) =>
    strideLoad(who, runner.speed, runner.aero, runner.locomotion, field, metric);
  const close = next(runner, peer(0.28, 1.15, 7.4));
  expect(close.look).toBeGreaterThan(0);
  expect(close.chin).toBe(0);
  expect(next(runner, peer(0.28, -1.15, 7.4)).look).toBeCloseTo(-close.look!);
  expect(next(runner)).toMatchObject({ look: 0, chin: 0, chase: 0, contest: 0 });
  const loaded = { ...runner, strideLoad: { ...close, contest: 1 } };
  const ahead = peer(0.025, 1.15, 9);
  const counter = next(loaded, ahead);
  expect(counter.chin).toBeGreaterThan(0);
  expect(counter.chase).toBeGreaterThan(0);
  expect(next(loaded, { ...ahead, rank: runner.rank }).chase).toBe(counter.chase);
  expect(next(loaded, peer(0.025, -1.15, 9)).chase).toBe(0);
  expect(next(loaded, peer(0.65, 1.15, 9)).chase).toBe(0);
  expect(next(runner, ahead).chase).toBe(0);
});
