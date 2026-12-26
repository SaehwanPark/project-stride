import type { PerspectiveCamera } from 'three';
import { atMicrophone } from './broadcast-mic';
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
      for (const source of active) source.stop(source.context.currentTime + 0.035);
      active.clear();
      lastGroup = -Infinity;
    },
    crowded(race: WorldSnapshot, listener: RunnerSnapshot) {
      return race.runners.some(
        (r) => !r.isPlayer && r.finishTick === null && separation(r, listener) < 4.8,
      );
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
      camera?: PerspectiveCamera,
    ) {
      const focus = listener.aero.tag === 'clean_air' ? null : listener.aero.targetId;
      const featured = focus === step.runnerId;
      if (active.size >= (focus && !featured ? 6 : 8)) return;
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
      if (focus && !featured) closer++;
      const grouped = !featured && (distance > 10 || closer >= 3);
      if (grouped && when - lastGroup < 0.14) return;
      if (grouped) lastGroup = when;
      const dx = runner.worldPos.x - listener.worldPos.x;
      const dz = runner.worldPos.z - listener.worldPos.z;
      const side = dx * listener.right.x + dz * listener.right.z;
      const ahead = dx * listener.forward.x + dz * listener.forward.z;
      const closing = Math.max(-5, Math.min(5, Math.sign(ahead) * (listener.speed - runner.speed)));
      const mic = camera && atMicrophone(camera, runner);
      const pan = grouped ? 0 : (mic?.pan ?? Math.tanh(side * 0.95) * 0.94);
      const depth = ahead < 0 ? Math.max(0.61, 1 + ahead * 0.1) : 1;
      const level = featured ? 0.95 : focus ? 0.26 : closer === 0 ? 0.86 : 0.56;
      const gain = grouped
        ? 0.04
        : mic
          ? level * mic.gain * 0.79
          : (depth * (level + closing * 0.026)) / (1 + distance * 0.26);
      const rear = output.context.createBiquadFilter();
      rear.type = 'lowpass';
      rear.frequency.value = mic
        ? 6500 + mic.gain * 6800
        : ahead < 0
          ? Math.max(1500, 7200 + ahead * 910)
          : 15500;
      rear.connect(output);
      const source = play(step, rear, when, gain, pan);
      if (!source) return;
      source.playbackRate.value *= 1 + closing * 0.012;
      active.add(source);
      source.onended = () => {
        active.delete(source);
        rear.disconnect();
      };
    },
  };
};
