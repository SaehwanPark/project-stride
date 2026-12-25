import { asMps, asStamina, clampRatio01 } from '@shared/branded';
import { assertNever, err, ok, type Result } from '@shared/result';
import type {
  ResolvedStats,
  SkillSpec,
  SurfaceTable,
  SurfaceType,
  TuningError,
  TuningLoadout,
} from '@shared/types';
import { ALL_SURFACES } from '@shared/types';
import { SHOE_CATALOG, SKILL_CATALOG, STYLE_CATALOG } from './catalog';
import { SKILL_BUDGET_MAX } from './constants';

const BASE_TOP_SPEED = 20.5;
const BASE_ACCEL = 8.4;
const BASE_CORNER_GRIP = 1.0;
const BASE_STAMINA_MAX = 100;

export const resolveTuning = (
  loadout: TuningLoadout,
): Result<ResolvedStats, TuningError> => {
  const shoe = SHOE_CATALOG.find((s) => s.id === loadout.shoeId);
  if (!shoe) {
    return err({ tag: 'unknown_shoe', shoeId: loadout.shoeId });
  }

  const seen = new Set<string>();
  const skills: SkillSpec[] = [];
  let costUsed = 0;

  for (const skillId of loadout.skillIds) {
    if (seen.has(skillId)) {
      return err({ tag: 'duplicate_skill', skillId });
    }
    seen.add(skillId);
    const skill = SKILL_CATALOG.find((s) => s.id === skillId);
    if (!skill) {
      return err({ tag: 'unknown_skill', skillId });
    }
    costUsed += skill.cost;
    skills.push(skill);
  }

  if (costUsed > SKILL_BUDGET_MAX) {
    return err({
      tag: 'skill_budget_exceeded',
      used: costUsed,
      max: SKILL_BUDGET_MAX,
    });
  }

  const style = STYLE_CATALOG[loadout.style];
  let topSpeed = BASE_TOP_SPEED;
  let accel = BASE_ACCEL;
  let cornerGrip = BASE_CORNER_GRIP;
  let downhillBonus = 1.0;
  let staminaEfficiency = shoe.staminaEfficiency;

  switch (style.tag) {
    case 'pitch':
      accel += 1.55 * (1 + style.cadenceBonus);
      cornerGrip += style.cornerGripBonus;
      topSpeed -= 0.15;
      staminaEfficiency += 0.04;
      break;
    case 'stride':
      topSpeed += style.topSpeedBonus * 0.72;
      downhillBonus += style.downhillAccelBonus;
      accel -= 0.65;
      cornerGrip -= 0.12;
      break;
    case 'balanced':
      topSpeed += 0.35;
      accel += 0.45;
      cornerGrip += 0.05;
      staminaEfficiency += 0.02;
      break;
    default:
      return assertNever(style, 'RunningStyle');
  }

  // Shoe weight trade-off: lighter shoes boost accel/efficiency; heavier trail shoes hold grip.
  const weightDelta = shoe.weightKg - 0.22;
  accel -= weightDelta * 12;
  topSpeed -= weightDelta * 5;

  const surfaceGrip: Record<SurfaceType, number> = {
    asphalt: shoe.surfaceGrip.asphalt,
    dirt: shoe.surfaceGrip.dirt,
    turf: shoe.surfaceGrip.turf,
    shallow_water: shoe.surfaceGrip.shallow_water,
    stairs: shoe.surfaceGrip.stairs,
  };

  let avgOffroadGrip = 0;
  for (const s of ALL_SURFACES) {
    avgOffroadGrip += surfaceGrip[s];
  }
  avgOffroadGrip /= ALL_SURFACES.length;

  const staminaMax = asStamina(BASE_STAMINA_MAX * (0.94 + staminaEfficiency * 0.08));

  return ok({
    loadout,
    style,
    shoe,
    skills,
    skillCostUsed: costUsed,
    skillCostMax: SKILL_BUDGET_MAX,
    baseTopSpeed: asMps(topSpeed),
    accel,
    cornerGrip,
    staminaMax,
    staminaEfficiency,
    downhillBonus,
    surfaceGrip: surfaceGrip as SurfaceTable<number>,
    radar: {
      speed: clampRatio01((topSpeed - 18) / 5.0),
      accel: clampRatio01((accel - 6.5) / 4.5),
      corner: clampRatio01((cornerGrip - 0.78) / 0.5),
      stamina: clampRatio01((staminaEfficiency - 0.9) / 0.22),
      terrain: clampRatio01((avgOffroadGrip - 0.85) / 0.25),
    },
  });
};
