import {
  parseStageDefinition,
  type RaceEntry,
  type StageDefinition,
  type TuningLoadout,
} from '@shared/index';
import { DEFAULT_LOADOUT, TEST_OVAL_STAGE } from '@sim/index';
import { METRE_RACE_ID } from '@sim/course-scale';
import { savedKit } from './saved-kit';
import type { RecordedRun } from './personal-record';
import { parseGhostRecord, type GhostRecord, type GhostSample } from './ghost-store';

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
interface Entry {
  readonly round: RaceEntry | null;
  readonly stage: StageDefinition;
  loadout: TuningLoadout;
  ghost: GhostRecord | null;
  recordMismatch?: boolean;
}

const parseKit = (raw: string | null): TuningLoadout => {
  if (!raw) return DEFAULT_LOADOUT;
  try {
    return savedKit(JSON.parse(raw)) ?? DEFAULT_LOADOUT;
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
  measured: StageDefinition | null = null,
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
  const enter = (stage: StageDefinition, round: RaceEntry): Entry => {
    const raw = read(pbKey(stage));
    const ghost = parseGhostRecord(stage.id, raw);
    return {
      stage,
      round,
      loadout: parseKit(read(kitKey(stage))),
      ghost,
      recordMismatch: round === 'metre' && raw !== null && !ghost,
    };
  };
  const first = coast && enter(coast, 1);
  const second = harbor && enter(harbor, 2);
  const metre = measured?.id === METRE_RACE_ID ? enter(measured, 'metre') : null;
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

  let lastTour = active;
  return {
    get current(): Readonly<Entry> {
      return active;
    },
    status() {
      return {
        round: active.round,
        metreAvailable: !!metre,
        recordMismatch: !!active.recordMismatch,
        coastAvailable: first !== null,
        harborAvailable: second !== null,
        unlocked: !!first?.ghost,
        sessionOnly,
      };
    },
    select(round: RaceEntry) {
      const target = round === 'metre' ? metre : round === 1 ? first : first?.ghost && second;
      if (!target || target === active) return false;
      // A visit to the separate event must not change the tour resume key,
      // including the case where no explicit selection existed before it.
      if (target !== metre && (active !== metre || target !== lastTour)) {
        lastTour = target;
        save(stageKey, target.stage.id);
      }
      active = target;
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
    finish(time: number | null, samples: readonly GhostSample[], personal?: RecordedRun) {
      // A different tab can set a faster record while this race is running.
      if (active.round && time !== null) {
        const raw = read(pbKey(active.stage));
        const saved = parseGhostRecord(active.stage.id, raw);
        active.recordMismatch = active.round === 'metre' && raw !== null && !saved;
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
        personal,
      };
      if (active.round && !active.recordMismatch)
        save(pbKey(active.stage), JSON.stringify(active.ghost));
      return previous;
    },
  };
};

const fetchStage = async (id: string): Promise<StageDefinition | null> => {
  try {
    const response = await fetch('/assets/stages/' + id + '.json', {
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) return null;
    const parsed = parseStageDefinition(await response.json());
    return parsed.ok && parsed.value.id === id ? parsed.value : null;
  } catch {
    return null;
  }
};

export const loadCampaign = async () => {
  const [coast, harbor, measured] = await Promise.all([
    fetchStage('coastal-shrine'),
    fetchStage('sunset-harbor'),
    fetchStage(METRE_RACE_ID),
  ]);
  return createCampaign(
    coast,
    harbor,
    {
      getItem: (key) => localStorage.getItem(key),
      setItem: (key, value) => localStorage.setItem(key, value),
    },
    measured,
  );
};
