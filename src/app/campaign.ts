import {
  asShoeId,
  asSkillId,
  parseStageDefinition,
  type StageDefinition,
  type TuningLoadout,
} from '@shared/index';
import { DEFAULT_LOADOUT, resolveTuning, STYLE_CATALOG, TEST_OVAL_STAGE } from '@sim/index';
import { parseGhostRecord, type GhostRecord, type GhostSample } from './ghost-store';

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
type Round = 1 | 2;
interface Entry {
  readonly round: Round | null;
  readonly stage: StageDefinition;
  loadout: TuningLoadout;
  ghost: GhostRecord | null;
}

const parseKit = (raw: string | null): TuningLoadout => {
  if (!raw) return DEFAULT_LOADOUT;
  try {
    const { style, shoeId, skillIds } = JSON.parse(raw) as Partial<TuningLoadout>;
    if (
      typeof style !== 'string' ||
      !Object.hasOwn(STYLE_CATALOG, style) ||
      typeof shoeId !== 'string' ||
      !Array.isArray(skillIds) ||
      !skillIds.every((id) => typeof id === 'string')
    )
      return DEFAULT_LOADOUT;
    const kit = { style, shoeId: asShoeId(shoeId), skillIds: skillIds.map(asSkillId) };
    return resolveTuning(kit).ok ? kit : DEFAULT_LOADOUT;
  } catch {
    return DEFAULT_LOADOUT;
  }
};

const stageKey = 'project-stride:stage';
const pbKey = (stage: StageDefinition) => 'project-stride:pb:' + stage.id;
const kitKey = (stage: StageDefinition) => 'project-stride:loadout:' + stage.id;

export const createCampaign = (
  coast: StageDefinition | null,
  harbor: StageDefinition | null,
  storage: StoragePort,
) => {
  let sessionOnly = false;
  const read = (key: string) => {
    try {
      return storage.getItem(key);
    } catch {
      sessionOnly = true;
      return null;
    }
  };
  const save = (key: string, value: string) => {
    try {
      storage.setItem(key, value);
    } catch {
      sessionOnly = true;
    }
  };
  const enter = (stage: StageDefinition, round: Round): Entry => ({
    stage,
    round,
    loadout: parseKit(read(kitKey(stage))),
    ghost: parseGhostRecord(stage.id, read(pbKey(stage))),
  });
  const first = coast && enter(coast, 1);
  const second = harbor && enter(harbor, 2);
  const practice = (stage: StageDefinition, loadout: TuningLoadout): Entry => ({
    stage,
    round: null,
    loadout,
    ghost: null,
  });
  let active =
    second && first?.ghost && read(stageKey) === second.stage.id
      ? second
      : (first ?? practice(TEST_OVAL_STAGE, DEFAULT_LOADOUT));

  return {
    get current(): Readonly<Entry> {
      return active;
    },
    status() {
      return {
        round: active.round,
        coastAvailable: first !== null,
        harborAvailable: second !== null,
        unlocked: !!first?.ghost,
        sessionOnly,
      };
    },
    select(round: Round) {
      const target = round === 1 ? first : first?.ghost && second;
      if (!target || target === active) return false;
      active = target;
      save(stageKey, target.stage.id);
      return true;
    },
    // Editor data can reuse an official id. It never earns or overwrites tour progress.
    practice(stage: StageDefinition) {
      active = practice(stage, active.loadout);
    },
    equip(loadout: TuningLoadout) {
      active.loadout = loadout;
      if (active.round) save(kitKey(active.stage), JSON.stringify(loadout));
    },
    finish(time: number | null, samples: readonly GhostSample[]) {
      // A different tab can set a faster record while this race is running.
      if (active.round && time !== null) {
        const saved = parseGhostRecord(active.stage.id, read(pbKey(active.stage)));
        if (saved && (!active.ghost || saved.bestTimeSec < active.ghost.bestTimeSec)) {
          active.ghost = saved;
        }
      }
      const previous = active.ghost?.bestTimeSec ?? null;
      if (time === null || !Number.isFinite(time) || time <= 0 || !samples.length) return previous;
      if (previous !== null && previous <= time) return previous;
      active.ghost = {
        stageId: active.stage.id,
        bestTimeSec: time,
        savedAtIso: new Date().toISOString(),
        samples,
        startAt: 0,
      };
      if (active.round) save(pbKey(active.stage), JSON.stringify(active.ghost));
      return previous;
    },
  };
};

const fetchStage = async (id: string): Promise<StageDefinition | null> => {
  try {
    const response = await fetch('/assets/stages/' + id + '.json');
    if (!response.ok) return null;
    const parsed = parseStageDefinition(await response.json());
    return parsed.ok && parsed.value.id === id ? parsed.value : null;
  } catch {
    return null;
  }
};

export const loadCampaign = async () => {
  const [coast, harbor] = await Promise.all([
    fetchStage('coastal-shrine'),
    fetchStage('sunset-harbor'),
  ]);
  return createCampaign(coast, harbor, {
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
  });
};
