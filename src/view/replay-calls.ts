import type { CameraCut, ReplayTape, WorldSnapshot } from '@shared/index';
import { calls, metersLeft, START_CALL_TICK, type RaceCall } from './race-calls';

interface CallWindow {
  readonly cue: RaceCall;
  readonly start: number;
  readonly end: number;
}

/** Plan on the edited time axis. Leave a gap for the shout and for cuts to a new scene. */
export const createReplayCalls = (tape: ReplayTape, cuts: readonly CameraCut[]) => {
  const plan: CallWindow[] = [];
  const used = new Set<RaceCall>();
  const zones = tape.eventTimeline.flatMap((e) =>
    e.tag === 'zone_activated' && e.runnerId === 'player' ? [e.tick] : [],
  );
  let elapsed = 0;
  let lastStart = 0;
  let available = 0;
  for (let i = 0; i < cuts.length; i++) {
    const begin = cuts[i]!.startTick;
    lastStart = begin;
    let end = cuts[i]!.endTick;
    while (cuts[i + 1]?.startTick === end) end = cuts[++i]!.endTick;
    const add = (cue: RaceCall, start: number) => {
      const at = elapsed + start - begin;
      const stop = start + Math.ceil(60 * Math.max(1.45, calls[cue][2]));
      if (used.has(cue) || at < available || start < begin || stop + 8 >= end) return;
      if (zones.some((t) => start < t + 65 && stop > t - 21)) return;
      plan.push({ cue, start, end: stop });
      used.add(cue);
      available = at + 205;
    };
    if (begin === 0) add('start', START_CALL_TICK);
    for (const e of tape.eventTimeline) {
      if (e.tag !== 'overtake' || e.tick < Math.max(begin, 165) || e.tick >= end) continue;
      if (e.newRank === 1 && (e.passerId === 'player' || e.passedId === 'player'))
        add('lead', e.tick + 5);
      else if (e.passerId === 'player') add('pass', e.tick + 3);
    }
    elapsed += end - begin;
  }
  const finish = tape.totalTicks;
  const lastFree = Math.max(lastStart, finish - (elapsed - available));
  let finalAt = Infinity;
  return (race: WorldSnapshot): RaceCall | null => {
    const { tick } = race;
    const player = race.runners.find((r) => r.isPlayer);
    if (!player || player.finishTick !== null) return null;
    const remaining = metersLeft(race, player.progress01);
    if (
      finalAt === Infinity &&
      tick >= lastFree &&
      remaining <= 100 &&
      remaining > 55 &&
      tick + 94 < finish &&
      !zones.some((t) => tick < t + 65 && tick + 110 > t)
    ) {
      finalAt = tick;
    }
    if (tick >= finalAt && tick < finalAt + 90) return 'final';
    return plan.find((item) => item.start <= tick && item.end > tick)?.cue ?? null;
  };
};
