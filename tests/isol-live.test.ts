import { readFile } from 'node:fs/promises';
import { Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { expect, it } from 'vitest';
import { asShoeId } from '@shared/branded';
import {
  buildWorldSnapshot,
  compileTrack,
  createInitialSimState,
  DEFAULT_LOADOUT,
  SIM_DT,
  TEST_OVAL_STAGE,
} from '@sim/index';
import type { AthleteFrame } from '@view/athlete-cue';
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

  const next = { ...runner, rank: 2, shoeId: asShoeId('hydro_runner'), afterLineSec: 1.6 };
  athlete.pose({ ...frame, runner: next, time: 79, phase: 0.04, speed: 7 });
  expect(visible()).toEqual([next.shoeId]);
  expect(read().fieldModel.face.Breath).toBeGreaterThan(0);
  athlete.pose(frame);
  expect(visible()).toEqual([runner.shoeId]);
  expect(read()).toEqual(expected);
  athlete.dispose();
});
