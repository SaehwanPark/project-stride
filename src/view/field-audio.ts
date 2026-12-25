import type { RunnerSnapshot, WorldSnapshot } from '@shared/index';
import type { createFootfalls } from './footfalls';

type Player = ReturnType<typeof createFootfalls>;

const separation = (a: RunnerSnapshot, b: RunnerSnapshot) =>
  Math.hypot(a.worldPos.x - b.worldPos.x, a.worldPos.y - b.worldPos.y, a.worldPos.z - b.worldPos.z);

/** Only sim competitors occur in this list. A PB ghost is a view-only pose. */
export const createFieldAudio = (play: Player) => {
  const active = new Set<AudioBufferSourceNode>();
  let lastGroup = -Infinity;

  return {
    reset() {
      for (const source of active) source.stop();
      active.clear();
      lastGroup = -Infinity;
    },
    get size() {
      return active.size;
    },
    strike(
      step: Parameters<Player>[0],
      snapshot: WorldSnapshot,
      listener: RunnerSnapshot,
      output: AudioNode,
      when: number,
    ) {
      if (active.size >= 8) return;
      const runner = snapshot.runners.find((r) => r.id === step.runnerId);
      if (!runner || runner.finishTick !== null) return;
      const distance = separation(listener, runner);
      if (distance > 24) return;
      let closer = 0;
      for (const other of snapshot.runners) {
        if (other === listener || other === runner || other.finishTick !== null) continue;
        const gap = separation(listener, other);
        if (gap < distance || (gap === distance && other.id < runner.id)) closer++;
      }
      const grouped = distance > 10 || closer >= 3;
      if (grouped && when - lastGroup < 0.14) return;
      if (grouped) lastGroup = when;
      const dx = runner.worldPos.x - listener.worldPos.x;
      const dz = runner.worldPos.z - listener.worldPos.z;
      const side = dx * listener.right.x + dz * listener.right.z;
      const ahead = dx * listener.forward.x + dz * listener.forward.z;
      const closing = Math.max(-5, Math.min(5, Math.sign(ahead) * (listener.speed - runner.speed)));
      const pan = grouped ? 0 : Math.tanh(side * 0.95) * 0.94;
      const depth = ahead < 0 ? 0.82 : 1;
      const gain = grouped ? 0.055 : (depth * (0.56 + closing * 0.031)) / (1 + distance * 0.26);
      const source = play(step, output, when, gain, pan);
      if (!source) return;
      source.playbackRate.value *= 1 + closing * 0.012;
      active.add(source);
      source.onended = () => active.delete(source);
    },
  };
};
