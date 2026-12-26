import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseStageDefinition, type InputFrame, type RunnerId } from '@shared/index';
import {
  compileTrack,
  createInitialSimState,
  DEFAULT_LOADOUT,
  ensureRapierInit,
  TrackPhysicsWorld,
  generateAiInput,
  generateAutopilotInput,
  SIM_HZ,
  stepWorld,
} from '@sim/index';

const loadCoastalShrineJson = (): unknown => {
  const filePath = resolve(__dirname, '../public/assets/stages/coastal-shrine.json');
  return JSON.parse(readFileSync(filePath, 'utf-8')) as unknown;
};

describe('Tier 1 — Coastal Shrine Technical Stage & Shortcut Autopilot', () => {
  it('validates coastal-shrine.json schema with all 5 surface types and tunnels', () => {
    const parsed = parseStageDefinition(loadCoastalShrineJson());
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const track = compileTrack(parsed.value);
    expect(track.totalLength as number).toBeGreaterThan(800);
    expect(track.tunnels.length).toBeGreaterThan(0);
    expect(track.branchList.length).toBe(2);
    expect(track.surfaceBreakdown.asphalt).toBeGreaterThan(0);
    expect(track.surfaceBreakdown.dirt).toBeGreaterThan(0);
    expect(track.surfaceBreakdown.turf).toBeGreaterThan(0);
    expect(track.surfaceBreakdown.shallow_water).toBeGreaterThan(0);
    expect(track.surfaceBreakdown.stairs).toBeGreaterThan(0);
  });

  it('completes main route and every shortcut branch with zero stuck/NaN states', async () => {
    const parsed = parseStageDefinition(loadCoastalShrineJson());
    if (!parsed.ok) throw new Error(parsed.error.message);
    const track = compileTrack(parsed.value);

    await ensureRapierInit();
    const world = new TrackPhysicsWorld(track);
    const targets: (string | undefined)[] = [
      undefined,
      ...track.branchList.map((b) => b.id),
    ];

    for (const forceBranch of targets) {
      let state = createInitialSimState({
        track,
        seed: 777,
        playerLoadout: DEFAULT_LOADOUT,
        rivalCount: 3,
      });

      let maxSurfaceError = 0;
      let sawShortcut = forceBranch === undefined;
      for (let i = 0; i < SIM_HZ * 140; i++) {
        const inputs = new Map<RunnerId, InputFrame>();
        for (const r of state.runners) {
          inputs.set(
            r.id,
            r.isPlayer
              ? generateAutopilotInput(r, track, forceBranch)
              : generateAiInput(r, state.runners, track, state.tick),
          );
        }
        const out = stepWorld(state, inputs, track);
        state = out.nextState;

        const player = state.runners.find((r) => r.isPlayer)!;
        expect(Number.isFinite(player.worldPos.x)).toBe(true);
        expect(Number.isFinite(player.worldPos.y)).toBe(true);
        expect(Number.isFinite(player.worldPos.z)).toBe(true);

        const step = player.lastContact;
        if (step?.tick === state.tick) {
          const ground = world.queryGroundHeight(step.contact, -999);
          maxSurfaceError = Math.max(maxSurfaceError, Math.abs(ground - step.contact.y - 0.02));
        }
        if (
          forceBranch &&
          out.events.some(
            (e) => e.tag === 'shortcut_entered' && e.branchId === forceBranch,
          )
        ) {
          sawShortcut = true;
        }
        if (state.raceFinished) break;
      }

      expect(state.raceFinished).toBe(true);
      expect(sawShortcut).toBe(true);
      expect(maxSurfaceError).toBeLessThan(0.001);
    }
    world.dispose();
  });
});
