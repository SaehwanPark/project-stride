import { expect, it } from 'vitest';
import { asShoeId, asStageId, NEUTRAL_INPUT } from '@shared/index';
import {
  compileTrack,
  createInitialSimState,
  DEFAULT_LOADOUT,
  SIM_DT,
  stepRaceFrame,
  TEST_OVAL_STAGE,
} from '@sim/index';
import { createPlayback } from '../src/app/personal-playback';
import { recordRun } from '../src/app/personal-record';
import {
  parseGhostRecord,
  sampleGhostPoseAtTime,
  type GhostRecord,
  type GhostSample,
} from '../src/app/ghost-store';

it('lines up old and new PB samples with their true timestamps and wraps yaw', () => {
  const first = { x: 2, y: 0, z: 0, yaw: 3.1, phase: 1 };
  const second = { x: 4, y: 0, z: 0, yaw: -3.1, phase: 3 };
  const old: GhostRecord = {
    stageId: asStageId('coast'),
    bestTimeSec: 0.2,
    savedAtIso: '',
    samples: [first, second],
  };
  const current = { ...old, startAt: 0, samples: [{ ...first, x: 0 }, first, second] };
  expect(sampleGhostPoseAtTime(old, 0.1)?.pos.x).toBe(2);
  expect(sampleGhostPoseAtTime(current, 0)?.pos.x).toBe(0);
  for (const record of [old, current]) {
    const mid = sampleGhostPoseAtTime(record, 0.15)!;
    expect(mid.pos.x).toBeCloseTo(3);
    expect(mid.yaw).toBeCloseTo(Math.PI);
    expect(mid.phase).toBeCloseTo(2);
    expect(sampleGhostPoseAtTime(record, 0.2)).toBeNull();
  }
});

it('replays a saved shoe and turn between samples and keeps the PB when inputs are corrupt', () => {
  const track = compileTrack(TEST_OVAL_STAGE);
  const kit = { ...DEFAULT_LOADOUT, shoeId: asShoeId('trail_spike') };
  const seed = 41;
  const frames = Array.from({ length: 13 }, (_, tick) => ({
    ...NEUTRAL_INPUT,
    throttle: 1,
    steer: tick < 4 ? 0 : 1,
  }));
  let state = createInitialSimState({ track, seed, playerLoadout: kit, rivalCount: 7 });
  const samples: GhostSample[] = [];
  const at = 9;
  let expected = state.runners[0]!;
  for (const input of frames) {
    const runner = state.runners[0]!;
    if (state.tick % 6 === 0)
      samples.push({ ...runner.worldPos, yaw: runner.headingYaw, phase: runner.stridePhase });
    if (state.tick === at) expected = runner;
    state = stepRaceFrame(state, input, track).nextState;
  }
  const bestTimeSec = frames.length * SIM_DT;
  const t = at * SIM_DT;
  const read = (personal: unknown) =>
    parseGhostRecord(
      track.id,
      JSON.stringify({
        stageId: track.id,
        samples,
        startAt: 0,
        bestTimeSec,
        personal,
      }),
    )!;
  const play = (pb: GhostRecord) =>
    createPlayback(pb, track)!(at, 1, t, sampleGhostPoseAtTime(pb, t)!)!;
  const record = recordRun(seed, kit, frames);
  const replay = play(read(record));
  expect(replay.knownKit).toBe(true);
  expect(replay.player).toMatchObject({
    shoeId: kit.shoeId,
    worldPos: expected.worldPos,
    stridePhase: expected.stridePhase,
    leanAngle: expected.leanAngle,
    lastContact: expected.lastContact,
  });
  const damaged = read({ ...record, changes: [{ start: 1, input: frames[0] }] });
  expect(damaged.bestTimeSec).toBe(bestTimeSec);
  expect(play(damaged)).toMatchObject({
    knownKit: false,
    player: { worldPos: sampleGhostPoseAtTime(damaged, t)!.pos },
  });
});
