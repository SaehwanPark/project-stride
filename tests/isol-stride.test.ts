import { describe, expect, it } from 'vitest';
import { footprint, isolStride, push, startTime, stepHeading, steps } from '@sim/isol-stride';

describe('01 contact clock', () => {
  it('passes from the starting push through the first wrap without replaying the launch', () => {
    expect(startTime(push.stance)).toBeCloseTo(0.397);
    expect(startTime(0.5)).toBeCloseTo(0.475);
    expect(startTime(1)).toBeCloseTo(0.475 + 0.5 / steps.Piston.hz);
    expect(startTime(push.end)).toBeCloseTo(1.3);
  });

  it('keeps each pad under its hip on a diagonal push', () => {
    // The left foot used to finish 40 cm outside its keyed trajectory.
    const speed = 22.52;
    const step = isolStride(speed, 'balanced');
    for (const velocity of [-4.8, 4.8]) {
      const turn = stepHeading(speed, velocity, 10 * Math.PI);
      const width = Math.sign(velocity) * step.width;
      const pad = footprint(step.reach, width, turn);
      const duration = step.stance / step.cyclesPerSec;
      const z = pad.advance - speed * duration;
      const x = pad.across - velocity * duration;
      const along = (z * turn.cos + x * turn.sin) * step.scale * turn.cos;
      expect(along).toBeCloseTo(step.lead - step.stance * step.metres);
      expect(x * turn.cos - z * turn.sin).toBeCloseTo(width);
    }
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
