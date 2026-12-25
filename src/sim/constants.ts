export const SIM_HZ = 60;
export const SIM_DT = 1 / SIM_HZ;
export const DEFAULT_TRACK_SAMPLES = 360;
export const DEFAULT_BRANCH_SAMPLES = 96;
export const SKILL_BUDGET_MAX = 8;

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
