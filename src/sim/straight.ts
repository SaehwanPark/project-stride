import {
  asMeters,
  asMps,
  asRadians,
  asStageId,
  asTick,
  clampRatio01,
  type RunnerSnapshot,
  type WorldSnapshot,
} from '@shared/index';
import { DEFAULT_LOADOUT } from './catalog';
import { SIM_HZ } from './constants';
import type { IsolStride } from './isol-stride';
import {
  compileTrack,
  headingYawFromForward,
  interpolateSampleAtS,
  trackToWorldPos,
} from './track-math';
import { buildWorldSnapshot, createInitialSimState } from './world';

// A timed flying pass on a level deck. Station, mesh and stride all use metres.
// No campaign, entry boost, result, replay or ghost is produced here.
export const straight = {
  speed: 10.5,
  cyclesPerSec: 2.28,
  contactSec: 0.085,
  lead: 0.439,
  width: 0.062,
  start: 32,
  lane: 4,
  seconds: 10,
} as const;
const { speed, cyclesPerSec, contactSec, lead, width, start, lane, seconds } = straight;
const strideLen = speed / cyclesPerSec;
export const straightStride: IsolStride = {
  fatigue: 0,
  braking: 0,
  jog: 0,
  runDrive: 0,
  fullSprint: 1,
  nominalCps: cyclesPerSec,
  cyclesPerSec,
  stance: cyclesPerSec * contactSec,
  strideLen,
  travel: speed * contactSec,
  bodyStride: strideLen,
  lead,
  width,
};

export function straightPass() {
  const track = compileTrack({
    id: asStageId('isol-straight'),
    nameKo: '한이솔 직선 주행',
    nameEn: 'Flying straight',
    descriptionKo: '한이솔의 정속 주행을 보는 실거리 직선 구간',
    laps: 1,
    biome: 'test_oval',
    points: [0, -60, -120, -180].map((z) => ({
      position: { x: 0, y: 0, z },
      width: asMeters(14),
      bank: asRadians(0),
    })),
    surfaces: [{ startT: 0, endT: 1, surface: 'asphalt' }],
    tunnels: [],
    branches: [],
    props: [],
  });
  const state = createInitialSimState({
    track,
    seed: 88,
    playerLoadout: DEFAULT_LOADOUT,
    rivalCount: 0,
  });
  const base = buildWorldSnapshot(state, track, []);
  const player = base.runners[0]!;
  const at = (station: number) => interpolateSampleAtS(track.samples, station);

  // Resolve each support once at the fractional instant of impact. Using
  // the first whole tick would displace the pad by up to 17.5 cm.
  const impacts = Array.from(
    { length: 1 + Math.floor(seconds * cyclesPerSec * 2) },
    (_, step): NonNullable<RunnerSnapshot['lastContact']> => {
      const left = step % 2 === 0;
      const s = start + (step * strideLen) / 2 + lead;
      const d = lane + (left ? -width : width);
      const pad = at(s);
      return {
        tag: 'footstep',
        runnerId: player.id,
        shoeId: player.shoeId,
        cycle: Math.floor(step / 2),
        foot: left ? 'left' : 'right',
        stance: straightStride.stance,
        surface: pad.surface,
        surfaceBoost: false,
        pushOff: null,
        intensity: clampRatio01(1),
        tick: asTick(Math.ceil((step * SIM_HZ) / (2 * cyclesPerSec))),
        landing: { branch: player.branchId, s, d },
        contact: trackToWorldPos(pad, d),
        up: pad.up,
        forward: pad.forward,
      };
    },
  );
  function sample(time: number): WorldSnapshot {
    const elapsedSec = Math.min(seconds, Math.max(0, time));
    const cycles = elapsedSec * cyclesPerSec;
    const tick = asTick(elapsedSec * SIM_HZ + 1e-9);
    const road = at(start + elapsedSec * speed);
    const { s, forward, up, right, slope, surface } = road;
    const worldPos = trackToWorldPos(road, lane);
    const runner: RunnerSnapshot = {
      ...player,
      s,
      d: asMeters(lane),
      forward,
      up,
      right,
      slope,
      surface,
      worldPos,
      headingYaw: headingYawFromForward(forward),
      groundHeight: asMeters(worldPos.y),
      speed: asMps(speed),
      progress01: clampRatio01(s / track.totalLength),
      stridePhase: asRadians(cycles * Math.PI * 2),
      breathCount: cycles * 0.5,
      lastContact: impacts[Math.floor(cycles * 2)],
    };
    return { ...base, tick, elapsedSec, runners: [runner] };
  }
  return { track, sample };
}
