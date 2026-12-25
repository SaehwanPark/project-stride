import { asRunnerId, asTick } from '@shared/branded';
import type {
  CameraCut,
  CameraCutAngle,
  DomainEvent,
  ReplayTape,
  RunnerId,
} from '@shared/index';

interface ScoredEvent {
  readonly tick: number;
  readonly priority: number;
  readonly angle: CameraCutAngle;
  readonly focusRunnerId: RunnerId;
  readonly rivalId?: RunnerId;
  readonly reason: string;
  readonly leadTicks: number;
  readonly trailTicks: number;
}

const scoreEvent = (ev: DomainEvent, playerId: RunnerId): ScoredEvent | null => {
  switch (ev.tag) {
    case 'runner_finished':
      if (ev.runnerId !== playerId) return null;
      return {
        tick: ev.finishTick as number,
        priority: 10,
        angle: 'finish_photo',
        focusRunnerId: ev.runnerId,
        reason: '피니시 포토',
        leadTicks: 90,
        trailTicks: 150,
      };
    case 'zone_activated':
      if (ev.runnerId !== playerId) return null;
      return {
        tick: ev.tick as number,
        priority: 9,
        angle: 'low_hero',
        focusRunnerId: ev.runnerId,
        reason: 'ZONE 각성',
        leadTicks: 45,
        trailTicks: 165,
      };
    case 'slingshot_triggered':
      if (ev.runnerId !== playerId) return null;
      return {
        tick: ev.tick as number,
        priority: 8,
        angle: 'side_track',
        focusRunnerId: ev.runnerId,
        rivalId: ev.targetId,
        reason: '슬링샷',
        leadTicks: 50,
        trailTicks: 130,
      };
    case 'overtake':
      if (ev.passerId !== playerId) return null;
      return {
        tick: ev.tick as number,
        priority: 7,
        angle: 'side_track',
        focusRunnerId: ev.passerId,
        rivalId: ev.passedId,
        reason: `${ev.newRank}위 추월`,
        leadTicks: 55,
        trailTicks: 120,
      };
    case 'shortcut_entered':
      if (ev.runnerId !== playerId) return null;
      return {
        tick: ev.tick as number,
        priority: 7,
        angle: 'helicopter',
        focusRunnerId: ev.runnerId,
        reason: '지름길 공략',
        leadTicks: 40,
        trailTicks: 160,
      };
    case 'bonk_triggered':
      if (ev.runnerId !== playerId) return null;
      return {
        tick: ev.tick as number,
        priority: 6,
        angle: 'low_hero',
        focusRunnerId: ev.runnerId,
        reason: '탈진 위기',
        leadTicks: 30,
        trailTicks: 110,
      };
    case 'corner_exit_boost':
      if (ev.runnerId !== playerId) return null;
      return {
        tick: ev.tick as number,
        priority: 4,
        angle: 'side_track',
        focusRunnerId: ev.runnerId,
        reason: '코너 탈출 가속',
        leadTicks: 35,
        trailTicks: 95,
      };
    default:
      return null;
  }
};

/**
 * Deterministically builds a non-overlapping broadcast camera cut schedule
 * by scoring the ReplayTape's DomainEvent timeline.
 */
export const buildHighlightCuts = (tape: ReplayTape): CameraCut[] => {
  const playerId = asRunnerId('player');
  const totalTicks = Math.max(1, tape.totalTicks as number);

  const candidates: ScoredEvent[] = [];
  for (const ev of tape.eventTimeline) {
    const scored = scoreEvent(ev, playerId);
    if (scored) candidates.push(scored);
  }

  // Pick highest-priority non-overlapping highlight windows first
  candidates.sort((a, b) => b.priority - a.priority || a.tick - b.tick);
  const picked: CameraCut[] = [];

  for (const c of candidates) {
    const start = Math.max(0, c.tick - c.leadTicks);
    const end = Math.min(totalTicks, c.tick + c.trailTicks);
    if (end - start < 40) continue;
    const overlaps = picked.some(
      (p) => start < (p.endTick as number) && end > (p.startTick as number),
    );
    if (!overlaps) {
      picked.push({
        startTick: asTick(start),
        endTick: asTick(end),
        angle: c.angle,
        focusRunnerId: c.focusRunnerId,
        ...(c.rivalId ? { rivalId: c.rivalId } : {}),
        reason: c.reason,
        priority: c.priority,
      });
    }
  }

  picked.sort((a, b) => (a.startTick as number) - (b.startTick as number));

  // Fill remaining gaps with alternating broadcast angles for smooth television pacing
  const filled: CameraCut[] = [];
  const fillerAngles: readonly CameraCutAngle[] = ['helicopter', 'chase', 'low_hero', 'side_track'];
  let cursor = 0;
  let fillerIdx = 0;

  for (const cut of picked) {
    const start = cut.startTick as number;
    if (start > cursor) {
      filled.push({
        startTick: asTick(cursor),
        endTick: asTick(start),
        angle: fillerAngles[fillerIdx % fillerAngles.length]!,
        focusRunnerId: playerId,
        reason: '중계 카메라',
        priority: 1,
      });
      fillerIdx += 1;
    }
    filled.push(cut);
    cursor = cut.endTick as number;
  }

  if (cursor < totalTicks) {
    filled.push({
      startTick: asTick(cursor),
      endTick: asTick(totalTicks),
      angle: 'chase',
      focusRunnerId: playerId,
      reason: '중계 카메라',
      priority: 1,
    });
  }

  return filled;
};

export const findActiveCut = (
  cuts: readonly CameraCut[],
  tick: number,
): CameraCut | null => {
  for (const cut of cuts) {
    if (tick >= (cut.startTick as number) && tick < (cut.endTick as number)) {
      return cut;
    }
  }
  return cuts[cuts.length - 1] ?? null;
};
