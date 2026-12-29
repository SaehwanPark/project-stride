import {
  asMeters,
  asMps,
  asRadians,
  asRunnerId,
  asShoeId,
  asSkillId,
  asTick,
  clampRatio01,
  MAIN_BRANCH_ID,
} from '@shared/branded';
import type {
  DomainEvent,
  InputFrame,
  RivalStrategy,
  RunnerId,
  RunnerSnapshot,
  StyleTag,
  TuningLoadout,
  WorldSnapshot,
} from '@shared/index';
import { SIM_DT } from './constants';
import { formation } from './physics/passing-line';
import { passProximity } from './physics/shoulder';
import { stepRunner } from './physics/step-runner';
import { zoneStatus } from './physics/zone';
import { createPrng, nextRange } from './prng';
import type { RunnerState, SimState } from './state';
import {
  effectiveMainS,
  headingYawFromForward,
  sampleTrackAt,
  trackToWorldPos,
  type CompiledTrack,
} from './track-math';
import { resolveTuning } from './tuning-solver';
import { DEFAULT_LOADOUT } from './catalog';

export interface StepOutcome {
  readonly nextState: SimState;
  readonly events: readonly DomainEvent[];
}

export type StepWorld = (
  state: SimState,
  inputs: ReadonlyMap<RunnerId, InputFrame>,
  track: CompiledTrack,
) => StepOutcome;

interface RivalPreset {
  readonly name: string;
  readonly strategy: RivalStrategy;
  readonly style: StyleTag;
  readonly shoeId: string;
  readonly skillIds: readonly string[];
  readonly colorHex: number;
  readonly accentHex: number;
}

const RIVAL_PRESETS: readonly RivalPreset[] = [
  {
    name: '아오이 스칼렛',
    strategy: 'front_runner',
    style: 'pitch',
    shoeId: 'aero_carbon',
    skillIds: ['apex_snap', 'hill_grit'],
    colorHex: 0xff5a6e,
    accentHex: 0xfff0f2,
  },
  {
    name: '카제노 미나',
    strategy: 'pace_chaser',
    style: 'balanced',
    shoeId: 'tempo_hybrid',
    skillIds: ['water_cleave', 'draft_master'],
    colorHex: 0x3162e7,
    accentHex: 0xe0f2fe,
  },
  {
    name: '시라유키 렌',
    strategy: 'late_surger',
    style: 'stride',
    shoeId: 'aero_carbon',
    skillIds: ['final_drive', 'downhill_glide'],
    colorHex: 0xa78bfa,
    accentHex: 0xf3e8ff,
  },
  {
    name: '쿠로사키 카이',
    strategy: 'end_closer',
    style: 'stride',
    shoeId: 'trail_spike',
    skillIds: ['final_drive', 'shrine_rhythm'],
    colorHex: 0xfbbf24,
    accentHex: 0xfffbeb,
  },
  {
    name: '하야세 소라',
    strategy: 'front_runner',
    style: 'pitch',
    shoeId: 'hydro_runner',
    skillIds: ['water_cleave', 'apex_snap'],
    colorHex: 0x71c624,
    accentHex: 0xccfbf1,
  },
  {
    name: '타카네 유즈',
    strategy: 'pace_chaser',
    style: 'balanced',
    shoeId: 'trail_spike',
    skillIds: ['hill_grit', 'shrine_rhythm'],
    colorHex: 0xfb923c,
    accentHex: 0xffedd5,
  },
  {
    name: '히노모토 아키',
    strategy: 'late_surger',
    style: 'pitch',
    shoeId: 'tempo_hybrid',
    skillIds: ['draft_master', 'apex_snap'],
    colorHex: 0xf472b6,
    accentHex: 0xfce7f3,
  },
  {
    name: '츠키시로 노아',
    strategy: 'end_closer',
    style: 'balanced',
    shoeId: 'hydro_runner',
    skillIds: ['downhill_glide', 'final_drive'],
    colorHex: 0x818cf8,
    accentHex: 0xe0e7ff,
  },
  {
    name: '마츠바라 하루',
    strategy: 'pace_chaser',
    style: 'stride',
    shoeId: 'tempo_hybrid',
    skillIds: ['hill_grit', 'downhill_glide'],
    colorHex: 0x4ade80,
    accentHex: 0xdcfce7,
  },
  {
    name: '세토우치 린',
    strategy: 'late_surger',
    style: 'balanced',
    shoeId: 'trail_spike',
    skillIds: ['water_cleave', 'shrine_rhythm'],
    colorHex: 0xf87171,
    accentHex: 0xfee2e2,
  },
];

export interface CreateWorldOptions {
  readonly track: CompiledTrack;
  readonly seed: number;
  readonly playerLoadout: TuningLoadout;
  readonly rivalCount: number;
  readonly playerName?: string;
}

export const createInitialSimState = (options: CreateWorldOptions): SimState => {
  const { track, seed, playerLoadout, rivalCount } = options;
  let prng = createPrng(seed);
  const startSample = sampleTrackAt(track, MAIN_BRANCH_ID, 0);

  const playerResolved = resolveTuning(playerLoadout);
  const playerStats = playerResolved.ok
    ? playerResolved.value
    : (() => {
        const fb = resolveTuning(DEFAULT_LOADOUT);
        if (!fb.ok) throw new Error('Default loadout must always resolve');
        return fb.value;
      })();

  const totalRunners = 1 + Math.max(0, Math.min(RIVAL_PRESETS.length, rivalCount));
  const runners: RunnerState[] = [];

  for (let i = 0; i < totalRunners; i++) {
    const isPlayer = i === 0;
    const preset = isPlayer ? null : RIVAL_PRESETS[i - 1]!;
    const id = asRunnerId(isPlayer ? 'player' : `rival_${i}`);
    const name = isPlayer ? (options.playerName ?? '한이솔') : preset!.name;

    const loadout: TuningLoadout = isPlayer
      ? playerLoadout
      : {
          style: preset!.style,
          shoeId: asShoeId(preset!.shoeId),
          skillIds: preset!.skillIds.map((sid) => asSkillId(sid)),
        };

    const statsResult = resolveTuning(loadout);
    const stats = statsResult.ok ? statsResult.value : playerStats;

    // Staggered starting grid across track width with clear player camera sightline
    const row = Math.floor(i / 4);
    const col = i % 4;
    const spread = Math.min(2.7, (startSample.width as number) / 4.8);
    const rowOffset = row % 2 === 1 ? spread * 0.52 : 0;
    const line = [-0.85, -5.95, 2.55, -4.25, 0.85, 5.95, -2.55, 4.25];
    const d = track.metric.kind === 'metre'
      ? line[i] ?? 0
      : isPlayer ? 0 : (col - 1.5) * spread + rowOffset + (Math.abs((col - 1.5) * spread + rowOffset) < 1.3 ? 1.85 : 0);
    const startS = track.metric.kind === 'metre' ? 0 : isPlayer ? 4.5 : Math.max(2, 9.2 - row * 2.8);
    const sample = sampleTrackAt(track, MAIN_BRANCH_ID, startS);

    const biasStep = nextRange(prng, isPlayer ? 1.0 : 0.968, isPlayer ? 1.0 : 1.028);
    prng = biasStep.next;

    runners.push({
      id,
      name,
      isPlayer,
      strategy: isPlayer ? 'pace_chaser' : preset!.strategy,
      colorHex: isPlayer ? 0x06b6d4 : preset!.colorHex,
      accentHex: isPlayer ? 0xfef08a : preset!.accentHex,
      stats,
      s: asMeters(startS),
      d: asMeters(d),
      branchId: MAIN_BRANCH_ID,
      lap: 1,
      speed: asMps(0),
      lateralVel: 0,
      steerSmoothed: 0,
      leanAngle: asRadians(0),
      headingYaw: headingYawFromForward(sample.forward),
      worldPos: trackToWorldPos(sample, d),
      forward: sample.forward,
      up: sample.up,
      right: sample.right,
      bankAngle: sample.bank,
      slope: sample.slope,
      surface: sample.surface,
      stamina: stats.staminaMax,
      spurtHeld: false,
      zoneCharge: clampRatio01(0.25),
      locomotion: { tag: 'cruising' },
      aero: { tag: 'clean_air' },
      rank: i + 1,
      finishTick: null,
      stridePhase: asRadians(0),
      breathCount: 0,
      recovery: clampRatio01(0),
      activeSkillTicks: asTick(0),
      activeSkillSpeedBonus: 0,
      activeSkillStaminaSave: 0,
      activeSkillLabel: null,
      usedSkillIds: [],
      cornerExitBoostTicks: 0,
      cornerExitStep: null,
      cornerLeanHeldTicks: 0,
      draftCooldownTicks: 0,
      lastFootstepHalfCycle: 0,
      groundHeight: asMeters(sample.position.y),
      raceTimeBias: biasStep.value,
    });
  }

  return {
    tick: asTick(0),
    prng,
    runners,
    raceFinished: false,
  };
};

const runnerCourseScore = (r: RunnerState, track: CompiledTrack): number => {
  if (r.finishTick !== null) {
    return 1_000_000 - (r.finishTick as number) * 10 + (1 - r.rank * 0.001);
  }
  return (
    (r.lap - 1) * (track.totalLength as number) +
    effectiveMainS(track, r.branchId, r.s)
  );
};

export const stepWorld: StepWorld = (state, inputs, track) => {
  const nextTick = asTick((state.tick as number) + 1);
  const events: DomainEvent[] = [];
  const nextRunners: RunnerState[] = [];

  const lanes = formation(state.runners, track);
  for (const runner of state.runners) {
    const input = inputs.get(runner.id) ?? {
      steer: 0,
      throttle: 0,
      brake: 0,
      spurt: false,
      leanOrDraft: false,
      lookYaw: asRadians(0),
    };
    const outcome = stepRunner(runner, input, {
      tick: nextTick,
      track,
      allRunners: state.runners,
      lane: lanes.get(runner.id),
    });
    nextRunners.push(outcome.runner);
    events.push(...outcome.events);
  }

  // Recompute rankings and emit overtake + finish events
  const prevRanks = new Map<RunnerId, number>();
  for (const r of state.runners) {
    prevRanks.set(r.id, r.rank);
  }

  const sorted = [...nextRunners].sort(
    (a, b) => runnerCourseScore(b, track) - runnerCourseScore(a, track),
  );
  const rankMap = new Map<RunnerId, number>();
  sorted.forEach((r, idx) => rankMap.set(r.id, idx + 1));

  const rankedRunners = nextRunners.map((r) => {
    const newRank = rankMap.get(r.id) ?? r.rank;
    const oldRank = prevRanks.get(r.id) ?? r.rank;
    const prevRunner = state.runners.find((pr) => pr.id === r.id);

    if (prevRunner && prevRunner.finishTick === null && r.finishTick !== null) {
      events.push({
        tag: 'runner_finished',
        runnerId: r.id,
        rank: newRank,
        finishTick: r.finishTick,
      });
    } else if (newRank < oldRank && r.finishTick === null) {
      const passed = sorted.find((candidate) => (rankMap.get(candidate.id) ?? 0) === newRank + 1);
      if (passed) {
        events.push({
          tag: 'overtake',
          passerId: r.id,
          passedId: passed.id,
          ...(track.metric.kind === 'metre' ? { proximity: passProximity(r, passed) } : {}),
          newRank,
          tick: nextTick,
        });
      }
    }

    return newRank === r.rank ? r : { ...r, rank: newRank };
  });

  const player = rankedRunners.find((r) => r.isPlayer);
  const raceFinished =
    player !== undefined
      ? player.finishTick !== null
      : rankedRunners.every((r) => r.finishTick !== null);

  return {
    nextState: {
      tick: nextTick,
      prng: state.prng,
      runners: rankedRunners,
      raceFinished,
    },
    events,
  };
};

export const buildWorldSnapshot = (
  state: SimState,
  track: CompiledTrack,
  events: readonly DomainEvent[],
): WorldSnapshot => {
  const totalCourseLen = (track.totalLength as number) * track.laps;
  const runners: RunnerSnapshot[] = state.runners.map((r) => {
    const currMainS =
      (r.lap - 1) * (track.totalLength as number) +
      effectiveMainS(track, r.branchId, r.s);
    return {
      id: r.id,
      shoeId: r.stats.shoe.id,
      style: r.stats.style.tag,
      name: r.name,
      isPlayer: r.isPlayer,
      strategy: r.strategy,
      colorHex: r.colorHex,
      accentHex: r.accentHex,
      s: r.s,
      pathOffset: r.avoidance?.offset,
      treadGoal: r.treadGoal,
      d: r.avoidance?.d ?? r.d,
      branchId: r.branchId,
      progress01: clampRatio01(currMainS / Math.max(1, totalCourseLen)),
      speed: r.speed,
      lateralVel: r.avoidance?.velocity ?? asMps(r.lateralVel),
      headingYaw: r.headingYaw,
      leanAngle: r.leanAngle,
      worldPos: r.worldPos,
      forward: r.forward,
      up: r.up,
      right: r.right,
      bankAngle: r.bankAngle,
      slope: r.slope,
      surface: r.surface,
      stamina: r.stamina,
      staminaMax: r.stats.staminaMax,
      zoneCharge: r.zoneCharge,
      zoneStatus: zoneStatus(r),
      locomotion: r.locomotion,
      aero: r.aero,
      rank: r.rank,
      lap: r.lap,
      finishTick: r.finishTick,
      finishEntry: r.finishEntry,
      stridePhase: r.stridePhase,
      breathCount: r.breathCount,
      recovery: r.recovery,
      strideLoad: r.strideLoad,
      cornerExitBoostTicks: r.cornerExitBoostTicks,
      cornerExitStep: r.cornerExitStep,
      lastContact: r.lastContact,
      activeSkillTicks: r.activeSkillTicks,
      activeSkillLabel: r.activeSkillLabel,
      groundHeight: r.groundHeight,
    };
  });

  return {
    tick: state.tick,
    elapsedSec: (state.tick as number) * SIM_DT,
    stageId: track.id,
    totalLength: asMeters((track.totalLength as number) * track.laps),
    totalLaps: track.laps,
    raceFinished: state.raceFinished,
    runners,
    events,
  };
};
