import { describe, expect, it } from 'vitest';
import { asBranchId, asRunnerId, asStageId, asTick } from '@shared/branded';
import type { ReplayTape } from '@shared/index';
import { DEFAULT_LOADOUT } from '@sim/catalog';
import { buildHighlightCuts, findActiveCut } from '@view/highlight-director';

describe('Tier 1 — Broadcast Highlight Director', () => {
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
