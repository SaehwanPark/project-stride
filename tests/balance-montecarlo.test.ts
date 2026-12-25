import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { asShoeId, asSkillId } from '@shared/branded';
import {
  parseStageDefinition,
  type InputFrame,
  type RivalStrategy,
  type RunnerId,
  type StyleTag,
} from '@shared/index';
import {
  compileTrack,
  createInitialSimState,
  generateAiInput,
  SIM_HZ,
  stepWorld,
} from '@sim/index';

describe('Tier 1 — Monte Carlo Balance Check (520 Races)', () => {
  const raw = JSON.parse(
    readFileSync(resolve(__dirname, '../public/assets/stages/coastal-shrine.json'), 'utf-8'),
  ) as unknown;
  const parsed = parseStageDefinition(raw);
  if (!parsed.ok) throw new Error(parsed.error.message);
  const track = compileTrack(parsed.value);

  it('prevents any running style or strategy from exceeding 70% win rate over 520 races', () => {
    const styles: readonly StyleTag[] = ['pitch', 'stride', 'balanced'];
    const shoes = ['aero_carbon', 'trail_spike', 'hydro_runner', 'tempo_hybrid'] as const;
    const styleWins: Record<StyleTag, number> = { pitch: 0, stride: 0, balanced: 0 };
    const strategyWins: Record<RivalStrategy, number> = {
      front_runner: 0,
      pace_chaser: 0,
      late_surger: 0,
      end_closer: 0,
    };

    const totalRaces = 520;
    const maxTicks = SIM_HZ * 120;

    for (let raceIdx = 0; raceIdx < totalRaces; raceIdx++) {
      const playerStyle = styles[raceIdx % styles.length]!;
      const playerShoe = shoes[raceIdx % shoes.length]!;
      let state = createInitialSimState({
        track,
        seed: 1000 + raceIdx * 37,
        playerLoadout: {
          style: playerStyle,
          shoeId: asShoeId(playerShoe),
          skillIds: [asSkillId('hill_grit'), asSkillId('apex_snap')],
        },
        rivalCount: 7,
      });

      for (let t = 0; t < maxTicks; t++) {
        const inputs = new Map<RunnerId, InputFrame>();
        for (const r of state.runners) {
          inputs.set(r.id, generateAiInput(r, state.runners, track, state.tick));
        }
        const out = stepWorld(state, inputs, track);
        state = out.nextState;
        if (state.raceFinished) break;
      }

      const winner = state.runners.find((r) => r.rank === 1)!;
      styleWins[winner.stats.style.tag] += 1;
      strategyWins[winner.strategy] += 1;
      expect(Number.isFinite(winner.worldPos.x)).toBe(true);
    }

    for (const style of styles) {
      const winRate = styleWins[style] / totalRaces;
      expect(winRate).toBeLessThanOrEqual(0.7);
    }
    for (const strat of Object.keys(strategyWins) as RivalStrategy[]) {
      const winRate = strategyWins[strat] / totalRaces;
      expect(winRate).toBeLessThanOrEqual(0.7);
    }
  });
});
