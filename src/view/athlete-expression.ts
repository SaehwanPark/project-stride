import { createIsolExpression } from './isol-expression';
import type { FaceTiming } from './athlete-rhythm';
import type { Answer } from './athlete-answer';
import type { FinishMotion } from './athlete-finish';
import type { Fatigue } from './athlete-fatigue';
import type { Effort } from './athlete-effort';
import * as THREE from 'three';
import type { DraftMotion } from './athlete-draft';
import { pulse, readBreath } from './athlete-breath';
import type { AthleteFrame, AthleteModel } from './athlete-cue';

const smooth = THREE.MathUtils.smoothstep;
export const expressionKeys = [
  'Ease',
  'Blink',
  'Set',
  'Inhale',
  'Win',
  'Drain',
  'OpenLips',
  'MouthDepth',
] as const;
type Key = (typeof expressionKeys)[number];

const blinkAt = (time: number, center: number) =>
  pulse(time, center - 0.062, center, center + 0.101);

const blink = (time: number, grid: boolean, aoi: boolean, face?: FaceTiming) => {
  if (face)
    return grid
      ? blinkAt(time, face.firstBlink) +
          (face.nextBlink === null ? 0 : blinkAt(time, face.nextBlink))
      : pulse((time + face.blinkOffset) % face.blinkPeriod, 1.53, 1.605, 1.731);
  return aoi
    ? grid
      ? pulse(time, 1.77, 1.826, 1.972)
      : pulse((time + 0.795) % 4.233, 2.28, 2.35, 2.438)
    : grid
      ? pulse(time, 0.79, 0.875, 0.993) + pulse(time, 2.079, 2.157, 2.267)
      : pulse((time + 1.37) % 3.823, 2.56, 2.633, 2.758);
};

export const createExpression = (root: THREE.Group, model: AthleteModel, face?: FaceTiming) => {
  const aoi = model === 'Aoi';
  const isol = model === 'Iseol' ? createIsolExpression(root) : null;
  const channels: { key: Key; weights: number[]; index: number }[] = [];
  const gaze = new THREE.Vector2();
  const lid = { value: 0 };
  root.traverse((part) => {
    if (!(part instanceof THREE.SkinnedMesh)) return;
    const weights = part.morphTargetInfluences;
    if (!weights) return;
    for (const key of expressionKeys) {
      const index = part.morphTargetDictionary?.[key];
      if (index !== undefined) channels.push({ key, weights, index });
    }
    if (part.material instanceof THREE.ShaderMaterial && part.material.name === 'Eyes') {
      part.material.uniforms.gaze = { value: gaze };
      part.material.uniforms.lid = lid;
    }
  });
  const value: Record<Key, number> = {
    Ease: 0,
    Blink: 0,
    Set: 0,
    Inhale: 0,
    Win: 0,
    Drain: 0,
    OpenLips: 0,
    MouthDepth: 0,
  };
  return (
    frame: AthleteFrame,
    { look, breath, shelter, check }: DraftMotion,
    { sprint, burst, crush, hold, shout }: Effort,
    { drag, haze, air }: Fatigue,
    finish: FinishMotion,
    reply: Answer,
  ) => {
    const { runner, time, cue, mode, lean, finishDrive } = frame;
    const grid = cue === 'grid';
    const idle = cue === 'idle';
    const effort = mode === 'last_spurt' || mode === 'zone';
    const breathe = 0.5 - 0.5 * Math.cos(2 * Math.PI * (idle ? time * 0.33 : runner.breathCount));
    const sideLook = grid ? pulse(time, 0.84, 1.284, 2.09) : 0;
    const lower = grid ? smooth(time, 1.8, 3.38) : 0;
    // No lash pop at the gun, or expression tied to frame rate.
    const shut = blink(time, grid, aoi, face);
    const open = 1 - shut;
    value.Blink = lid.value = shut;
    value.Set = open * (grid ? lower : idle ? 0 : cue === 'launch' || effort ? 0.97 : 0.49);
    value.Ease = open * (idle ? 0.91 : grid ? 0.84 * (1 - lower) : 0);
    value.Inhale = grid
      ? 0.084 + 0.837 * pulse(time, 0.825, 1.674, 2.65) + 0.17 * lower
      : idle
        ? 0.083 + 0.22 * breathe
        : cue === 'launch'
          ? 0.247 + 0.57 * smooth(time, 0, 0.3)
          : effort
            ? 0.78 + 0.2 * breathe
            : 0.276 + 0.338 * breathe;
    gaze.set(
      grid ? -0.079 * sideLook : idle ? 0.022 : lean * 0.133,
      grid ? -0.023 + 0.059 * lower : 0.031,
    );
    gaze.x = THREE.MathUtils.clamp(gaze.x + 0.058 * look, -0.09, 0.09);
    value.Inhale = THREE.MathUtils.lerp(value.Inhale * (1 - 0.41 * shelter), 0.998, breath);
    value.Set = Math.min(open, value.Set + 0.34 * open * (shelter + breath + 0.45 * check));
    value.Inhale = THREE.MathUtils.lerp(
      value.Inhale,
      shout ? 1 : 0.69 * sprint + 0.21 * crush + 0.52 * hold,
      Math.max(sprint, hold, crush, burst),
    );
    value.Set *= 1 - 0.25 * hold;
    gaze.y += sprint * 0.023 + crush * 0.04 - hold * 0.008;
    value.Drain = drag * open;
    value.Set *= 1 - drag;
    value.Inhale = THREE.MathUtils.lerp(value.Inhale, air, drag);
    gaze.y -= 0.058 * haze;
    value.Win = 0;
    if (aoi) {
      const inhale = grid
        ? pulse(time, 0.67, 1.18, 2.36)
        : idle
          ? 0.21
          : pulse(runner.breathCount % 1, 0.07, 0.26, 0.51);
      value.Inhale = Math.min(
        1,
        0.12 * value.Inhale + (effort ? 0.74 : 0.54) * inhale + 0.34 * drag + 0.14 * crush,
      );
      value.Set = Math.min(open, value.Set + open * (grid ? 0.17 : 0.36) * (1 - drag));
      value.Ease *= 0.22;
      gaze.x += grid ? 0.105 * sideLook : 0.013 * open;
      gaze.y -= 0.018;
    }
    if (face) {
      const { check: mark, lookX, lookY, breathe: depth, focus, ease, exhale, mouth } = face;
      const warm = grid ? 1 - smooth(time, 2.12, 3.48) : idle ? 1 : 0;
      const airBeat = pulse((runner.breathCount + exhale) % 1, 0.064, 0.243, 0.718);
      const watch = grid ? pulse(time, mark - 0.57, mark - 0.28, mark + 0.69) : 0;
      const inhale = grid
        ? 0.071 + depth * pulse(time, mark - 0.42, mark + 0.287, mark + 1.06) + 0.137 * lower
        : mouth + (0.25 + 0.14 * depth) * airBeat;
      gaze.x = THREE.MathUtils.clamp(
        grid ? lookX * watch : lookX * 0.19 * airBeat + lean * 0.104 + 0.064 * look,
        -0.096,
        0.096,
      );
      gaze.y = THREE.MathUtils.clamp(
        grid ? -0.018 + 0.051 * lower + lookY * watch : gaze.y + lookY * 0.26 * airBeat,
        -0.104,
        0.102,
      );
      value.Inhale = THREE.MathUtils.lerp(
        value.Inhale,
        Math.min(1, inhale),
        (effort ? 0.26 : 0.85) * (1 - 0.92 * drag) * (1 - 0.53 * shelter),
      );
      value.Set = Math.min(open, open * focus * (1 - warm) * (1 - drag) * 0.64 + value.Set * 0.49);
      value.Ease = ease * open * warm;
    }
    const action = readBreath(model, face, frame);
    value.Set = Math.max(value.Set, open * action.focus * (1 - drag));
    value.Ease *= 1 - action.focus;
    const drive = Math.max(sprint, burst, hold, breath, finishDrive ? 1 : 0);
    const strength = THREE.MathUtils.lerp(0.56 + 0.29 * value.Inhale, 1, drive);
    let lips = grid ? action.lips : action.lips * strength * (1 - 0.38 * shelter);
    lips = THREE.MathUtils.lerp(lips * (1 - crush), shout ? 1 : air, shout ? 1 : drag);
    if (reply && !finish) {
      gaze.x = THREE.MathUtils.clamp(gaze.x + reply.eyes, -0.104, 0.104);
      gaze.y += reply.raise;
      // Brace with the mouth closed. The next backswing releases the breath.
      lips = THREE.MathUtils.lerp(lips, smooth(reply.lips, 0.15, 0.98), reply.force);
      value.Inhale = THREE.MathUtils.lerp(value.Inhale, 0.81, reply.resist * 0.7);
      value.Set = THREE.MathUtils.lerp(value.Set, open, reply.resist);
      value.Ease *= 1 - reply.force;
    }
    if (finish) {
      const { reach, joy, loss, relief, air, look, lift } = finish;
      const relax = Math.max(relief, joy, loss);
      value.Set = THREE.MathUtils.lerp(value.Set, open, reach) * (1 - relax);
      value.Ease = open * relief * 0.45 * (1 - Math.max(joy, loss));
      value.Drain = THREE.MathUtils.lerp(value.Drain, open * loss, relax);
      // Keep the corners lifted through the blink at the end of the exhale.
      value.Win = joy;
      value.Inhale = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(value.Inhale, 0.94, reach),
        air,
        relief,
      );
      // A raised chest does not hold the jaw open. Let the winner finish
      // breathing out before smiling, and keep the tired jaw slack.
      const recovery = THREE.MathUtils.lerp(0.28 + 0.42 * action.lips, 0.98, air);
      const smile = isol ? 1 : 1 - joy * smooth(runner.afterLineSec ?? 0, 1.12, 2.18);
      lips = THREE.MathUtils.lerp(lips, recovery * smile, relief);
      gaze.x += look;
      gaze.y += lift;
    }
    value.OpenLips = THREE.MathUtils.clamp(lips, 0, 1);
    value.MouthDepth = smooth(value.OpenLips, 0.54, 1);
    isol?.(value, runner.afterLineSec ?? 0, lid);
    for (const binding of channels) binding.weights[binding.index] = value[binding.key];
    return value.Inhale;
  };
};
