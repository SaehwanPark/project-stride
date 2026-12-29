import { duels, type Duel } from './duel-cuts';
import { asRunnerId, asTick } from '@shared/branded';
import type {
  CameraCut,
  CameraCutAngle,
  DomainEvent,
  ReplayTape,
  RunnerId,
  Tick,
} from '@shared/index';

// Only ordinary overtakes use the shared tracking shot. The slingshot
// sequence has its own blocking even when it uses the same angle.
type BroadcastCut = CameraCut & { readonly comparison?: boolean };

const player = asRunnerId('player');
const shot = (
  start: number,
  end: number,
  angle: CameraCutAngle,
  reason: string,
  priority: number,
  rivalId?: RunnerId,
): CameraCut => ({
  startTick: asTick(start),
  endTick: asTick(end),
  angle,
  reason,
  priority,
  focusRunnerId: player,
  rivalId,
});

interface Sequence {
  readonly kind: DomainEvent['tag'] | 'combination';
  readonly weight: number;
  readonly shots: BroadcastCut[];
}

// Score complete sequences. A reaction never displaces the approach that explains it.
const programDuel = ({ id, lock, trigger, pass, rank, zone, late }: Duel): Sequence => {
  const approach = Math.max(trigger - 108, Math.min(trigger - 50, lock));
  const from = approach - 121;
  const ahead = Math.max(zone + 21, pass + 35);
  const meet = Math.max(pass - 38, trigger);
  const title = late ? 'ZONE 재추격' : '슬링샷';
  const shots: CameraCut[] = [];
  // A title may change during one camera move. Do not reset the lens mid-stride.
  const hold = (a: number, b: number, reason: string, angle: CameraCutAngle, origin: number) => {
    if (a < b) shots.push({ ...shot(a, b, angle, reason, 9, id), lensStartTick: asTick(origin) });
  };
  hold(from, approach, '추격', 'chase', from);
  hold(approach, trigger, '바람막이', 'draft_track', approach);
  if (late) {
    hold(trigger, Math.min(zone, meet), '추종 이탈', 'draft_track', approach);
    hold(zone, meet, title, 'draft_track', approach);
    hold(meet, zone, '추종 이탈', 'side_track', meet);
  } else {
    hold(trigger, meet, title, 'draft_track', approach);
  }
  hold(late ? Math.max(zone, meet) : meet, ahead, title, 'side_track', meet);
  hold(ahead, ahead + 95, late ? '추월 성공' : 'ZONE', 'low_hero', ahead);
  const exit = Math.max(from + 632, ahead + 173);
  const profile = 72;
  let chase = ahead + 95;
  // When several rivals were still ahead, the long lens showed the whole
  // group. Recover a full side stride only if the closing chase still fits.
  if (rank > 2 && exit - chase >= profile + 82) {
    shots.push({
      ...shot(chase, chase + profile, 'side_track', '질주', 9),
      lensStartTick: asTick(chase),
    });
    chase += profile;
  }
  shots.push(shot(chase, exit, 'chase', '대열', 9));
  return { kind: 'combination', weight: 20 - rank / 100, shots };
};
const combinations = (events: readonly DomainEvent[]) => duels(events, player).map(programDuel);

// A rival can pass back before the cut to the rear. Use only the exchanges
// already seen by that cut, even when the replay later jumps to another battle.
function afterPass(events: readonly DomainEvent[], rival: RunnerId, from: Tick, until: number) {
  let ahead = true;
  for (const event of events) {
    if (event.tag !== 'overtake' || event.tick <= from || event.tick > until) continue;
    if (event.passerId === rival && event.passedId === player) ahead = false;
    if (event.passerId === player && event.passedId === rival) ahead = true;
  }
  return ahead ? '추월 성공' : '재추격';
}

const candidate = (event: DomainEvent, events: readonly DomainEvent[]): Sequence | null => {
  const kind = event.tag;
  if (event.tag === 'overtake') {
    // Shortcuts can change the order while the runners are on separate
    // roads. Keep the result, but don't cut to a duel between distant lanes.
    if (event.proximity === 'split') return null;
    const gaining = event.passerId === player;
    if (!gaining && (event.passedId !== player || event.newRank !== 1)) return null;
    const rival = gaining ? event.passedId : event.passerId;
    const t = event.tick;
    const start = t - 39;
    // Keep one more foot strike in view if the same shoulder passes back
    // within a second. The new evidence is optional on historical tapes.
    const answer =
      gaining && event.proximity === 'near'
        ? events.find(
            (e) =>
              e.tag === 'overtake' &&
              e.proximity === 'near' &&
              e.passerId === rival &&
              e.passedId === player &&
              e.tick > t &&
              e.tick <= t + 60,
          )
        : undefined;
    const counter = answer?.tag === 'overtake' ? answer.tick : t;
    const chase = Math.max(t + 46, counter + 16);
    const reason = gaining ? afterPass(events, rival, t, chase) : '선두 내줌';
    return {
      kind,
      weight: event.newRank === 1 ? 12 : (answer ? 12 : 8) - event.newRank / 10,
      shots: [
        shot(t - 102, start, 'chase', '거리 좁히기', 7, rival),
        {
          ...shot(
            start,
            chase,
            'side_track',
            event.newRank === 1 ? '선두 경합' : '순위 경합',
            7,
            rival,
          ),
          comparison: true,
          lensStartTick: asTick(start),
        },
        shot(chase, t + 125, 'chase', reason, 7, rival),
      ],
    };
  }
  if (!('runnerId' in event) || event.runnerId !== player) return null;
  switch (event.tag) {
    case 'zone_activated':
      return {
        kind,
        weight: 9,
        shots: [
          shot(event.tick - 69, event.tick, 'chase', '가속 준비', 9),
          shot(event.tick, event.tick + 135, 'low_hero', 'ZONE', 9),
        ],
      };
    case 'slingshot_triggered':
      return {
        kind,
        weight: 6,
        shots: [shot(event.tick - 80, event.tick + 135, 'side_track', '슬링샷', 6, event.targetId)],
      };
    case 'shortcut_entered':
      return {
        kind,
        weight: 10,
        shots: [shot(event.tick - 65, event.tick + 155, 'helicopter', '지름길 진입', 8)],
      };
    case 'bonk_triggered':
      return {
        kind,
        weight: 11,
        shots: [shot(event.tick - 63, event.tick + 137, 'low_hero', '체력 고갈', 8)],
      };
    case 'corner_exit_boost':
      return {
        kind,
        weight: 5 + event.intensity,
        shots: [shot(event.tick - 94, event.tick + 85, 'chase', '코너 탈출', 5)],
      };
    default:
      return null;
  }
};

/** Omitted intervals remain explicit. Only the full broadcast plays them. */
export const buildHighlightCuts = (
  tape: ReplayTape,
  full = false,
  lastPackTick?: Tick,
): BroadcastCut[] => {
  const total = Math.max(1, tape.totalTicks);
  const photo = Math.max(0, total - 64);
  const runIn = Math.max(0, total - 254);
  // Reserve the same final 64 ticks for judging. Tapes without spacing evidence stay wide.
  const drive = photo - 96;
  const solo = runIn > 0 && lastPackTick !== undefined && lastPackTick < drive;
  const start = Math.min(runIn, 146);
  const cuts = [
    shot(0, start, 'chase', '출발', 1),
    shot(runIn, solo ? drive : photo, 'chase', '결승 직선', 9),
    ...(solo
      ? [
          {
            ...shot(drive, photo, 'finish_drive', '마지막 질주', 9),
            lensStartTick: asTick(drive),
          },
        ]
      : []),
    shot(photo, total, 'finish_photo', '결승 판정', 10),
  ].filter((c) => c.endTick > c.startTick);
  const events = tape.eventTimeline;
  const candidates = combinations(events);
  for (const event of events) {
    const sequence = candidate(event, events);
    if (sequence) candidates.push(sequence);
  }
  candidates.sort((a, b) => b.weight - a.weight || b.shots[0]!.startTick - a.shots[0]!.startTick);
  const used = new Set<Sequence['kind']>();
  let selected = 0;
  for (const { kind, shots } of candidates) {
    if (selected >= 4) break;
    if (used.has(kind)) continue;
    const a = shots[0]!.startTick;
    const b = shots[shots.length - 1]!.endTick;
    if (a < start || b > runIn || cuts.some((c) => a < c.endTick && b > c.startTick)) continue;
    cuts.push(...shots);
    selected++;
    used.add(kind);
    if (kind === 'combination') {
      used.add('zone_activated');
      used.add('slingshot_triggered');
    }
  }
  cuts.sort((a, b) => a.startTick - b.startTick);

  const program: BroadcastCut[] = [];
  for (const cut of cuts) {
    const previous = program[program.length - 1];
    if (previous && previous.endTick < cut.startTick) {
      // Keep a few extra strides instead of a barely perceptible time jump.
      if (cut.startTick - previous.endTick < 60)
        program[program.length - 1] = { ...previous, endTick: cut.startTick };
      else if (full) program.push(shot(previous.endTick, cut.startTick, 'chase', '레이스', 1));
    }
    program.push(cut);
  }
  return program;
};

export const findActiveCut = (cuts: readonly BroadcastCut[], tick: number): BroadcastCut | null => {
  const last = cuts[cuts.length - 1];
  if (last && tick === last.endTick) return last;
  return cuts.find((c) => tick >= c.startTick && tick < c.endTick) ?? null;
};
