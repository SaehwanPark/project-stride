import type { AeroState, Ratio01, RunnerSnapshot } from '@shared/index';

type Target = Pick<RunnerSnapshot, 'id' | 'worldPos'>;
type Viewpoint = Pick<RunnerSnapshot, 'worldPos' | 'right' | 'forward'>;

export type DraftHint = { readonly target: Target } & (
  | { readonly action: 'charging'; readonly charge: Ratio01 }
  | { readonly action: 'ready' | 'left' | 'right' }
);

export function draftHint(wake: AeroState, runners: readonly Target[]): DraftHint | null {
  if (wake.tag === 'clean_air') return null;
  const target = runners.find((r) => r.id === wake.targetId);
  if (!target) return null;
  if (wake.tag === 'slingshot_burst') {
    return { target, action: wake.side === -1 ? 'left' : 'right' };
  }
  return wake.charge >= 1
    ? { target, action: 'ready' }
    : { target, action: 'charging', charge: wake.charge };
}

// A release and a new lock on the same runner can fall between two paints.
export function sameDraft(previous: DraftHint | null, next: DraftHint | null) {
  if (!previous || !next) return previous === next;
  if (previous.target.id !== next.target.id) return false;
  if (previous.action === 'charging' && next.action === 'charging') {
    return next.charge >= previous.charge;
  }
  return previous.action === next.action;
}

const actions = { ready: '100% · A / D', left: '← 돌파', right: '돌파 →' };

export function draftLabel(player: Viewpoint, hint: DraftHint | null, measured = false) {
  if (!hint) return null;
  const { target, action } = hint;
  const label = action === 'charging' ? `추종 ${Math.floor(100 * hint.charge)}%` : actions[action];
  const dx = target.worldPos.x - player.worldPos.x;
  const dz = target.worldPos.z - player.worldPos.z;
  const dy = measured ? target.worldPos.y - player.worldPos.y : 0;
  const side = dx * player.right.x + dz * player.right.z;
  const ahead = dx * player.forward.x + dz * player.forward.z;
  const direction = Math.abs(side) < 0.45 ? '' : side > 0 ? '오른쪽' : '왼쪽';
  const depth = Math.abs(ahead) < 0.65 ? '' : ahead > 0 ? '앞' : '뒤';
  const bearing = [direction, depth].filter(Boolean).join(' ') || '옆';
  return `${label} · ${bearing} ${Math.hypot(dx, dz, dy).toFixed(1)}m`;
}
