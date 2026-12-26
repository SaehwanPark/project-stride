import { expect, it } from 'vitest';
import { asStageId } from '@shared/index';
import { sampleGhostPoseAtTime, type GhostRecord } from '../src/app/ghost-store';

it('lines up old and new PB samples with their true timestamps and wraps yaw', () => {
  const first = { x: 2, y: 0, z: 0, yaw: 3.1, phase: 1 };
  const second = { x: 4, y: 0, z: 0, yaw: -3.1, phase: 3 };
  const old: GhostRecord = {
    stageId: asStageId('coast'),
    bestTimeSec: 0.2,
    savedAtIso: '',
    samples: [first, second],
  };
  const current = { ...old, startAt: 0, samples: [{ ...first, x: 0 }, first, second] };
  expect(sampleGhostPoseAtTime(old, 0.1)?.pos.x).toBe(2);
  expect(sampleGhostPoseAtTime(current, 0)?.pos.x).toBe(0);
  for (const record of [old, current]) {
    const mid = sampleGhostPoseAtTime(record, 0.15)!;
    expect(mid.pos.x).toBeCloseTo(3);
    expect(mid.yaw).toBeCloseTo(Math.PI);
    expect(mid.phase).toBeCloseTo(2);
    expect(sampleGhostPoseAtTime(record, 0.2)).toBeNull();
  }
});
