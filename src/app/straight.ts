import { SIM_HZ } from '@sim/constants';
import { straight, straightPass } from '@sim/straight';
import type { loadingScreen } from '@ui/loading';
import { straightHud } from '@ui/straight';
import type { Cast } from '@view/athlete';
import { createBasicScene } from '@view/scene';
import {
  straightAngle,
  straightCamera,
  straightTransfer,
  surveyMarks,
  type StraightAngle,
} from '@view/straight';

// Intentionally outside campaign bootstrap. This is one flying pass with a
// review clock and a fixed kit, never an alternative source of race results.
export async function showStraight(
  canvas: HTMLCanvasElement,
  ui: HTMLElement,
  performers: Cast,
  loading: ReturnType<typeof loadingScreen>,
) {
  await loading.paint();
  const pass = straightPass();
  const player = performers.get('player');
  if (!player) throw new Error('Missing 01 on the flying straight');
  const flyingStraight = straightTransfer(player.root);
  const scene = createBasicScene(canvas, pass.track, () => {}, 'atelier', performers);
  scene.scene.add(surveyMarks());
  await loading.ready(scene.ready);
  const gl = scene.renderer.getContext();
  if (!(gl instanceof WebGL2RenderingContext)) throw new Error('WebGL 2 required');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let angle: StraightAngle | undefined = reducedMotion ? 'side' : undefined;
  let elapsed = 0;
  let until: number = straight.seconds;
  let epoch: number | undefined;
  let request = 0;
  function draw(time: number) {
    const snapshot = pass.sample(time);
    const runner = snapshot.runners[0]!;
    const shot = angle ?? straightAngle(snapshot.elapsedSec);
    const dt = snapshot.elapsedSec - elapsed;
    elapsed = snapshot.elapsedSec;
    scene.render(snapshot, dt > 0 && dt < 0.12 ? dt : 0, {
      poseOverride: { cue: 'run', flyingStraight },
      frameCamera: (camera) => straightCamera(camera, runner, shot),
      reducedMotion,
    });
    hud.update(snapshot, shot, angle, epoch !== undefined);
  }
  function next(now: number) {
    if (epoch === undefined) return;
    const time = Math.max(0, (now - epoch) / 1000);
    if (time >= until) {
      epoch = undefined;
      draw(until);
      return;
    }
    const frame = Math.floor(time * SIM_HZ) / SIM_HZ;
    if (frame > elapsed) draw(frame);
    request = requestAnimationFrame(next);
  }
  function stop(time: number) {
    cancelAnimationFrame(request);
    epoch = undefined;
    draw(time);
  }
  function play(time: number, end: number) {
    cancelAnimationFrame(request);
    until = end;
    epoch = performance.now() - time * 1000;
    draw(time);
    request = requestAnimationFrame(next);
  }
  const hud = straightHud(ui, {
    toggle() {
      if (epoch !== undefined) stop(elapsed);
      else play(elapsed >= straight.seconds ? 0 : elapsed, straight.seconds);
    },
    twoCycles() {
      play(0, 2 / straight.cyclesPerSec);
    },
    seek: stop,
    step(by) {
      stop((Math.round(elapsed * SIM_HZ) + by) / SIM_HZ);
    },
    camera(view) {
      angle = view;
      draw(elapsed);
    },
  });
  window.addEventListener('resize', () => {
    scene.resize(window.innerWidth, window.innerHeight);
    draw(elapsed);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && epoch !== undefined) stop(elapsed);
  });
  draw(0);
  await loading.present(gl);
}
