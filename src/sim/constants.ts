export const SIM_HZ = 60;
export const SIM_DT = 1 / SIM_HZ;
export const DEFAULT_TRACK_SAMPLES = 360;
export const DEFAULT_BRANCH_SAMPLES = 96;
export const SKILL_BUDGET_MAX = 8;

/**
 * Single source of truth for gait stride length (meters per full 2-step cycle).
 * Shared by sim stridePhase progression and view gait-solver / VRM clip playback.
 */
export const GAIT_STRIDE_TABLE = {
  jogStrideLen: 3.2,
  driveStrideLen: 5.6,
  sprintStrideLen: 7.6,
  jogNominalCps: 1.5,
  driveNominalCps: 2.25,
  sprintNominalCps: 2.76,
  styleScale: {
    pitch: 0.88,
    balanced: 1.0,
    stride: 1.12,
  },
} as const;

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const smoothstep01 = (e0: number, e1: number, x: number): number => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

export const computeBlendedStrideMeta = (
  groundSpeed: number,
  style: 'pitch' | 'balanced' | 'stride' = 'balanced',
): {
  readonly jog: number;
  readonly runDrive: number;
  readonly fullSprint: number;
  readonly strideLen: number;
  readonly cyclesPerSec: number;
  readonly nominalCps: number;
} => {
  const tRun = smoothstep01(5.5, 11.5, groundSpeed);
  const tSprint = smoothstep01(16.0, 21.0, groundSpeed);
  const jog = 1 - tRun;
  const runDrive = tRun * (1 - tSprint);
  const fullSprint = tSprint;
  const baseStride =
    jog * GAIT_STRIDE_TABLE.jogStrideLen +
    runDrive * GAIT_STRIDE_TABLE.driveStrideLen +
    fullSprint * GAIT_STRIDE_TABLE.sprintStrideLen;
  const strideLen = baseStride * GAIT_STRIDE_TABLE.styleScale[style];
  const nominalCps =
    jog * GAIT_STRIDE_TABLE.jogNominalCps +
    runDrive * GAIT_STRIDE_TABLE.driveNominalCps +
    fullSprint * GAIT_STRIDE_TABLE.sprintNominalCps;
  const cyclesPerSec = groundSpeed < 0.25 ? 0 : groundSpeed / Math.max(1.0, strideLen);
  return { jog, runDrive, fullSprint, strideLen, cyclesPerSec, nominalCps };
};

export const SURFACE_BASE_DRAG = {
  asphalt: 1.0,
  dirt: 0.9,
  turf: 0.93,
  shallow_water: 0.8,
  stairs: 0.84,
} as const;

export const SURFACE_STAMINA_MULT = {
  asphalt: 1.0,
  dirt: 1.12,
  turf: 1.06,
  shallow_water: 1.32,
  stairs: 1.24,
} as const;
