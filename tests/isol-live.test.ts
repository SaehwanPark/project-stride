import { readFile } from 'node:fs/promises';
import { Group, Quaternion, Vector3 } from 'three';
import { isolStride, steps } from '@sim/isol-stride';
import { straight, straightPass, straightStride } from '@sim/straight';
import { straightTransfer } from '@view/straight';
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

it('keeps the 1:1 flying pass outside the race clock and pins each impact in world space', () => {
  const { sample } = straightPass();
  const at = (time: number) => sample(time).runners[0]!;
  const start = at(0);
  const end = at(2 / straight.cyclesPerSec);
  expect(start.worldPos.z - end.worldPos.z).toBeCloseTo(2 * straightStride.strideLen);
  expect(end.s - start.s).toBeCloseTo(start.worldPos.z - end.worldPos.z);
  expect(end.stridePhase).toBeCloseTo(4 * Math.PI);
  expect(end.finishTick).toBeNull();
  for (const step of [0, 1, 2, 3]) {
    const time = step / (2 * straight.cyclesPerSec);
    const foot = at(time).lastContact!;
    expect(foot.foot).toBe(step % 2 ? 'right' : 'left');
    expect(at(time + straight.contactSec).lastContact?.contact).toEqual(foot.contact);
    expect(at(time).worldPos.z - foot.contact.z).toBeCloseTo(straight.lead);
  }
});

it('rejects stale 01 and restores the displayed feet, face and hair after a replay seek', async () => {
  const data = await readFile('public/assets/characters/01.glb');
  const asset = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
  expect(isField(asset)).toBe(true);
  expect(asset.scene.userData.gait.Straight).toMatchObject({
    metres: straightStride.bodyStride,
    hz: straight.cyclesPerSec,
    support: straightStride.stance,
    plantForward: straight.lead,
    plantLateral: straight.width,
  });
  const transfer = straightTransfer(asset.scene);
  expect(transfer.left.z).toBeCloseTo(transfer.right.z);
  expect(transfer.left.z).toBeGreaterThan(0);
  // Freeze out a stale bake, a discontinuous loop or a one-key joint
  // flip. A bounded rotation is not a verdict on the acting.
  for (const [name, gait] of Object.entries({
    ...steps,
    Straight: { hz: straight.cyclesPerSec },
    Race: steps.Straight,
  })) {
    const clip = asset.animations.find((take) => take.name === name)!;
    expect(clip.duration * gait.hz).toBeCloseTo(1, 3);
    for (const curve of clip.tracks) {
      if (
        !/^(ThighL|ShinL|FootL|(?:Upper|Fore|Radius|Hand)[LR]|Rib|Head)\.quaternion$/.test(
          curve.name,
        )
      )
        continue;
      const samples = curve.createInterpolant();
      const at = (phase: number) =>
        new Quaternion().fromArray(samples.evaluate(phase * clip.duration)).normalize();
      expect(at(0).angleTo(at(1)), name + curve.name).toBeLessThan(0.002);
      let previous = at(0);
      let maximum = 0;
      for (let i = 1; i <= 48; i++) {
        const current = at(i / 48);
        maximum = Math.max(maximum, previous.angleTo(current));
        previous = current;
      }
      expect(maximum, name + curve.name).toBeLessThan(0.46);
    }
  }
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

  // Move the actor past one fixed station at race speed. Check a skinned
  // pressure point through toe roll, including the previous near-lock case.
  const sprint = isolStride(25.3, runner.style);
  const bone = (name: string) => scene.getObjectByName(name)!.getWorldPosition(new Vector3());
  for (const progress of [0, 0.36, 0.68, 0.77, 0.9, 0.995]) {
    const phase = progress * sprint.stance;
    const worldPos = actor.position
      .copy(runner.worldPos)
      .addScaledVector(new Vector3().copy(runner.forward), phase * sprint.bodyStride - sprint.lead);
    athlete.pose({
      ...frame,
      phase,
      speed: 25.3,
      runner: {
        ...runner,
        worldPos,
        speed: asMps(25.3),
        stridePhase: asRadians(2 * Math.PI * (lastContact.cycle + phase)),
        lastContact: { ...lastContact, stance: sprint.stance },
      },
    });
    const sample = athlete.probe.read();
    expect(sample.supportErrorCm, String(progress)).toBeLessThan(0.15);
    const knee = bone('ShinL');
    const angle = bone('ThighL').sub(knee).angleTo(bone('FootL').sub(knee));
    expect(angle).toBeLessThan(2.85);
    expect(angle).toBeGreaterThan(1.85);
  }
  actor.position.copy(runner.worldPos);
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
