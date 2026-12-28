import { BufferGeometry, MeshStandardMaterial, Scene, ShaderLib, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { NEUTRAL_INPUT } from '@shared/index';
import {
  buildWorldSnapshot,
  compileTrack,
  createInitialSimState,
  DEFAULT_LOADOUT,
  stepRaceFrame,
  TEST_OVAL_STAGE,
} from '@sim/index';
import { COURSE_SCALE } from '@sim/course-scale';
import { courseSpace } from '@view/course-space';
import { footEffects } from '@view/ground/impact';
import { soleShade } from '@view/ground/sole-shade';

it('keeps the rail, material and old contact in one fixed coordinate system', () => {
  const course = compileTrack(TEST_OVAL_STAGE);
  const stage = courseSpace(course);
  const from = course.samples[23]!;
  const to = stage.track.samples[23]!;
  expect(to.width).toBe(from.width);
  expect(to.s).toBe(from.s);
  expect(to.position.z).toBeCloseTo(from.position.z * COURSE_SCALE);
  const start = createInitialSimState({
    track: course,
    seed: 11,
    playerLoadout: DEFAULT_LOADOUT,
    rivalCount: 0,
  });
  const { nextState, events } = stepRaceFrame(start, { ...NEUTRAL_INPUT, throttle: 1 }, course);
  const race = buildWorldSnapshot(nextState, course, events);
  const visible = stage.race(race);
  const step = visible.events.find((e) => e.tag === 'footstep')!;
  expect(step.contact).toEqual(visible.runners[0]!.lastContact!.contact);
  expect(step.contact).not.toEqual(race.runners[0]!.lastContact!.contact);
  const scene = new Scene();
  const dust = footEffects(scene, new BufferGeometry(), '', '');
  dust.strike(step, false);
  const mark = scene.children[0]!;
  const before = mark.position.clone();
  const later = stage.race({
    ...race,
    runners: race.runners.map((r) => ({
      ...r,
      worldPos: new Vector3().copy(r.worldPos).addScalar(4),
    })),
  });
  dust.advance(0.21);
  expect(later.runners[0]!.lastContact!.contact).toEqual(step.contact);
  expect(mark.visible).toBe(true);
  expect(mark.position).toEqual(before);
  dust.dispose();
});

it('shades the rubber without replacing any road texture coordinates', () => {
  const road = new MeshStandardMaterial();
  soleShade([road]);
  const shader = { ...ShaderLib.standard, uniforms: {} };
  type Args = Parameters<typeof road.onBeforeCompile>;
  road.onBeforeCompile(shader as Args[0], {} as Args[1]);
  expect(shader.fragmentShader).toContain('ambientUnderFeet(stridePoint)');
  // No replacement sample in either shader, including auxiliary maps.
  for (const source of ['vertexShader', 'fragmentShader'] as const) {
    const uv = (value: string) =>
      value.split('\n').filter((line) => /uv|map_fragment|texture2D/i.test(line));
    expect(uv(shader[source])).toEqual(uv(ShaderLib.standard[source]));
  }
  road.dispose();
});
