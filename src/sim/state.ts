import type {
  BranchId,
  Meters,
  MetersPerSec,
  Radians,
  Ratio01,
  RunnerId,
  Stamina,
  Tick,
} from '@shared/branded';
import type {
  AeroState,
  DomainEvent,
  LocomotionMode,
  ResolvedStats,
  RivalStrategy,
  SkillId,
  SurfaceType,
  Vec3,
} from '@shared/index';
import type { FinishEntry, StrideLoad, TreadGoal } from '@shared/snapshot';
import type { PrngState } from './prng';

export interface OccupiedLine {
  readonly d: Meters;
  readonly velocity: MetersPerSec;
  /** A local stagger between diverging paths. Never used for ranking. */
  readonly offset: Meters;
  readonly drift: MetersPerSec;
}

export interface RunnerState {
  readonly id: RunnerId;
  readonly name: string;
  readonly isPlayer: boolean;
  readonly strategy: RivalStrategy;
  readonly colorHex: number;
  readonly accentHex: number;
  readonly stats: ResolvedStats;
  readonly s: Meters;
  /** Steering line used for route decisions, slipstream and AI intent. */
  readonly d: Meters;
  /** Actual path while making room for a nearby runner. */
  readonly avoidance?: OccupiedLine;
  readonly treadGoal?: TreadGoal;
  readonly branchId: BranchId;
  readonly lap: number;
  readonly speed: MetersPerSec;
  readonly lateralVel: number;
  readonly steerSmoothed: number;
  readonly leanAngle: Radians;
  readonly headingYaw: Radians;
  readonly worldPos: Vec3;
  readonly forward: Vec3;
  readonly up: Vec3;
  readonly right: Vec3;
  readonly bankAngle: Radians;
  readonly slope: number;
  readonly surface: SurfaceType;
  readonly stamina: Stamina;
  readonly spurtHeld: boolean;
  readonly zoneCharge: Ratio01;
  readonly locomotion: LocomotionMode;
  readonly aero: AeroState;
  readonly rank: number;
  readonly finishTick: Tick | null;
  readonly finishEntry?: FinishEntry;
  readonly stridePhase: Radians;
  /** Continuous breath count. The whole part marks a new exhale. */
  readonly breathCount: number;
  readonly recovery: Ratio01;
  readonly strideLoad?: StrideLoad;
  readonly lastContact?: Extract<DomainEvent, { tag: 'footstep' }>;
  readonly activeSkillTicks: Tick;
  readonly activeSkillSpeedBonus: number;
  readonly activeSkillStaminaSave: number;
  readonly activeSkillLabel: string | null;
  readonly usedSkillIds: readonly SkillId[];
  readonly cornerExitBoostTicks: number;
  /** Half-cycle of the first push after a corner, including a footfall on the exit tick. */
  readonly cornerExitStep: number | null;
  readonly cornerLeanHeldTicks: number;
  readonly draftCooldownTicks: number;
  readonly lastFootstepHalfCycle: number;
  readonly groundHeight: Meters;
  readonly raceTimeBias: number;
}

export interface SimState {
  readonly tick: Tick;
  readonly prng: PrngState;
  readonly runners: readonly RunnerState[];
  readonly raceFinished: boolean;
}
