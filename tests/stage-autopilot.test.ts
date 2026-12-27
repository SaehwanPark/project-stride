import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { placement } from '@sim/physics/foot-placement';
import { MAIN_BRANCH_ID } from '@shared/branded';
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

describe.each(['coastal-shrine', 'sunset-harbor'])('Tier 1 — %s routes', (id) => {
  const file = resolve(__dirname, `../public/assets/stages/${id}.json`);
  const parsed = parseStageDefinition(JSON.parse(readFileSync(file, 'utf-8')) as unknown);

  it('loads the matching course, two branches and five surfaces', () => {
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const track = compileTrack(parsed.value);
    expect(track.id).toBe(id);
    expect(track.biome).toBe(id.replace('-', '_'));
    expect(track.totalLength as number).toBeGreaterThan(800);
    expect(track.tunnels.length).toBeGreaterThan(0);
    expect(track.branchList.length).toBe(2);
    expect(track.surfaceBreakdown.asphalt).toBeGreaterThan(0);
    expect(track.surfaceBreakdown.dirt).toBeGreaterThan(0);
    expect(track.surfaceBreakdown.turf).toBeGreaterThan(0);
    expect(track.surfaceBreakdown.shallow_water).toBeGreaterThan(0);
    expect(track.surfaceBreakdown.stairs).toBeGreaterThan(0);
  });

  it('joins both shoulders along a shared edge without folding the road', () => {
    if (!parsed.ok) throw new Error(parsed.error.message);
    const { decks, branchList } = compileTrack(parsed.value);
    const seams = new Map<string, number>();
    let maxBackface = -Infinity;
    for (const { vertices: v, indices, seamSide, rows } of decks) {
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i]! * 3,
          b = indices[i + 1]! * 3,
          c = indices[i + 2]! * 3;
        const xz =
          (v[b]! - v[a]!) * (v[c + 2]! - v[a + 2]!) - (v[b + 2]! - v[a + 2]!) * (v[c]! - v[a]!);
        maxBackface = Math.max(maxBackface, xz);
      }
      if (!seamSide) continue;
      const key = JSON.stringify(
        rows.map((_, i) => {
          const offset = i * 6 + (seamSide === 1 ? 3 : 0);
          return v.slice(offset, offset + 3);
        }),
      );
      seams.set(key, (seams.get(key) ?? 0) + seamSide);
    }
    // A vertical stair riser has zero projected area. Both halves of
    // each fork and merge must share every point, including the risers.
    expect(maxBackface).toBeLessThanOrEqual(1e-7);
    expect(seams.size).toBe(branchList.length * 2);
    expect([...seams.values()].every((balance) => balance === 0)).toBe(true);
  });

  it('keeps a straddling stride on the same landing before and after a junction', () => {
    if (!parsed.ok) throw new Error(parsed.error.message);
    const track = compileTrack(parsed.value);
    for (const branch of track.branchList) {
      for (const [local, main] of [
        [-0.42, branch.forkS - 0.42],
        [branch.length + 0.36, branch.mergeS + 0.36],
      ] as const) {
        const foot = placement(track, branch.id, local);
        const road = placement(track, MAIN_BRANCH_ID, main);
        expect(foot.landing.position.x).toBeCloseTo(road.landing.position.x, 6);
        expect(foot.landing.position.y).toBeCloseTo(road.landing.position.y, 6);
        expect(foot.landing.position.z).toBeCloseTo(road.landing.position.z, 6);
        expect(Math.abs(foot.advance)).toBeLessThan(0.24);
      }
    }
  });

  it('completes main route and every shortcut branch with zero stuck/NaN states', async () => {
    if (!parsed.ok) throw new Error(parsed.error.message);
    const track = compileTrack(parsed.value);

    await ensureRapierInit();
    const world = new TrackPhysicsWorld(track);
    const targets: (string | undefined)[] = [undefined, ...track.branchList.map((b) => b.id)];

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
          const ground = world.queryGround(step.contact);
          if (!ground) throw new Error('No road beneath the landing foot');
          expect(ground.surface).toBe(step.surface);
          maxSurfaceError = Math.max(
            maxSurfaceError,
            Math.abs(ground.height - step.contact.y - 0.02),
          );
        }
        if (
          forceBranch &&
          out.events.some(
            (e) =>
              e.tag === 'shortcut_entered' &&
              e.runnerId === player.id &&
              e.branchId === forceBranch,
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
