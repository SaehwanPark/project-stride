import { describe, expect, it } from 'vitest';
import { asBranchId, asMeters, asRunnerId, asStageId, asTick } from '@shared/branded';
import type { ReplayTape } from '@shared/index';
import { DEFAULT_LOADOUT } from '@sim/catalog';
import { buildReplayTape, compileTrack, createInitialSimState, TEST_OVAL_STAGE } from '@sim/index';
import { createReplayIndex } from '@app/replay-index';
import { buildHighlightCuts, findActiveCut } from '@view/highlight-director';

describe('Tier 1 — Broadcast Highlight Director', () => {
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
      startTick: 361,
      endTick: 446,
      rivalId: 'rival_1',
    });
    expect(findActiveCut(cuts, 446)?.comparison).toBeUndefined();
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
