import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { createCameraRig } from '@view/camera-rig';
import { asBranchId, asMeters, asRunnerId, asStageId, asTick } from '@shared/branded';
import type { ReplayTape } from '@shared/index';
import { DEFAULT_LOADOUT } from '@sim/catalog';
import {
  buildReplayTape,
  buildWorldSnapshot,
  compileTrack,
  createInitialSimState,
  TEST_OVAL_STAGE,
} from '@sim/index';
import { createReplayIndex } from '@app/replay-index';
import { METRE_RACE_ID } from '@sim/course-scale';
import { passProximity } from '@sim/physics/shoulder';
import { buildHighlightCuts, findActiveCut } from '@view/highlight-director';

describe('Tier 1 — Broadcast Highlight Director', () => {
  it('keeps the next stride after a nearby reply instead of staging a split-road duel', () => {
    const state = createInitialSimState({
      track: compileTrack(TEST_OVAL_STAGE),
      seed: 1,
      playerLoadout: DEFAULT_LOADOUT,
      rivalCount: 1,
    });
    const lead = state.runners[0]!,
      peer = state.runners[1]!;
    const player = lead.id,
      rival = peer.id;
    const lane = { ...peer, worldPos: { ...lead.worldPos, x: lead.worldPos.x + 1.15 } };
    const near = passProximity(lead, lane);
    const split = passProximity(lead, { ...lane, branchId: asBranchId('shrine_back_alley') });
    expect([near, split]).toEqual(['near', 'split']);
    const tape = buildReplayTape(
      asStageId(METRE_RACE_ID),
      1,
      DEFAULT_LOADOUT,
      7,
      [],
      [
        {
          tag: 'overtake',
          passerId: player,
          passedId: rival,
          tick: asTick(429),
          newRank: 7,
          proximity: near,
        },
        {
          tag: 'overtake',
          passerId: rival,
          passedId: player,
          tick: asTick(470),
          newRank: 7,
          proximity: near,
        },
        {
          tag: 'overtake',
          passerId: player,
          passedId: asRunnerId('rival_3'),
          tick: asTick(1981),
          newRank: 3,
          proximity: near,
        },
        {
          tag: 'overtake',
          passerId: player,
          passedId: asRunnerId('rival_6'),
          tick: asTick(3224),
          newRank: 1,
          proximity: split,
        },
      ],
      { tick: 4835, playerRank: 8, playerFinishTick: 4835, playerPos: lead.worldPos },
    );
    const cuts = buildHighlightCuts(tape);
    expect(findActiveCut(cuts, 429)).toMatchObject({
      angle: 'side_track',
      rivalId: rival,
      startTick: 390,
      endTick: 486,
    });
    expect(findActiveCut(cuts, 478)).toBe(findActiveCut(cuts, 429));
    expect(findActiveCut(cuts, 486)?.reason).toBe('재추격');
    expect(findActiveCut(cuts, 3224)).toBeNull();
    expect(findActiveCut(buildHighlightCuts(tape, true), 3224)?.reason).toBe('레이스');
    const unrelated = buildHighlightCuts({
      ...tape,
      eventTimeline: tape.eventTimeline.map((e, i) =>
        e.tag === 'overtake' && i === 1 ? { ...e, passerId: asRunnerId('rival_2') } : e,
      ),
    });
    expect(findActiveCut(unrelated, 1981)?.rivalId).toBe('rival_3');
  });

  it('uses the same finish window and keeps both runners in view even for a late challenge', () => {
    const track = compileTrack(TEST_OVAL_STAGE);
    const initial = createInitialSimState({
      track,
      seed: 1,
      playerLoadout: DEFAULT_LOADOUT,
      rivalCount: 1,
    });
    const index = createReplayIndex(initial);
    const player = initial.runners[0]!;
    const rival = initial.runners[1]!;
    const tape = buildReplayTape(track.id, 1, DEFAULT_LOADOUT, 1, [], [], {
      tick: 4035,
      playerRank: 1,
      playerFinishTick: 4035,
      playerPos: player.worldPos,
    });
    const record = (tick: number, gap: number) =>
      index.record({
        ...initial,
        tick: asTick(tick),
        runners: [
          { ...player, s: asMeters(100) },
          { ...rival, s: asMeters(100 - gap) },
        ],
      });
    record(3875, 40);
    const solo = buildHighlightCuts(tape, false, index.lastPackTick);
    expect(findActiveCut(solo, 3874)?.angle).toBe('chase');
    expect(findActiveCut(solo, 3875)).toMatchObject({ angle: 'finish_drive', endTick: 3971 });
    expect(findActiveCut(solo, 3971)?.angle).toBe('finish_photo');
    record(4013, 0.7);
    const close = buildHighlightCuts(tape, false, index.lastPackTick);
    expect(findActiveCut(close, 3875)?.angle).toBe('chase');
    expect(findActiveCut(close, 4035)).toEqual(findActiveCut(solo, 4035));
    const length = (cuts: typeof solo) => cuts.reduce((n, c) => n + c.endTick - c.startTick, 0);
    expect(length(close)).toBe(length(solo));
    expect(findActiveCut(buildHighlightCuts(tape, true), 3875)?.angle).toBe('chase');
  });

  it('holds one screen direction and lets a level pair look level in profile', () => {
    const track = compileTrack(TEST_OVAL_STAGE);
    const initial = createInitialSimState({
      track,
      seed: 1,
      playerLoadout: DEFAULT_LOADOUT,
      rivalCount: 1,
    });
    const { runners } = buildWorldSnapshot(initial, track, []);
    const focus = runners[0]!;
    const rig = createCameraRig(1280, 720);
    const forward = new Vector3().copy(focus.forward);
    const right = new Vector3().copy(focus.right);
    const view = (age: number, width: number, gap: number) => {
      const worldPos = new Vector3()
        .copy(focus.worldPos)
        .addScaledVector(right, width)
        .addScaledVector(forward, gap);
      const rival = {
        ...runners[1]!,
        worldPos,
        s: asMeters(focus.s + gap),
        d: asMeters(focus.d + width),
      };
      rig.update(
        focus,
        1 / 60,
        age,
        'side_track',
        true,
        null,
        null,
        14,
        rival,
        false,
        [focus, rival],
        false,
        age,
        true,
      );
      const { camera } = rig;
      camera.updateMatrixWorld();
      const project = (runner: typeof focus, height: number, lead = 0) =>
        new Vector3()
          .copy(runner.worldPos)
          .addScaledVector(forward, lead)
          .setY(runner.worldPos.y + height)
          .project(camera);
      for (const runner of [focus, rival]) {
        const { x, y, z } = project(runner, 1.45, 0.24);
        expect(Math.max(Math.abs(x), Math.abs(y), Math.abs(z))).toBeLessThan(1);
      }
      expect(forward.clone().transformDirection(camera.matrixWorldInverse).x).toBeLessThan(0);
      return project(rival, 0.94).x - project(focus, 0.94).x;
    };

    expect(view(0.12, 1.1, 0.6)).toBeLessThan(0);
    expect(view(0.65, 1.8, 0)).toBeLessThan(0); // Separate lanes in the reaction.
    expect(view(0.81, 2.3, -0.03)).toBeGreaterThan(0);
    expect(view(0.83, 2.4, 0)).toBeCloseTo(0, 8);
    expect(view(1.3, 3.2, 0.6)).toBeLessThan(0);
  });

  it('produces ordered non-overlapping cuts prioritizing Zone, overtake, and finish', () => {
    const playerId = asRunnerId('player');
    const tape: ReplayTape = {
      version: 1,
      stageId: asStageId('coastal-shrine'),
      seed: 1,
      playerLoadout: DEFAULT_LOADOUT,
      rivalCount: 7,
      playerFrames: [],
      totalTicks: asTick(1800),
      finalPlayerPos: { x: 0, y: 0, z: 0 },
      finalPlayerRank: 1,
      finalPlayerTimeSec: 30,
      eventTimeline: [
        {
          tag: 'overtake',
          passerId: playerId,
          passedId: asRunnerId('rival_1'),
          newRank: 3,
          tick: asTick(400),
        },
        {
          tag: 'shortcut_entered',
          runnerId: playerId,
          branchId: asBranchId('cliff_ledge_cut'),
          tick: asTick(850),
        },
        { tag: 'zone_activated', runnerId: playerId, tick: asTick(1200) },
        { tag: 'runner_finished', runnerId: playerId, rank: 1, finishTick: asTick(1760) },
      ],
    };

    const cuts = buildHighlightCuts(tape);
    expect(cuts.length).toBeGreaterThanOrEqual(4);

    // A highlight cuts away the uneventful stretches. Full coverage is opt-in.
    expect(findActiveCut(cuts, 210)).toBeNull();
    expect(findActiveCut(cuts, 400)).toMatchObject({
      angle: 'side_track',
      comparison: true,
      lensStartTick: 361,
      startTick: 361,
      endTick: 446,
      rivalId: 'rival_1',
    });
    expect(findActiveCut(cuts, 446)?.comparison).toBeUndefined();
    expect(findActiveCut(cuts, 446)?.reason).toBe('추월 성공');
    const answer = buildHighlightCuts({
      ...tape,
      eventTimeline: [
        tape.eventTimeline[0]!,
        {
          tag: 'overtake',
          passerId: asRunnerId('rival_1'),
          passedId: playerId,
          newRank: 3,
          tick: asTick(412),
        },
        ...tape.eventTimeline.slice(1),
      ],
    });
    expect(findActiveCut(answer, 446)).toMatchObject({
      angle: 'chase',
      reason: '재추격',
      startTick: 446,
      endTick: 525,
    });
    const full = buildHighlightCuts(tape, true);
    expect(full.slice(1).every((cut, i) => cut.startTick === full[i]!.endTick)).toBe(true);
    expect(findActiveCut(full, 1800)?.angle).toBe('finish_photo');
    expect(cuts[0]!.startTick as number).toBe(0);
    expect(cuts[cuts.length - 1]!.endTick as number).toBe(1800);
    for (let i = 1; i < cuts.length; i++) {
      expect(cuts[i]!.startTick as number).toBeGreaterThanOrEqual(cuts[i - 1]!.endTick as number);
    }

    expect(findActiveCut(cuts, 400)).toMatchObject({
      focusRunnerId: playerId,
      rivalId: asRunnerId('rival_1'),
    });
    expect(findActiveCut(cuts, 1210)?.angle).toBe('low_hero');
    expect(findActiveCut(cuts, 1750)?.angle).toBe('finish_photo');

    const rival = asRunnerId('rival_2');
    const sequence = buildHighlightCuts({
      ...tape,
      eventTimeline: [
        {
          tag: 'slingshot_triggered',
          runnerId: playerId,
          targetId: rival,
          tick: asTick(610),
          side: 1,
        },
        { tag: 'overtake', passerId: playerId, passedId: rival, tick: asTick(673), newRank: 2 },
        { tag: 'zone_activated', runnerId: playerId, tick: asTick(680) },
      ],
    });
    expect(findActiveCut(sequence, 673)).toMatchObject({ angle: 'side_track', rivalId: rival });
    expect(findActiveCut(sequence, 720)?.angle).toBe('low_hero');

    // A broken draft explains a later pass only when the same wake is recovered.
    const recovery: ReplayTape = {
      ...tape,
      eventTimeline: [
        { tag: 'slipstream_locked', runnerId: playerId, targetId: rival, tick: asTick(516) },
        { tag: 'draft_lost', runnerId: playerId, tick: asTick(556) },
        { tag: 'zone_activated', runnerId: playerId, tick: asTick(682) },
        { tag: 'slipstream_locked', runnerId: playerId, targetId: rival, tick: asTick(690) },
        { tag: 'overtake', passerId: playerId, passedId: rival, tick: asTick(705), newRank: 2 },
      ],
    };
    const late = buildHighlightCuts(recovery);
    expect(findActiveCut(late, 556)).toMatchObject({ rivalId: rival, reason: '추종 이탈' });
    expect(findActiveCut(late, 705)).toMatchObject({ rivalId: rival, angle: 'side_track' });
    expect(late.every((c, i) => !i || late[i - 1]!.endTick <= c.startTick)).toBe(true);
    const switched = buildHighlightCuts({
      ...recovery,
      eventTimeline: recovery.eventTimeline.map((e) =>
        e.tag === 'slipstream_locked' && e.tick === 690
          ? { ...e, targetId: asRunnerId('rival_3') }
          : e,
      ),
    });
    expect(switched.some((c) => c.reason === '추종 이탈')).toBe(false);
  });
});
