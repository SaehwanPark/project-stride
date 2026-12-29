import type { DomainEvent, RunnerId } from '@shared/index';

interface Follow {
  readonly id: RunnerId;
  readonly lock: number;
}
interface Attempt extends Follow {
  readonly trigger: number;
}
interface Pass extends Attempt {
  readonly pass: number;
  readonly rank: number;
}
type Pursuit =
  | (Follow & { readonly tag: 'follow' })
  | (Attempt & { readonly tag: 'lost' | 'retry'; readonly zone?: number })
  | (Attempt & { readonly tag: 'attack' })
  | (Pass & { readonly tag: 'won' });

export interface Duel extends Pass {
  readonly late: boolean;
  readonly zone: number;
}

const finish = ({ id, lock, trigger, pass, rank }: Pass, zone: number, late: boolean): Duel => ({
  id,
  lock,
  trigger,
  pass,
  rank,
  late,
  zone,
});

// A missed release carries no target ID. It only explains a later pass if the
// player actually gets back into the same wake without following someone else.
export const duels = (events: readonly DomainEvent[], player: RunnerId) => {
  let pursuit: Pursuit | undefined;
  const matches: Duel[] = [];
  for (const e of events) {
    if (e.tag === 'overtake' && e.passerId === player && pursuit?.id === e.passedId) {
      if (e.proximity === 'split') {
        pursuit = undefined;
        continue;
      }
      if (pursuit.tag === 'attack' && e.tick - pursuit.trigger <= 128) {
        pursuit = { ...pursuit, tag: 'won', pass: e.tick, rank: e.newRank };
      } else {
        if (
          pursuit.tag === 'retry' &&
          pursuit.zone !== undefined &&
          e.tick - pursuit.zone < 90 &&
          e.tick - pursuit.trigger <= 252
        ) {
          matches.push(finish({ ...pursuit, pass: e.tick, rank: e.newRank }, pursuit.zone, true));
        }
        pursuit = undefined;
      }
      continue;
    }
    if (!('runnerId' in e) || e.runnerId !== player) continue;
    switch (e.tag) {
      case 'slipstream_locked':
        pursuit =
          pursuit?.tag === 'lost' && pursuit.id === e.targetId
            ? { ...pursuit, tag: 'retry' }
            : { tag: 'follow', id: e.targetId, lock: e.tick };
        break;
      case 'slingshot_triggered':
        pursuit = {
          tag: 'attack',
          id: e.targetId,
          trigger: e.tick,
          lock: pursuit?.tag === 'follow' && pursuit.id === e.targetId ? pursuit.lock : e.tick - 78,
        };
        break;
      case 'draft_lost':
        pursuit =
          pursuit?.tag === 'follow' ? { ...pursuit, tag: 'lost', trigger: e.tick } : undefined;
        break;
      case 'zone_activated':
        if (pursuit?.tag === 'won') {
          if (e.tick - pursuit.pass < 90) matches.push(finish(pursuit, e.tick, false));
          pursuit = undefined;
        } else if (pursuit?.tag === 'lost' || pursuit?.tag === 'retry') {
          pursuit = { ...pursuit, zone: e.tick };
        }
    }
  }
  return matches;
};
