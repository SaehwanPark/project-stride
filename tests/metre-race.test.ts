import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { asMeters, asMps, asRadians } from '@shared/branded';
import {
  NEUTRAL_INPUT,
  type InputFrame,
  type StageDefinition,
  type TuningLoadout,
} from '@shared/index';
import {
  buildWorldSnapshot,
  compileTrack,
  createInitialSimState,
  DEFAULT_LOADOUT,
  SIM_DT,
  stepRaceFrame,
  trackToWorldPos,
} from '@sim/index';
import { METRE_RACE_ID } from '@sim/course-scale';
import { compileFloor, floorContact } from '@sim/ground';
import { DECK_LIFT } from '@sim/tread';
import { footprint, isolStride, stepHeading } from '@sim/isol-stride';
import { betweenFrames } from '@app/between-frames';
import { strideLoad } from '@sim/physics/stride-load';
import { metreAdvance } from '@sim/physics/metre-lane';
import { contours } from '@view/course-rim';
import { courseSpace } from '@view/course-space';
import { createCampaign } from '@app/campaign';
import { createPlayback } from '@app/personal-playback';

const stage = (id: string): StageDefinition =>
  JSON.parse(readFileSync('public/assets/stages/' + id + '.json', 'utf8'));
const old = stage('coastal-shrine');
const event = stage(METRE_RACE_ID);

it('preserves the tour clock, tread and shoulder through the recorded S69 pass', () => {
  const source: {
    seed: number;
    kit: TuningLoadout;
    rivals: number;
    steps: [number, InputFrame][];
  } = JSON.parse(readFileSync('docs/review/s69/inputs.json', 'utf8'));
  const track = compileTrack(old);
  expect(track.metric.scale).toBe(0.5);
  let state = createInitialSimState({
    track,
    seed: source.seed,
    playerLoadout: source.kit,
    rivalCount: source.rivals,
  });
  let index = 0;
  for (let tick = 1; tick <= 485; tick++) {
    if (source.steps[index + 1]?.[0] === tick) index++;
    state = stepRaceFrame(state, source.steps[index]![1], track).nextState;
  }
  const runner = state.runners[0]!;
  expect(runner.stridePhase).toBeCloseTo(105.55597883500396, 9);
  expect(runner.lastContact).toMatchObject({ foot: 'right', tick: 477 });
  expect(runner.lastContact!.landing!.s).toBeCloseTo(137.27080007713187, 9);
  expect(runner.strideLoad!.contest).toBeCloseTo(0.991341388486122, 9);
  expect(runner.strideLoad!.brakePosture).toBeUndefined();
});

it('keeps the rail on the four outside contours with no barriers through either fork', () => {
  const track = compileTrack(event);
  const rims = contours(track.decks, track.metric);
  // The coast has an inside and outside edge, plus an island between
  // the roads at each of the two shortcuts. No loose ends or tiny loops.
  expect(rims).toHaveLength(2 + track.branchList.length);
  expect(rims.every((path) => path.length > 2 && path.at(-1)!.length > 0)).toBe(true);
  for (const road of [track.samples, ...track.branchList.map((cut) => cut.samples)]) {
    let nearest = Infinity;
    for (const s of road) {
      // At full steer (0.65 m inset) the outside shoe can reach the
      // 0.50 m line. A visible guardrail alone cannot support that tread.
      for (const sign of [-1, 1]) {
        const toe = trackToWorldPos(s, sign * (s.width / 2 - 0.5));
        expect(floorContact(track.floor, toe)).not.toBeNull();
      }
      for (const path of rims) {
        for (const p of path) {
          const gap = Math.hypot(p.x - s.position.x, p.z - s.position.z);
          nearest = Math.min(nearest, gap - s.width / 2);
        }
      }
    }
    expect(nearest).toBeGreaterThan(-0.65);
  }
});

it('puts each fork surface on one side of the shared tread, including the shallow bed', () => {
  const track = compileTrack(event);
  const road = track.decks.filter((s) => !s.branch);
  const cuts = track.decks.filter((s) => s.branch);
  const main = compileFloor(road);
  const shortcut = compileFloor(cuts);
  const seen = new Set<string>();
  for (const strip of road) {
    if (strip.seamSide !== 1 || strip.surface === 'stairs') continue;
    const n = strip.vertices.length;
    const mate = cuts.find(
      (s) =>
        s.seamSide === -1 &&
        s.vertices.length === n &&
        s.vertices[0] === strip.vertices[3] &&
        s.vertices[2] === strip.vertices[5],
    )!;
    expect(mate).toBeDefined();
    seen.add(strip.surface + '/' + mate.surface);
    for (let i = 0; i < n - 6; i += 6) {
      const a = strip.vertices.slice(i + 3, i + 6);
      expect(mate.vertices.slice(i, i + 3)).toEqual(a);
      const point = (offset: number) => {
        // Ten centimetres to either side of the middle of this edge.
        const x = (a[0]! + strip.vertices[i + 9]!) * 0.5;
        const y = (a[1]! + strip.vertices[i + 10]!) * 0.5 - DECK_LIFT;
        const z = (a[2]! + strip.vertices[i + 11]!) * 0.5;
        const dx = a[0]! - strip.vertices[i]!,
          dz = a[2]! - strip.vertices[i + 2]!;
        const scale = offset / Math.hypot(dx, dz);
        return { x: x + dx * scale, y, z: z + dz * scale };
      };
      expect(floorContact(track.floor, point(0))?.height).toBeCloseTo(point(0).y, 7);
      expect(floorContact(main, point(-0.1))?.surface).toBe(strip.surface);
      expect(floorContact(shortcut, point(0.1))?.surface).toBe(mate.surface);
      expect(floorContact(main, point(0.1))).toBeNull();
      expect(floorContact(shortcut, point(-0.1))).toBeNull();
    }
    expect(mate.vertices.slice(-6, -3)).toEqual(strip.vertices.slice(-3));
  }
  expect(seen).toEqual(
    new Set(['dirt/turf', 'asphalt/turf', 'asphalt/dirt', 'dirt/dirt', 'shallow_water/dirt']),
  );
});

it('spends the same metre budget in all eight lanes, including a banked lane change', () => {
  const track = compileTrack(event);
  const space = courseSpace(track);
  expect(space.track).toBe(track);
  expect(track.metric.scale).toBe(1);
  expect(Object.isFrozen(track.metric)).toBe(true);
  const state = createInitialSimState({
    track,
    seed: 1,
    playerLoadout: DEFAULT_LOADOUT,
    rivalCount: 7,
  });
  const { nextState, events } = stepRaceFrame(state, { ...NEUTRAL_INPUT, throttle: 1 }, track);
  const race = buildWorldSnapshot(nextState, track, events);
  expect(space.race(race)).toBe(race);
  expect(new Set(state.runners.map((r) => r.d)).size).toBe(8);
  for (const [i, r] of nextState.runners.entries()) {
    const previous = state.runners[i]!;
    const a = previous.worldPos,
      b = r.worldPos;
    expect(previous.s).toBe(0);
    expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeCloseTo(r.speed * SIM_DT, 7);
  }
  const runner = nextState.runners[0]!;
  const curve = track.samples.reduce((a, b) => (Math.abs(a.bank) > Math.abs(b.bank) ? a : b));
  const worldPos = trackToWorldPos(curve, runner.d);
  const move = metreAdvance(track, { ...runner, s: curve.s, worldPos }, 9, runner.d + 0.04);
  expect(move.travelled).toBeCloseTo(9 * SIM_DT, 6);
  expect(move.d - runner.d).toBeCloseTo(0.04, 6);
  expect(move.s).toBeGreaterThan(curve.s);
});

it('lands on the interpolated banked lane when the left foot arrives early in a tick', () => {
  const track = compileTrack(event);
  const state = createInitialSimState({
    track,
    seed: 1,
    playerLoadout: DEFAULT_LOADOUT,
    rivalCount: 0,
  });
  const curve = track.samples.find((p) => p.s > 197)!;
  const d = asMeters(1.62);
  const runner = {
    ...state.runners[0]!,
    d,
    s: curve.s,
    worldPos: trackToWorldPos(curve, d),
    speed: asMps(9.9),
    lateralVel: asMps(-0.8),
    stridePhase: asRadians(2 * Math.PI - 0.052),
    lastFootstepHalfCycle: 1,
  };
  const before = { ...state, runners: [runner] };
  const { nextState, events } = stepRaceFrame(before, { ...NEUTRAL_INPUT, throttle: 1 }, track);
  const after = buildWorldSnapshot(nextState, track, events);
  const foot = after.runners[0]!.lastContact!;
  expect(foot.foot).toBe('left');
  const alpha =
    (2 * Math.PI - runner.stridePhase) / (after.runners[0]!.stridePhase - runner.stridePhase);
  expect(alpha).toBeGreaterThan(0);
  expect(alpha).toBeLessThan(0.5);
  const at = betweenFrames(before, after, alpha).runners[0]!;
  const gait = isolStride(at.speed, at.style, at.strideLoad, track.metric);
  const turn = stepHeading(at.speed, at.lateralVel, at.stridePhase, track.metric);
  const pad = footprint(gait.lead, -gait.width, turn);
  expect(foot.landing!.s).toBeCloseTo(at.s + pad.advance, 7);
  expect(foot.landing!.d).toBeCloseTo(at.d + pad.across, 7);
});

it('lets the chest follow a brake without changing the measured tread', () => {
  const track = compileTrack(event);
  const state = createInitialSimState({
    track,
    seed: 1,
    playerLoadout: DEFAULT_LOADOUT,
    rivalCount: 7,
  });
  const player = state.runners[0]!;
  const input = { ...player, speed: asMps(8.7) };
  const brake = (runner: typeof player) =>
    strideLoad(runner, 8.61, runner.aero, runner.locomotion, state.runners, track.metric);
  const first = brake(input);
  const second = brake({ ...input, strideLoad: first });
  expect(first.brake).toBeGreaterThan(0);
  expect(first.brakePosture).toBe(0);
  expect(second.brakePosture).toBeGreaterThan(0);
  expect(second.brakePosture).toBeLessThan(second.brake);
  const step = (load: typeof first) => isolStride(8.61, input.stats.style.tag, load, track.metric);
  expect(step(second)).toEqual(step({ ...second, brakePosture: first.brake }));
});

it('keeps old and measured ghosts, unlocks and tuning separate even after re-entry', () => {
  const samples = [{ x: 1, y: 2, z: 3, yaw: 0 }];
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
  const start = () => createCampaign(old, stage('sunset-harbor'), storage, event);
  const entry = start();
  expect(entry.select('metre')).toBe(true);
  entry.finish(null, samples);
  expect(store.size).toBe(0);
  entry.equip({ ...DEFAULT_LOADOUT, style: 'pitch' });
  entry.finish(72, samples);
  expect(entry.select(2)).toBe(false);
  expect(entry.select(1)).toBe(true);
  expect([...store.keys()].every((k) => k.endsWith(METRE_RACE_ID))).toBe(true);
  const raw = JSON.stringify({ bestTimeSec: 67, samples });
  const key = 'project-stride:pb:' + old.id;
  store.set(key, raw);
  const restored = start();
  expect(restored.current).toMatchObject({ round: 1, ghost: { bestTimeSec: 67 } });
  expect(createPlayback(restored.current.ghost, compileTrack(event))).toBeUndefined();
  expect(restored.select('metre')).toBe(true);
  expect(restored.current).toMatchObject({
    ghost: { bestTimeSec: 72 },
    loadout: { style: 'pitch' },
  });
  expect(createPlayback(restored.current.ghost, compileTrack(old))).toBeUndefined();
  const wrongKey = 'project-stride:pb:' + METRE_RACE_ID;
  store.set(wrongKey, raw);
  const conflict = start();
  conflict.select('metre');
  expect(conflict.current.ghost).toBeNull();
  expect(conflict.status().recordMismatch).toBe(true);
  conflict.finish(63, samples);
  expect(store.get(wrongKey)).toBe(raw);
  expect(store.get(key)).toBe(raw);
  expect(conflict.select(2)).toBe(true);
});
