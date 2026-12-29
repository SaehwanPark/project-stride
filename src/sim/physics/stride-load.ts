import { clampRatio01, type AeroState, type LocomotionMode, type StrideLoad } from '@shared/index';
import { SIM_DT } from '../constants';
import { tour, type RaceMetric } from '../course-scale';
import type { RunnerState } from '../state';

// A shoulder can disappear from the gaze cone halfway through a push.
// Remember its side in the fixed-tick pose state, never in the camera.
// The impulse is independent of rank, drafting and passing rules.
function shoulder(runner: RunnerState, field: readonly RunnerState[], metric: RaceMetric) {
  if (runner.speed < 6) return 0;
  let side = 0;
  for (const peer of field) {
    if (
      peer.id === runner.id ||
      peer.branchId !== runner.branchId ||
      peer.lap !== runner.lap ||
      peer.finishTick !== null
    )
      continue;
    const gap =
      metric.kind === 'metre'
        ? Math.abs(
            (peer.worldPos.x - runner.worldPos.x) * runner.forward.x +
              (peer.worldPos.y - runner.worldPos.y) * runner.forward.y +
              (peer.worldPos.z - runner.worldPos.z) * runner.forward.z,
          )
        : Math.abs(runner.s - peer.s) * metric.scale;
    const across = (peer.avoidance?.d ?? peer.d) - (runner.avoidance?.d ?? runner.d);
    const width = Math.abs(across);
    const close = clampRatio01((0.46 - gap) / 0.31);
    const near = clampRatio01((3.24 - width) / 1.31) * clampRatio01((width - 0.29) / 0.54);
    side += Math.sign(across) * close * near;
  }
  return Math.min(1, Math.max(-1, side));
}

// Keep the impulse in fixed-tick history. A cut or a replay seek can
// start partway through an effort without replaying its onset.
export function strideLoad(
  runner: RunnerState,
  speed: number,
  aero: AeroState,
  mode: LocomotionMode,
  field: readonly RunnerState[],
  metric: RaceMetric = tour,
): StrideLoad {
  const before = runner.strideLoad;
  const phase = (runner.stridePhase % Math.PI) / (2 * Math.PI);
  const planted = runner.lastContact && phase <= runner.lastContact.stance;
  const change = (speed - runner.speed) / SIM_DT;
  const absorb = (key: keyof StrideLoad, target: number, seconds: number) => {
    const body = before?.[key] ?? 0;
    return clampRatio01(body + (clampRatio01(target) - body) * (1 - Math.exp(-SIM_DT / seconds)));
  };
  const shelter = aero.tag === 'drafting' ? 0.28 + 0.72 * aero.charge : 0;
  const spurt = mode.tag === 'last_spurt' ? 0.32 + 0.68 * mode.intensity : 0;
  const old = before?.contest ?? 0;
  const side = shoulder(runner, field, metric);
  const release = Math.abs(side) < Math.abs(old);
  // Carry effort in flight, then let the next knee receive and clear it.
  const tau = release ? (planted ? 0.074 : 0.21) : 0.083;
  return {
    contest: side + (old - side) * Math.exp(-SIM_DT / tau),
    shelter: absorb('shelter', shelter, planted ? 0.112 : 0.195),
    accelerate: absorb(
      'accelerate',
      change / (metric.kind === 'metre' ? 6 : 10),
      planted ? 0.074 : 0.165,
    ),
    brake: absorb(
      'brake',
      mode.tag === 'bonk' ? 0 : -change / (metric.kind === 'metre' ? 5 : 11),
      planted ? 0.085 : 0.19,
    ),
    // Keep the chest on its way forward through a short brake tap. Store
    // the response on the fixed clock so a replay can enter mid-step.
    ...(metric.kind === 'metre'
      ? { brakePosture: absorb('brakePosture', before?.brake ?? 0, planted ? 0.084 : 0.126) }
      : {}),
    spurt: absorb('spurt', spurt, 0.117),
    fatigue: absorb(
      'fatigue',
      mode.tag === 'bonk' ? 1 : runner.locomotion.tag === 'bonk' ? 1 : runner.recovery,
      planted ? 0.128 : 0.243,
    ),
  };
}
