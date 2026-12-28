import { expect, it } from 'vitest';
import { raceControls } from '../src/app/race-controls';

it('retains held steering, observes releases, and requires fresh spurt input after Space activates Resume', () => {
  const pad = raceControls();
  pad.press('KeyW', false, false);
  pad.press('KeyA', false, false);
  pad.mouse.left = true;
  pad.setPaused(true);
  pad.release('KeyA');
  pad.press('ArrowDown', false, false);
  pad.press('Space', false, true);
  pad.setPaused(false);
  pad.press('Space', true, false);
  pad.press('Space', false, false);
  pad.press('ArrowDown', true, false);
  expect([...pad.keys]).toEqual(['KeyW']);
  expect(pad.mouse.left).toBe(false);
  pad.release('Space');
  pad.press('Space', false, false);
  expect(pad.keys.has('Space')).toBe(true);
  pad.setPaused(true);
  pad.setPaused(false);
  expect(pad.keys.has('Space')).toBe(false);
  pad.clear();
  expect(pad.keys.size).toBe(0);
});

it('excludes the paused interval even with no animation frame during a tab switch', () => {
  const pad = raceControls();
  pad.delta(400);
  expect(pad.delta(423)).toBeCloseTo(0.023);
  pad.setPaused(true);
  expect(pad.delta(27000)).toBe(0);
  pad.setPaused(false);
  expect(pad.delta(28000)).toBe(0);
  expect(pad.delta(28020)).toBeCloseTo(0.02);
  pad.setPaused(true);
  pad.setPaused(false);
  expect(pad.delta(100000)).toBe(0);
});
