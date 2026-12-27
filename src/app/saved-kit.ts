import { asShoeId, asSkillId, type TuningLoadout } from '@shared/index';
import { resolveTuning, STYLE_CATALOG } from '@sim/index';

// Garage settings and a PB's historic equipment have the same schema.
// Only the garage may substitute today's defaults for invalid data.
export const savedKit = (value: unknown): TuningLoadout | null => {
  if (!value || typeof value !== 'object') return null;
  const { style, shoeId, skillIds } = value as Partial<TuningLoadout>;
  if (
    typeof style !== 'string' ||
    !Object.hasOwn(STYLE_CATALOG, style) ||
    typeof shoeId !== 'string' ||
    !Array.isArray(skillIds) ||
    !skillIds.every((id) => typeof id === 'string')
  )
    return null;
  const kit = { style, shoeId: asShoeId(shoeId), skillIds: skillIds.map(asSkillId) };
  return resolveTuning(kit).ok ? kit : null;
};
