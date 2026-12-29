import {
  asMeters,
  type DomainEvent,
  type RunnerSnapshot,
  type Vec3,
  type WorldSnapshot,
} from '@shared/index';
import { COURSE_SCALE } from '@sim/course-scale';
import { compileFloor, floorContact } from '@sim/ground';
import { courseDecks } from '@sim/junctions';
import { joinBank, type CompiledTrack, type SplineSample } from '@sim/track-math';
import { interpolateSampleAtS, trackToWorldPos } from '@sim/track-sampling';
import { treadPoint } from '@sim/tread';
import type { PersonalBest } from './personal-best';

type Stamp = Extract<DomainEvent, { tag: 'footstep' }>;

const centre = ({ x, y, z }: Vec3): Vec3 => ({
  x: x * COURSE_SCALE,
  y: y * COURSE_SCALE,
  z: z * COURSE_SCALE,
});
const line = (samples: readonly SplineSample[]) =>
  samples.map((s) => ({ ...s, position: centre(s.position) }));

// Build a stationary second embedding of the course. Official stations,
// widths, banks and material coordinates stay attached to the same samples.
// Recut fork noses at the actual new rim intersection, then index those
// exact triangles for the shoes. Never change the physics track or race s.
export function courseSpace(course: CompiledTrack) {
  // The measured edition already uses the surveyed road, including
  // junction triangles, recorded splits and contact points.
  if (course.metric.kind === 'metre') {
    return {
      track: course,
      race: (race: WorldSnapshot) => race,
      record: (record: PersonalBest | undefined) => record,
    };
  }
  const samples = line(course.samples);
  const serviceRoad = line(course.serviceRoad);
  const branchList = course.branchList.map((b) => {
    const start = interpolateSampleAtS(samples, b.forkS);
    const end = interpolateSampleAtS(samples, b.mergeS);
    // Width is still measured in body metres. The shared bank runs
    // farther along the official line before the two shoulders part.
    const joined = line(b.samples).map((sample) => {
      const back = b.length - sample.s;
      if (Math.min(sample.s, back) >= 52 / COURSE_SCALE) return sample;
      return joinBank(sample, samples, sample.s < back ? start : end, COURSE_SCALE);
    });
    return { ...b, samples: joined };
  });
  const decks = courseDecks(samples, branchList, course.metric);
  if (serviceRoad.length) decks.push(...courseDecks(serviceRoad, [], course.metric));
  const track: CompiledTrack = {
    ...course,
    samples,
    serviceRoad,
    branchList,
    branches: new Map(branchList.map((b) => [b.id, b])),
    decks,
    // Include points on a shared triangle edge despite floating-point rounding.
    floor: compileFloor(decks, 1e-9),
  };

  // A strike may be in a previous tick, on another route or beyond the
  // finish. Project it from its own cross-section, never a moving runner.
  const stamp = (event: Stamp): Stamp => {
    if (!event.landing) return event;
    const { branch, s, d } = event.landing;
    const lane = branch === null ? serviceRoad : (track.branches.get(branch)?.samples ?? samples);
    const hit = interpolateSampleAtS(lane, s);
    const pad = hit.surface === 'stairs' ? treadPoint(lane, hit, d) : trackToWorldPos(hit, d);
    const height = floorContact(track.floor, pad)?.height ?? pad.y;
    return { ...event, contact: { ...pad, y: height } };
  };
  const runner = (r: RunnerSnapshot): RunnerSnapshot => {
    // P = centre + d * right. Preserve all lateral spacing and the bank,
    // also on the interpolated samples either side of a merge.
    const p = centre(r.worldPos);
    const width = r.d * (1 - COURSE_SCALE);
    const worldPos = {
      x: p.x + r.right.x * width,
      y: p.y + r.right.y * width,
      z: p.z + r.right.z * width,
    };
    const branch = track.branches.get(r.branchId);
    if (branch) {
      const road = interpolateSampleAtS(branch.samples, r.s + (r.pathOffset ?? 0));
      worldPos.y = road.position.y + r.d * road.right.y;
    }
    return {
      ...r,
      worldPos,
      groundHeight: asMeters(floorContact(track.floor, worldPos)?.height ?? worldPos.y),
      lastContact: r.lastContact && stamp(r.lastContact),
    };
  };
  return {
    track,
    race: (race: WorldSnapshot): WorldSnapshot => ({
      ...race,
      runners: race.runners.map(runner),
      events: race.events.map((e) => (e.tag === 'footstep' ? stamp(e) : e)),
    }),
    record: (pb: PersonalBest | undefined) =>
      pb && {
        ...pb,
        player: runner(pb.player),
        field: pb.field.map(runner),
      },
  };
}
