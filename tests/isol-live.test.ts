import { readFile } from 'node:fs/promises';
import { Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { expect, it } from 'vitest';
import { asMeters, asMps, asRadians, asShoeId, asTick, clampRatio01 } from '@shared/branded';
import { BONK_TICKS, type RunnerSnapshot } from '@shared/index';
import {
  buildWorldSnapshot,
  compileTrack,
  createInitialSimState,
  DEFAULT_LOADOUT,
  SIM_DT,
  TEST_OVAL_STAGE,
} from '@sim/index';
import type { AthleteFrame } from '@view/athlete-cue';
import { attention } from '@view/isol/attention';
import { dressIsol } from '@view/isol/runner';
import { isField } from '@view/isol/slot';
import { shoeModels } from '@view/shoes';

it('rejects stale 01 and restores the displayed feet, face and hair after a replay seek', async () => {
  const data = await readFile('public/assets/characters/01.glb');
  const asset = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
  expect(isField(asset)).toBe(true);
  const { scene } = asset;
  const revision = scene.userData.revision;
  scene.userData.revision = '55';
  expect(isField(asset)).toBe(false);
  scene.userData.revision = revision;

  const track = compileTrack(TEST_OVAL_STAGE);
  const start = createInitialSimState({
    track,
    seed: 42,
    playerLoadout: DEFAULT_LOADOUT,
    rivalCount: 0,
  });
  const { runners: field } = buildWorldSnapshot(start, track, []);
  const runner = field[0]!;
  const actor = new Group();
  actor.position.copy(runner.worldPos);
  actor.rotation.y = runner.headingYaw;
  const athlete = dressIsol(asset, () => actor.remove(scene));
  actor.add(scene);
  const frame: AthleteFrame = {
    track,
    field,
    runner,
    cue: 'run',
    phase: 0.31,
    speed: 18,
    time: 5.1,
    dt: SIM_DT,
    lean: 0,
    mode: runner.locomotion.tag,
    reduced: false,
  };
  const visible = () => shoeModels.filter((id) => scene.getObjectByName(id)?.visible);
  const lock = scene.getObjectByName('Lock01_01')!;
  const read = () => {
    const { toeLWorld, toeRWorld, fieldModel, springWindStrength } = athlete.probe.read();
    return {
      toeLWorld,
      toeRWorld,
      fieldModel,
      springWindStrength,
      lock: lock.matrixWorld.toArray(),
    };
  };
  athlete.pose(frame);
  const expected = read();
  expect(visible()).toEqual([runner.shoeId]);
  expect(Object.keys(expected.fieldModel.face)).not.toHaveLength(0);

  // In a settled bonk the new gait lowers the returning heel and
  // absorbs the load at the hip. The same stamped pad must still hold.
  const zero = clampRatio01(0);
  const spent: AthleteFrame = {
    ...frame,
    mode: 'bonk',
    runner: {
      ...runner,
      locomotion: { tag: 'bonk', recoveryTicks: asTick(BONK_TICKS - 20) },
      strideLoad: {
        shelter: zero,
        spurt: zero,
        accelerate: zero,
        brake: zero,
        fatigue: clampRatio01(0.86),
      },
    },
  };
  athlete.pose(spent);
  expect(read().toeLWorld.y).toBeLessThan(expected.toeLWorld.y);
  const lastContact: NonNullable<RunnerSnapshot['lastContact']> = {
    tag: 'footstep',
    tick: asTick(300),
    cycle: 10,
    foot: 'left',
    stance: 0.23,
    surface: runner.surface,
    shoeId: runner.shoeId,
    surfaceBoost: false,
    pushOff: null,
    runnerId: runner.id,
    up: runner.up,
    forward: runner.forward,
    intensity: clampRatio01(0.7),
    contact: {
      x: runner.worldPos.x - 0.072 * runner.right.x,
      y: runner.worldPos.y - 0.072 * runner.right.y,
      z: runner.worldPos.z - 0.072 * runner.right.z,
    },
  };
  const plant = (input: AthleteFrame) => {
    const phase = 0.097;
    const stridePhase = asRadians((lastContact.cycle + phase) * Math.PI * 2);
    athlete.pose({
      ...input,
      phase,
      runner: { ...input.runner, lastContact, stridePhase, speed: asMps(input.speed) },
    });
    const sample = athlete.probe.read();
    expect(sample.supportErrorCm).toBeLessThan(0.1);
    return sample;
  };
  const fresh = plant(frame);
  const tired = plant(spent);
  expect(tired.hipHeightM).toBeLessThan(fresh.hipHeightM);
  expect(tired.toeLWorld.y).toBeCloseTo(fresh.toeLWorld.y, 2);

  const next = { ...runner, rank: 2, shoeId: asShoeId('hydro_runner'), afterLineSec: 1.6 };
  athlete.pose({ ...frame, runner: next, time: 79, phase: 0.04, speed: 7 });
  expect(visible()).toEqual([next.shoeId]);
  expect(read().fieldModel.face.Breath).toBeGreaterThan(0);
  athlete.pose(frame);
  expect(visible()).toEqual([runner.shoeId]);
  expect(read()).toEqual(expected);
  athlete.dispose();
});

it('leads with the eyes on an ordinary catch and returns to the line as the rival falls behind', () => {
  const track = compileTrack(TEST_OVAL_STAGE);
  const race = createInitialSimState({
    track,
    seed: 42,
    playerLoadout: DEFAULT_LOADOUT,
    rivalCount: 1,
  });
  const pair = buildWorldSnapshot(race, track, []).runners;
  const runner = { ...pair[0]!, s: asMeters(60), d: asMeters(0), speed: asMps(18) };
  const view = (gap: number, width: number, speed = 16, lateral = 0) => {
    const peer = {
      ...pair[1]!,
      s: asMeters(60 + gap),
      d: asMeters(width),
      speed: asMps(speed),
      lateralVel: asMps(lateral),
    };
    return attention({
      runner,
      field: [runner, peer],
      track,
      cue: 'run',
      reduced: false,
      speed: 18,
      phase: 0.25,
      dt: SIM_DT,
      time: 3.5,
      lean: 0,
      mode: 'cruising',
    });
  };
  const early = view(1.01, 1.22);
  expect(early.eyes).toBeGreaterThan(early.chin);
  expect(early.reply).toBe(0);
  expect(view(0.38, -1.22).chin).toBeLessThan(0);
  const alongside = view(-0.19, 1.22);
  expect(alongside.reply).toBeGreaterThan(alongside.chin);
  expect(alongside.chin).toBeGreaterThan(alongside.eyes);
  expect(alongside.relief).toBeGreaterThan(0);
  expect(view(-1, 1.22)).toEqual({ eyes: 0, chin: 0, reply: 0, relief: 0, stand: 0, contest: 0 });
  expect(view(0.38, -1.22).contest).toBeLessThan(0);

  // A nearby rival fans out, matches speed, then moves ahead again.
  const close = view(-0.04, 1.8, 17, 3);
  const level = view(-0.04, 2, 18, 3);
  const passed = view(0.01, 2.4, 19, 3);
  expect(close.relief).toBe(0);
  expect(level.chin).toBeGreaterThan(level.eyes);
  expect(level.chin).toBeLessThan(close.chin);
  expect(passed.eyes).toBe(0);
  expect(passed.contest).toBeGreaterThan(0);
  expect(passed.contest).toBeLessThan(level.contest);
  expect(passed.chin).toBeLessThan(level.chin);
  expect(passed.reply).toBeGreaterThan(passed.chin);
  expect(view(0.23, 2.86, 19, 2).reply).toBe(0);
  expect(view(0.38, 4).chin).toBe(0);
});
