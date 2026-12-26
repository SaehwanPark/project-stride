import { expect, it } from 'vitest';
import { asStageId } from '@shared/index';
import { DEFAULT_LOADOUT, TEST_OVAL_STAGE } from '@sim/index';
import { createCampaign } from '../src/app/campaign';

const coast = { ...TEST_OVAL_STAGE, id: asStageId('coastal-shrine') };
const harbor = { ...TEST_OVAL_STAGE, id: asStageId('sunset-harbor') };
const samples = [{ x: 1, y: 2, z: 3, yaw: 0 }];
const memory = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
};

it('only a ranked course finish unlocks the next round, even when storage is denied', () => {
  const denied = () => {
    throw new Error('storage denied');
  };
  const tour = createCampaign(coast, harbor, { getItem: denied, setItem: denied });
  tour.finish(null, samples);
  expect(tour.select(2)).toBe(false);
  tour.practice(coast);
  tour.finish(10, samples);
  expect(tour.select(2)).toBe(false);
  tour.select(1);
  expect(tour.current.ghost).toBeNull();
  tour.finish(71, samples);
  expect(tour.select(2)).toBe(true);
  expect(tour.status().sessionOnly).toBe(true);
  tour.select(1);
  expect(tour.current.ghost?.bestTimeSec).toBe(71);
});

it('resumes the last eligible stage and keeps legacy samples, PB and gear local to each round', () => {
  const storage = memory();
  storage.setItem('project-stride:pb:coastal-shrine', JSON.stringify({ bestTimeSec: 65, samples }));
  const tour = createCampaign(coast, harbor, storage);
  tour.equip({ ...DEFAULT_LOADOUT, style: 'pitch' });
  expect(tour.select(2)).toBe(true);
  expect(tour.current.ghost).toBeNull();
  tour.equip({ ...DEFAULT_LOADOUT, style: 'stride' });
  const otherTab = createCampaign(coast, harbor, storage);
  tour.finish(73, samples);
  expect(otherTab.finish(76, samples)).toBe(73);
  const resumed = createCampaign(coast, harbor, storage);
  expect(resumed.current).toMatchObject({
    round: 2,
    ghost: { bestTimeSec: 73, startAt: 0 },
    loadout: { style: 'stride' },
  });
  resumed.select(1);
  expect(resumed.current).toMatchObject({
    round: 1,
    ghost: { bestTimeSec: 65, startAt: 0.1 },
    loadout: { style: 'pitch' },
  });
});

it('rejects foreign or damaged saves and a stale selection without overwriting saved data', () => {
  const storage = memory();
  storage.setItem('project-stride:stage', harbor.id);
  const key = 'project-stride:pb:coastal-shrine';
  storage.setItem(
    'project-stride:loadout:coastal-shrine',
    JSON.stringify({ ...DEFAULT_LOADOUT, style: 'constructor' }),
  );
  for (const raw of [
    '{',
    JSON.stringify({ bestTimeSec: 1, samples, stageId: harbor.id }),
    JSON.stringify({ bestTimeSec: 1, samples: [] }),
    JSON.stringify({ bestTimeSec: 1, samples: [{ yaw: null }] }),
  ]) {
    storage.setItem(key, raw);
    const tour = createCampaign(coast, harbor, storage);
    expect(tour.current).toMatchObject({ round: 1, ghost: null, loadout: DEFAULT_LOADOUT });
    expect(tour.select(2)).toBe(false);
    expect(storage.getItem(key)).toBe(raw);
  }
});
