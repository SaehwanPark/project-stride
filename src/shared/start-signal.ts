// The three lamps in the start overlay and the course use the same clock.
// Skipping the introduction still leaves the gun and the first simulation tick together.
export const GRID_SECONDS = 5.2;
export const litSignals = (elapsed: number) =>
  Math.min(3, Math.max(0, 4 - Math.ceil(GRID_SECONDS - elapsed)));
