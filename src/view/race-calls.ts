import type { WorldSnapshot } from '@shared/index';
import { METRE_RACE_ID } from '@sim/course-scale';

// The first live subtitle takes the green lamps’ place at the same tick.
export const START_CALL_TICK = 19;
const CLOSE_GAP_M = 1.6;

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
  let leadAt = -Infinity;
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
    for (const event of events) {
      if (event.tag !== 'overtake' || event.passerId !== player.id) continue;
      if (event.newRank === 1 && event.tick > 165) leadAt = event.tick;
      if (tick - passAt > 80) {
        passAt = tick;
        fromRank = previousRank;
      }
    }
    previousRank = player.rank;
    if (player.rank !== 1) {
      leadAt = -Infinity;
      if (current === 'lead') current = null;
    }
    if (tick >= until) current = null;
    if (events.some((e) => e.tag === 'zone_activated' && e.runnerId === player.id)) {
      // The final-distance call is still accurate during a kick. Keep its
      // original expiry, including the subtitle, without replaying it.
      if (race.stageId === METRE_RACE_ID && current === 'final') {
        available = Math.max(available, tick + 63);
      } else {
        available = tick + 63;
        current = null;
      }
    }
    // A push just before the marker should not move the 100 m call
    // down the straight. Other editions retain their original cooldown.
    const atMarker = remaining <= 100 && remaining > 60 && !spoken.has('final');
    if (tick < available && !(atMarker && race.stageId === METRE_RACE_ID)) return current;

    const say = (cue: RaceCall) => {
      spoken.add(cue);
      current = cue;
      until = tick + Math.ceil(60 * Math.max(1.55, calls[cue][2]));
      available = tick + (cue === 'final' ? 148 : 220);
      return cue;
    };
    if (tick >= START_CALL_TICK && tick <= 35 && !spoken.has('start')) return say('start');
    if (remaining <= 100) {
      if (atMarker) return say('final');
      const second = runners.find((r) => r.rank === 2);
      if (
        remaining > 23 &&
        remaining < 46 &&
        second &&
        player.rank <= 2 &&
        first.finishTick === null &&
        metersLeft(race, second.progress01) - metersLeft(race, first.progress01) < CLOSE_GAP_M &&
        !spoken.has('close')
      )
        return say('close');
      return current;
    }
    if (remaining < 190 || tick < 165 || first.finishTick !== null) return current;
    // A charged slingshot often ends with a manual ZONE press. Wait for the shout
    // instead of starting a sentence that would be cut off a few ticks later.
    if (player.aero.tag === 'slingshot_burst' && player.zoneCharge >= 0.99) return current;
    // A pass call would occupy the mic just as the front pair trade places.
    if (!spoken.has('lead') && player.rank <= 2) {
      const held = tick - leadAt;
      if (held >= 24 && held <= 43) return say('lead');
      if (remaining - metersLeft(race, first.progress01) < CLOSE_GAP_M) return current;
    }
    const gained = fromRank - player.rank;
    if (tick - passAt <= 80 && gained >= 2 && !spoken.has('double')) return say('double');
    if (tick - passAt >= 50 && tick - passAt <= 65 && gained === 1 && !spoken.has('pass'))
      return say('pass');
    return current;
  };
};
