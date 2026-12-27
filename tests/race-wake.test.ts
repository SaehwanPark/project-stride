import { Group, Mesh } from 'three';
import { expect, it } from 'vitest';
import { asMps } from '@shared/index';
import { createWake } from '@view/race-wake';
import type { ZoneWake } from '@view/zone-wake';

const pose =
  (z: number): NonNullable<ZoneWake['leg']> =>
  (side, hip, ankle) => {
    const x = side === 'left' ? 0.1 : -0.1;
    hip.set(x, 0.85, 0);
    ankle.set(x, 0.3, z);
  };
const zone: ZoneWake = {
  runner: {
    forward: { x: 0, y: 0, z: 1 },
    right: { x: -1, y: 0, z: 0 },
    lateralVel: asMps(0),
  },
  speed: 27,
  release: 1,
  remainingTicks: 48,
  leg: pose(0),
};

// Observe the visible envelope in runner space, independent of tessellation or strand order.
const fixture = () => {
  const root = new Group();
  const wake = createWake(root);
  const frame = (state: ZoneWake | null, phase = 0.42) => {
    wake.paint(state, phase, false);
    let near = Infinity,
      far = 0;
    let peak = { light: 0, x: 0, back: 0 };
    root.traverseVisible((part) => {
      if (!(part instanceof Mesh)) return;
      const points = part.geometry.getAttribute('position');
      const tint = part.geometry.getAttribute('color');
      for (let i = 0; i < points.count; i++) {
        const light = tint.getW(i);
        if (light <= 0) continue;
        const back = -points.getZ(i);
        near = Math.min(near, back);
        far = Math.max(far, back);
        if (light > peak.light) peak = { light, x: points.getX(i), back };
      }
    });
    return { near, far, peak };
  };
  return { frame, dispose: wake.dispose };
};

it('carries a crest away from one leg before the other push and trails the direction of travel', () => {
  const { frame, dispose } = fixture();
  const start = frame(zone);
  expect(frame({ ...zone, leg: pose(-0.4) }).near).toBeGreaterThan(start.near);
  expect(start.peak.x).toBeGreaterThan(0);
  expect(frame(zone, 0.62).peak.back).toBeGreaterThan(start.peak.back);
  expect(frame(zone, 0.92).peak.x).toBeLessThan(0);
  const turn = { ...zone.runner, lateralVel: asMps(4) };
  expect(frame({ ...zone, runner: turn }).peak.x).toBeGreaterThan(start.peak.x);
  expect(frame({ ...zone, speed: 16 }).far).toBeLessThan(start.far);
  dispose();
});

it('waits for push-off, clears the shoe before the tail and leaves no light after expiry or a seek', () => {
  const { frame, dispose } = fixture();
  expect(frame({ ...zone, release: 0 }).far).toBe(0);
  const held = frame(zone);
  const fading = frame({ ...zone, remainingTicks: 5 });
  expect(fading.near).toBeGreaterThan(held.near);
  expect(fading.far).toBeGreaterThan(fading.near);
  expect(frame({ ...zone, remainingTicks: 1 }).far).toBe(0);
  expect(frame(zone)).toEqual(held);
  expect(frame(null).far).toBe(0);
  dispose();
});
