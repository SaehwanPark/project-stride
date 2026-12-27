import type { AthleteModel } from './athlete-cue';

// Sampled from the jersey, its binding and the fastener. Keep the printed
// colour in the light, carry a little of it into the shadows and hair sheen.
interface Swatch {
  readonly cloth: number;
  readonly binding: number;
  readonly clasp: number;
  readonly cheeks: number;
  // Reflected light at the nape and moving seam, tuned to each fabric.
  readonly nape: number;
  readonly piping: number;
}

export const swatches: Readonly<Record<AthleteModel, Swatch>> = {
  Iseol: {
    cloth: 0x0fb1c3,
    binding: 0x152449,
    clasp: 0xffdf31,
    cheeks: 0.103,
    nape: 0.83,
    piping: 0.48,
  },
  Aoi: {
    cloth: 0xe70d2c,
    binding: 0x641331,
    clasp: 0xffead1,
    cheeks: 0.098,
    nape: 0.48,
    piping: 0.75,
  },
  Mina: {
    cloth: 0x265cee,
    binding: 0x16286b,
    clasp: 0x52eafa,
    cheeks: 0.108,
    nape: 0.96,
    piping: 0.92,
  },
  Ren: {
    cloth: 0x8a54ce,
    binding: 0x331352,
    clasp: 0xeee1ff,
    cheeks: 0.1,
    nape: 0.38,
    piping: 0.28,
  },
  Kai: {
    cloth: 0xffca20,
    binding: 0x191120,
    clasp: 0xeca017,
    cheeks: 0.109,
    nape: 1,
    piping: 0.78,
  },
  Sora: {
    cloth: 0x93f31b,
    binding: 0x093323,
    clasp: 0xcafafa,
    cheeks: 0.099,
    nape: 0.66,
    piping: 0.42,
  },
  Yuzu: {
    cloth: 0xfb680c,
    binding: 0x512427,
    clasp: 0xffedd4,
    cheeks: 0.107,
    nape: 0.74,
    piping: 0.63,
  },
  Aki: {
    cloth: 0xf6186a,
    binding: 0x3c1534,
    clasp: 0xfff4ec,
    cheeks: 0.101,
    nape: 0.39,
    piping: 0.88,
  },
};
