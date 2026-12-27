import { sampleTrackAtNormalizedT, trackToWorldPos, type CompiledTrack } from '@sim/track-math';
import type { RunnerSnapshot, PropAnchor } from '@shared/index';
import type { PerspectiveCamera } from 'three';

// A pair of short reactions from the front rail. The cue follows the seats,
// including the reverse angle on a broadcast cut.
function terrace(
  ctx: AudioContext,
  buffer: AudioBuffer,
  track: CompiledTrack,
  anchor: PropAnchor,
  out: AudioNode,
) {
  const { lateralOffset: side, t, branchId } = anchor;
  // Front rail and the next section occupy separate takes in rail.mp3.
  const point = trackToWorldPos(sampleTrackAtNormalizedT(track, branchId, t), side);
  const gain = ctx.createGain(),
    pan = ctx.createStereoPanner();
  gain.gain.value = 0;
  gain.connect(pan).connect(out);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(gain);
  let started = false;
  return {
    update(runner: RunnerSnapshot, camera?: PerspectiveCamera) {
      const ahead = (t - runner.progress01 * track.laps) * track.totalLength;
      if (!started && ahead > -7 && ahead < Math.max(9, 0.87 * runner.speed)) {
        const [offset, duration] = side > 0 ? ([3, 3.64] as const) : ([0, 3] as const);
        source.start(ctx.currentTime, offset, duration);
        started = true;
      }
      const listener = camera?.position ?? runner.worldPos;
      const dx = point.x - listener.x,
        dz = point.z - listener.z;
      const dist = Math.max(1, Math.hypot(dx, dz, point.y + 2 - listener.y));
      const m = camera?.matrixWorldInverse.elements;
      const local = m ? dx * m[0] + dz * m[8] : dx * runner.right.x + dz * runner.right.z;
      pan.pan.setTargetAtTime(Math.tanh((1.22 * local) / dist), ctx.currentTime, 0.05);
      const falloff = 1 / (1 + Math.max(0, dist - 12) * 0.047);
      gain.gain.setTargetAtTime(0.51 * falloff, ctx.currentTime, 0.075);
    },
    release(at: number) {
      gain.gain.cancelScheduledValues(at);
      gain.gain.setTargetAtTime(0, at, 0.01);
      if (started) source.stop(at + 0.085);
    },
  };
}

export const createSendOff = (ctx: AudioContext) => {
  let clip: AudioBuffer | undefined;
  let front: ReturnType<typeof terrace>[] | undefined;
  void fetch('/assets/audio/rail.mp3')
    .then((r) => (r.ok ? r.arrayBuffer() : undefined))
    .then((data) => data && ctx.decodeAudioData(data))
    .then((b) => {
      clip = b;
    })
    .catch(() => undefined);
  const reset = (at = ctx.currentTime) => {
    front?.forEach((s) => s.release(at));
    front = undefined;
  };
  return {
    reset,
    update(
      output: AudioNode,
      track: CompiledTrack,
      player: RunnerSnapshot,
      camera?: PerspectiveCamera,
    ) {
      if (player.progress01 * track.laps > 0.12) {
        if (front) reset();
        return;
      }
      const buffer = clip;
      if (!buffer) return;
      front ??= track.props
        .filter((p) => p.kind === 'grandstand' && p.t < 0.1)
        .map((p) => terrace(ctx, buffer, track, p, output));
      front.forEach((s) => s.update(player, camera));
    },
  };
};
