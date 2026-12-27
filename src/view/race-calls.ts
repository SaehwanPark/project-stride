import type { RunnerId, WorldSnapshot } from '@shared/index';

// The first live subtitle takes the green lamps’ place at the same tick.
export const START_CALL_TICK = 19;

export const calls = {
  start: ['출발합니다!', 0.32, 0.94],
  pass: ['파고듭니다!', 2.5, 1.05],
  double: ['단숨에 두 명을 제칩니다!', 4.69, 1.83],
  lead: ['선두가 바뀝니다!', 7.04, 1.28],
  final: ['마지막 100m!', 9.24, 1.24],
  close: ['박빙입니다!', 11.45, 1.02],
  win: ['한이솔, 우승입니다!', 13.77, 1.78],
  pb: ['개인 최고 기록입니다!', 15.97, 1.75],
  finish: ['결승선을 통과합니다!', 18.24, 1.65],
} as const;

export type RaceCall = keyof typeof calls;

export const metersLeft = (race: WorldSnapshot, progress: number) =>
  (1 - progress) * race.totalLength;

/** Current incidents only. Never queue calls behind a sprint or a cut. */
export const createCommentary = () => {
  let current: RaceCall | null = null;
  let until = 0;
  let available = 0;
  let leader: RunnerId | undefined;
  let changedAt = -Infinity;
  let previousRank = 0;
  let passAt = -Infinity;
  let fromRank = 0;
  const spoken = new Set<RaceCall>();

  return (race: WorldSnapshot): RaceCall | null => {
    const { tick, runners, events } = race;
    const player = runners.find((r) => r.isPlayer);
    const first = runners.find((r) => r.rank === 1);
    if (!player || !first || player.finishTick !== null) return null;
    const remaining = metersLeft(race, player.progress01);
    if (leader !== first.id) {
      changedAt = leader && tick > 165 ? tick : -Infinity;
      leader = first.id;
    }
    if (events.some((e) => e.tag === 'overtake' && e.passerId === player.id)) {
      if (tick - passAt > 80) {
        passAt = tick;
        fromRank = previousRank;
      }
    }
    previousRank = player.rank;
    if (tick >= until) current = null;
    if (events.some((e) => e.tag === 'zone_activated' && e.runnerId === player.id)) {
      available = tick + 63;
      current = null;
    }
    if (tick < available) return current;

    const say = (cue: RaceCall) => {
      spoken.add(cue);
      current = cue;
      until = tick + Math.ceil(60 * Math.max(1.55, calls[cue][2]));
      available = tick + (cue === 'final' ? 148 : 220);
      return cue;
    };
    if (tick >= START_CALL_TICK && tick <= 35 && !spoken.has('start')) return say('start');
    if (remaining <= 100) {
      if (remaining > 60 && !spoken.has('final')) return say('final');
      const second = runners.find((r) => r.rank === 2);
      if (
        remaining > 23 &&
        remaining < 46 &&
        second &&
        player.rank <= 2 &&
        first.finishTick === null &&
        metersLeft(race, second.progress01) - metersLeft(race, first.progress01) < 1.6 &&
        !spoken.has('close')
      )
        return say('close');
      return current;
    }
    if (remaining < 190 || tick < 165 || first.finishTick !== null) return current;
    if (tick - changedAt >= 14 && tick - changedAt <= 43 && !spoken.has('lead')) return say('lead');
    // A charged slingshot often ends with a manual ZONE press. Wait for the shout
    // instead of starting a sentence that would be cut off a few ticks later.
    if (player.aero.tag === 'slingshot_burst' && player.zoneCharge >= 0.99) return current;
    const gained = fromRank - player.rank;
    if (tick - passAt <= 80 && gained >= 2 && !spoken.has('double')) return say('double');
    if (tick - passAt >= 50 && tick - passAt <= 65 && gained === 1 && !spoken.has('pass'))
      return say('pass');
    return current;
  };
};
