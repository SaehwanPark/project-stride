import { expect, it } from 'vitest';
import { asRunnerId, asTick, clampRatio01, type RunnerId } from '@shared/index';
import { draftHint, draftLabel, sameDraft } from '@ui/draft-hint';

const player = {
  worldPos: { x: 0, y: 0, z: 0 },
  right: { x: 1, y: 0, z: 0 },
  forward: { x: 0, y: 0, z: 1 },
};
const bib02 = { id: asRunnerId('rival_1'), worldPos: { x: 3, y: 0, z: 4 } };
const bib04 = { id: asRunnerId('rival_3'), worldPos: { x: -2, y: 0, z: 0 } };
const runners = [bib02, bib04];
const lock = (targetId: RunnerId, charge: number) =>
  draftHint({ tag: 'drafting', targetId, charge: clampRatio01(charge) }, runners);

it('drops the old position and charge on release, retargeting or a fresh lock between paints', () => {
  const held = lock(bib02.id, 0.55);
  const free = draftHint({ tag: 'clean_air' }, runners);
  const next = lock(bib04.id, 0.01);
  expect(sameDraft(held, lock(bib02.id, 0.6))).toBe(true);
  expect(sameDraft(held, lock(bib02.id, 0.01))).toBe(false);
  expect(sameDraft(held, free)).toBe(false);
  expect(draftLabel(player, free)).toBeNull();
  expect(sameDraft(lock(bib02.id, 0.01), next)).toBe(false);
  expect(draftLabel(player, next)).toBe('추종 1% · 왼쪽 2.0m');
});

it('shows steering only at full charge and retires the burst with its target', () => {
  const ready = lock(bib02.id, 1);
  const burst = {
    tag: 'slingshot_burst',
    targetId: bib02.id,
    side: -1,
    remainingTicks: asTick(1),
  } as const;
  const passing = draftHint(burst, runners);
  expect(sameDraft(lock(bib02.id, 0.99), ready)).toBe(false);
  expect(draftLabel(player, ready)).toBe('100% · A / D · 오른쪽 앞 5.0m');
  expect(sameDraft(ready, passing)).toBe(false);
  expect(draftLabel(player, passing)).toBe('← 돌파 · 오른쪽 앞 5.0m');
  expect(sameDraft(passing, draftHint({ tag: 'clean_air' }, runners))).toBe(false);
  expect(draftLabel(player, draftHint(burst, [bib04]))).toBeNull();
});
