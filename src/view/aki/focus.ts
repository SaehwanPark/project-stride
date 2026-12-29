import type { AthleteFrame } from '../athlete-cue';
import { pulse, type Intent } from './intent';

// Eye and jaw drawings share a neutral rest. A blink closes the previous
// look first, and the small pursed release displaces the open inhalation.
export function focus({ runner: r, time, mode }: AthleteFrame, move: Intent) {
  const { ready, grid, phase, exit, start, look, loaded, tired, gather, running, loose } = move;
  const checking = grid * pulse(ready, 0.244, 0.128);
  const second = grid * pulse(ready, 0.734, 0.094);
  const cycle = ((r.breathCount % 1) + 1) % 1;
  const blow = pulse(cycle, 0.114, 0.195);
  const lift = pulse(phase % 0.5, 0.261, 0.222);
  const drive = running * (1 - gather) * loaded;
  const attack = Math.max(exit * lift, drive * 0.62);
  const direction = running * look * 0.776 - 0.711 * checking;
  const glance = Math.abs(direction);
  const shut =
    grid * pulse(ready, 0.431, 0.017) + (1 - grid) * pulse((time + 0.211) % 3.179, 0.638, 0.086);
  const release = gather * loose;
  const exhale = Math.max(second, running * 0.763 * blow, attack * 0.918);
  const grin = release * (r.rank <= 3 ? 0.636 : 0.095);
  const grit = Math.max(0.638 * start, drive * 0.626) * (1 - exhale);
  const pant =
    (0.213 + 0.526 * tired + 0.177 * gather + 0.164 * pulse(cycle, 0.644, 0.248)) * running;
  const open = pant * (1 - exhale - grit) * (1 - grin);
  const alert = (1 - shut) * (1 - glance);
  const heavy = Math.max(0.842 * tired, 0.46 * gather) * (1 - drive);
  const surprise = mode === 'airborne' ? 0.623 : 0;
  const firm = alert * (1 - heavy) * (1 - surprise);
  const line = grid * 0.784 * pulse(ready, 0.928, 0.228) + 0.415 * start;

  return {
    checking,
    second,
    exhale,
    weights: {
      CheckL: Math.max(0, direction) * (1 - shut),
      CheckR: Math.max(0, -direction) * (1 - shut),
      Shut: shut,
      Wide: alert * surprise,
      Heavy: alert * heavy * (1 - surprise),
      Snap: firm * drive * 0.819,
      Line: firm * line * (1 - grit) * (1 - exhale),
      Breath: open,
      Exhale: exhale,
      Grit: grit,
      Smile: grin * (1 - exhale - grit),
    },
  };
}
