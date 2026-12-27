import type { Body } from './athlete-body';

// Follow the runner's own cadence. The legs and the final lean belong to the race.
export const driveToLine = (body: Body, phase: number, breath: number, drive: number) => {
  if (drive <= 0) return;
  const cycle = 2 * Math.PI * phase;
  const air = 0.5 - 0.5 * Math.cos(2 * Math.PI * breath);
  const pull = drive * Math.cos(cycle + 1.51);
  const brace = drive * (0.65 + 0.35 * air);
  const turn = 4 * Math.cos(cycle - 0.38) * drive;
  body.start();
  body.spine(3 * brace);
  body.chest(6 * brace, turn, -2 * pull);
  body.neck(4 * brace, turn * 0.5);
  body.head(3.5 * brace - drive * air, 0, -pull);
  const swing = (side: number, arm: typeof body.left) => {
    arm.shoulder(5 * brace, turn, side * 3 * drive);
    arm.upper(8 * side * pull, turn, side * 6 * drive);
    arm.lower(7 * side * pull - 3 * brace, turn, side * 4 * drive);
    arm.hand(5 * side * pull, 0, side * 3 * drive);
  };
  swing(1, body.left);
  swing(-1, body.right);
  return {
    reach: drive * (0.38 + 0.59 * air),
    lift: 0.032 * brace,
    look: 0,
    air,
    joy: 0,
    loss: 0,
    relief: 0,
  };
};
