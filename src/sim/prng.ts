export interface PrngState {
  readonly seed: number;
}

export interface PrngStep {
  readonly next: PrngState;
  readonly value: number;
}

export const createPrng = (seed: number): PrngState => ({
  seed: seed >>> 0,
});

/** Pure mulberry32 PRNG step returning a float in [0, 1). */
export const nextRandom = (state: PrngState): PrngStep => {
  const nextSeed = (state.seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(nextSeed ^ (nextSeed >>> 15), 1 | nextSeed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return {
    next: { seed: nextSeed },
    value,
  };
};

export const nextRange = (
  state: PrngState,
  min: number,
  max: number,
): PrngStep => {
  const step = nextRandom(state);
  return { next: step.next, value: min + (max - min) * step.value };
};
