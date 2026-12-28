import { describe, expect, it } from 'vitest';
import { isolStride, push, startTime, steps } from '@sim/isol-stride';

describe('01 contact clock', () => {
  it('passes from the starting push through the first wrap without replaying the launch', () => {
    expect(startTime(push.stance)).toBeCloseTo(0.397);
    expect(startTime(0.5)).toBeCloseTo(0.475);
    expect(startTime(1)).toBeCloseTo(0.475 + 0.5 / steps.Piston.hz);
    expect(startTime(push.end)).toBeCloseTo(1.3);
  });

  it('advances cadence across clip transitions without changing the race distance', () => {
    for (const style of ['balanced', 'pitch', 'stride'] as const) {
      let last = 0;
      for (const speed of [3.57, 5.5, 10, 14, 16, 20, 22, 25.3, 33]) {
        const step = isolStride(speed, style);
        expect(step.cyclesPerSec).toBeGreaterThan(last);
        expect(step.strideLen * step.cyclesPerSec).toBeCloseTo(speed);
        const end = (step.reach - step.stance * step.strideLen) * step.scale;
        expect(end).toBeCloseTo(step.lead - step.stance * step.metres);
        last = step.cyclesPerSec;
      }
    }
    const sprint = isolStride(25.3, 'balanced');
    expect(sprint.stance / sprint.cyclesPerSec).toBeCloseTo(0.09052, 5);
    expect(isolStride(20, 'pitch').cyclesPerSec).toBeGreaterThan(
      isolStride(20, 'stride').cyclesPerSec,
    );
  });
});
