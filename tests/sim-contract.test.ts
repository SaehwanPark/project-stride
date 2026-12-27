import { describe, expect, it } from 'vitest';
import { asRadians, asShoeId, asSkillId, asStamina } from '@shared/branded';
import { stepDraft } from '@sim/physics/drafting';
import { NEUTRAL_INPUT, clampRatio01, asTick, asMps, asMeters, type InputFrame, type RunnerId } from '@shared/index';
import {
  compileTrack,
  createInitialSimState,
  DEFAULT_LOADOUT,
  ensureRapierInit,
  generateAiInput,
  generateAutopilotInput,
  replayTapeHeadless,
  buildReplayTape,
  buildWorldSnapshot,
  resolveTuning,
  SIM_HZ,
  type SimState,
  stepWorld,
  TEST_OVAL_STAGE,
  TrackPhysicsWorld,
} from '@sim/index';

describe('Tier 1 — Headless Simulation Contracts', () => {
  const track = compileTrack(TEST_OVAL_STAGE);

  it('requires a charged wake and a deliberate pull on the same target', () => {
    const { runners } = createInitialSimState({
      track, seed: 42, playerLoadout: DEFAULT_LOADOUT, rivalCount: 1,
    });
    const player = { ...runners[0]!, speed: asMps(14), s: asMeters(10), d: asMeters(0) };
    const target = { ...runners[1]!, s: asMeters(13), d: asMeters(0) };
    const step = (aero: typeof player.aero, steer = 0, others = [target]) => stepDraft(
      { ...player, aero }, others, { ...NEUTRAL_INPUT, leanOrDraft: true, steer },
      steer, 10, asTick(42),
    );
    let current = step(player.aero);
    expect(step(current.aero, 1).event?.tag).toBe('draft_lost');
    for (let i = 0; i < 100; i++) current = step(current.aero);
    expect(current.aero).toMatchObject({ tag: 'drafting', charge: 1 });
    expect(step(current.aero, 0, []).aero.tag).toBe('clean_air');
    for (const side of [-1, 1]) {
      const burst = step(current.aero, side);
      expect(burst.event).toMatchObject({ tag: 'slingshot_triggered', side, targetId: target.id });
      expect(step(burst.aero, -side).event).toBeUndefined();
    }
  });

  it('keeps progress and steering while the body and toe yield on the same side', () => {
    const initial = createInitialSimState({
      track, seed: 42, playerLoadout: DEFAULT_LOADOUT, rivalCount: 1,
    });
    const player = { ...initial.runners[0]!, s: asMeters(20), speed: asMps(14) };
    const rival = { ...initial.runners[1]!, s: player.s, speed: player.speed, d: asMeters(0.64) };
    const alone = stepWorld({ ...initial, runners: [rival] }, new Map(), track).nextState.runners[0]!;
    const { nextState, events } = stepWorld({ ...initial, runners: [player, rival] }, new Map(), track);
    const next = nextState.runners[1]!;
    const visible = buildWorldSnapshot(nextState, track, events).runners[1]!;
    expect(next.s).toBe(alone.s);
    expect(next.d).toBe(alone.d);
    expect(visible.d).toBeGreaterThan(next.d);
    const foot = events.find(e => e.tag === 'footstep' && e.runnerId === rival.id);
    expect(foot).toEqual(visible.lastContact);
    const delta = visible.d - next.d;
    expect(visible.worldPos.x - alone.worldPos.x).toBeCloseTo(delta * next.right.x, 6);
    const shift = visible.lastContact!.contact.x - alone.lastContact!.contact.x;
    expect(shift).toBeCloseTo(delta * next.right.x, 3);
  });

  it('requires a fresh press after bonk recovery and accents one ZONE footstrike', () => {
    const state = createInitialSimState({
      track, seed: 18, playerLoadout: DEFAULT_LOADOUT, rivalCount: 0,
    });
    const player = state.runners[0]!;
    let next: SimState = {
      ...state,
      runners: [{
        ...player,
        speed: asMps(20),
        stamina: asStamina(35),
        zoneCharge: clampRatio01(1),
        locomotion: { tag: 'bonk', recoveryTicks: asTick(2) },
      }],
    };
    const status = () => buildWorldSnapshot(next, track, []).runners[0]!.zoneStatus;
    const hints = [status()];
    const fire: number[] = [];
    const strikes: number[] = [];
    for (let i = 1; i <= 100; i++) {
      const frame = { ...NEUTRAL_INPUT, throttle: 1, spurt: i !== 4 };
      const step = stepWorld(next, new Map([[player.id, frame]]), track);
      next = step.nextState;
      if (i <= 5) hints.push(status());
      for (const ev of step.events) {
        if (ev.tag === 'zone_activated') fire.push(ev.tick);
        if (ev.tag === 'footstep' && ev.pushOff === 'zone') strikes.push(ev.tick);
      }
    }
    expect(hints).toEqual(['blocked', 'blocked', 'repress', 'repress', 'ready', 'active']);
    expect(fire).toEqual([5]);
    expect(strikes).toHaveLength(1);
    expect(strikes[0]).toBeGreaterThanOrEqual(18);
    expect(strikes[0]).toBeLessThan(33);
  });

  it('maintains speed, stamina, and finish invariants over a 60s autopilot run', () => {
    let state = createInitialSimState({
      track,
      seed: 42,
      playerLoadout: DEFAULT_LOADOUT,
      rivalCount: 7,
    });

    let finished = false;
    let sawFootstep = false;
    for (let i = 0; i < SIM_HZ * 60; i++) {
      const inputs = new Map<RunnerId, InputFrame>();
      for (const r of state.runners) {
        inputs.set(
          r.id,
          r.isPlayer
            ? generateAutopilotInput(r, track)
            : generateAiInput(r, state.runners, track, state.tick),
        );
      }
      const outcome = stepWorld(state, inputs, track);
      state = outcome.nextState;
      const player = state.runners.find((r) => r.isPlayer)!;
      expect(player.speed as number).toBeGreaterThanOrEqual(0);
      expect(player.speed as number).toBeLessThanOrEqual(33.1);
      expect(player.stamina as number).toBeGreaterThanOrEqual(0);
      expect(player.stamina as number).toBeLessThanOrEqual((player.stats.staminaMax as number) + 0.01);
      if (i === 0) {
        expect(player.lastContact).toMatchObject({ tick: 1, foot: 'left', pushOff: 'start' });
        expect(outcome.events.filter(e => e.tag === 'footstep' && e.runnerId === player.id)).toHaveLength(1);
      }
      if (outcome.events.some((e) => e.tag === 'footstep' && e.runnerId === player.id)) {
        sawFootstep = true;
      }
      if (state.raceFinished) {
        finished = true;
        break;
      }
    }

    expect(sawFootstep).toBe(true);
    expect(finished).toBe(true);
  });

  it('triggers bonk_triggered when stamina is depleted by sustained spurt', () => {
    let state = createInitialSimState({
      track,
      seed: 99,
      playerLoadout: DEFAULT_LOADOUT,
      rivalCount: 1,
    });
    let sawBonk = false;
    const spurtInput: InputFrame = {
      steer: 0,
      throttle: 1,
      brake: 0,
      spurt: true,
      leanOrDraft: false,
      lookYaw: asRadians(0),
    };
    for (let i = 0; i < SIM_HZ * 20; i++) {
      const inputs = new Map<RunnerId, InputFrame>();
      for (const r of state.runners) {
        inputs.set(r.id, r.isPlayer ? spurtInput : generateAiInput(r, state.runners, track, state.tick));
      }
      const out = stepWorld(state, inputs, track);
      state = out.nextState;
      if (out.events.some((e) => e.tag === 'bonk_triggered' && e.runnerId === 'player')) {
        sawBonk = true;
        break;
      }
    }
    expect(sawBonk).toBe(true);
    let startedRecovery = false;
    for (let i = 0; i < 6 * SIM_HZ; i++) {
      const player = state.runners[0]!;
      const coast = { ...spurtInput, spurt: false, throttle: 0.5 };
      const out = stepWorld(state, new Map([[player.id, coast]]), track);
      state = out.nextState;
      const next = state.runners[0]!;
      expect(next.breathCount).toBeGreaterThan(player.breathCount);
      if (next.recovery > 0) startedRecovery = true;
    }
    expect(startedRecovery).toBe(true);
    expect(state.runners[0]?.recovery).toBe(0);
  });

  it('replays ReplayTape with zero coordinate and rank drift', () => {
    let state = createInitialSimState({
      track,
      seed: 1337,
      playerLoadout: DEFAULT_LOADOUT,
      rivalCount: 5,
    });
    const frames: InputFrame[] = [];
    const events = [];
    for (let i = 0; i < SIM_HZ * 15; i++) {
      const inputs = new Map<RunnerId, InputFrame>();
      const player = state.runners.find((r) => r.isPlayer)!;
      const pInput = generateAutopilotInput(player, track);
      frames.push(pInput);
      for (const r of state.runners) {
        inputs.set(r.id, r.isPlayer ? pInput : generateAiInput(r, state.runners, track, state.tick));
      }
      const out = stepWorld(state, inputs, track);
      state = out.nextState;
      events.push(...out.events);
    }
    const finalPlayer = state.runners.find((r) => r.isPlayer)!;
    const tape = buildReplayTape(
      track.id,
      1337,
      DEFAULT_LOADOUT,
      5,
      frames,
      events,
      {
        tick: state.tick as number,
        playerPos: finalPlayer.worldPos,
        playerRank: finalPlayer.rank,
        playerFinishTick: finalPlayer.finishTick as number | null,
      },
    );
    const replayed = replayTapeHeadless(tape, track);
    expect(replayed.finalPlayerPos.x).toBe(tape.finalPlayerPos.x);
    expect(replayed.finalPlayerPos.y).toBe(tape.finalPlayerPos.y);
    expect(replayed.finalPlayerPos.z).toBe(tape.finalPlayerPos.z);
    expect(replayed.finalPlayerRank).toBe(tape.finalPlayerRank);
  });

  it('returns explicit Result errors for invalid tuning loadouts', () => {
    const dup = resolveTuning({
      style: 'pitch',
      shoeId: asShoeId('aero_carbon'),
      skillIds: [asSkillId('hill_grit'), asSkillId('hill_grit')],
    });
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.error.tag).toBe('duplicate_skill');

    const overBudget = resolveTuning({
      style: 'stride',
      shoeId: asShoeId('trail_spike'),
      skillIds: [
        asSkillId('final_drive'),
        asSkillId('draft_master'),
        asSkillId('hill_grit'),
      ],
    });
    expect(overBudget.ok).toBe(false);
    if (!overBudget.ok) expect(overBudget.error.tag).toBe('skill_budget_exceeded');
  });

  it('initializes Rapier WASM cleanly in Node and resolves track ground height', async () => {
    await ensureRapierInit();
    const phys = new TrackPhysicsWorld(track);
    const sample = track.samples[10]!;
    const y = phys.queryGroundHeight(sample.position, -999);
    expect(Math.abs((y as number) - sample.position.y)).toBeLessThan(1.5);
    phys.dispose();
  });
});
