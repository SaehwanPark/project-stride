// Frequency in radians/s. Integrate each link separately so a stopped replay
// never advances the lining, and a seek has no history from the previous pose.
export const hingeSpring = (frequency: number, damping: number) => {
  let angle = 0,
    velocity = 0;
  return (target: number, { dt, reset }: { dt: number; reset: boolean }) => {
    if (reset) {
      angle = target;
      velocity = 0;
    } else if (dt > 0) {
      const count = Math.ceil(dt * 180);
      const h = dt / count;
      for (let i = 0; i < count; i++) {
        velocity += h * frequency * (frequency * (target - angle) - 2 * damping * velocity);
        angle += h * velocity;
      }
    }
    return angle;
  };
};
