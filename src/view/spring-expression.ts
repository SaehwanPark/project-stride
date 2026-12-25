import type { VRM } from '@pixiv/three-vrm';
import type { RunnerSnapshot } from '@shared/index';

export interface ExpressionState {
  name: 'cruising' | 'drafting' | 'last_spurt' | 'zone' | 'bonk' | 'finish';
  happy: number;
  angry: number;
  sad: number;
  aa: number;
  blink: number;
  browAngle: number; // + determined V, - droopy sad
  browHeight: number;
  mouthOpen: number;
  mouthSmile: number; // + smile, - grimace/frown
}

export const createExpressionState = (): ExpressionState => ({
  name: 'cruising',
  happy: 0.15,
  angry: 0,
  sad: 0,
  aa: 0,
  blink: 0,
  browAngle: 0,
  browHeight: 0,
  mouthOpen: 0,
  mouthSmile: 0.35,
});

export interface SpringWindResult {
  windStrength: number;
  turbulenceX: number;
  turbulenceY: number;
}

const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

/**
 * Dynamic SpringBone wind + high-frequency turbulence formula (docs/04-visual-animation-spec.md §4.1):
 * windStrength = clamp((speed / 22)^1.5 * 3.5, 0, 5.0)
 * + 6~12Hz harmonic turbulence so hair tips, ponytail, tail & ribbons stream horizontally at 60+ km/h.
 */
export const computeSpringWind = (
  speed: number,
  elapsedSec: number,
  runnerOffset: number,
  out: SpringWindResult,
): void => {
  const ratio = Math.max(0, speed) / 22;
  const windStrength = clamp(Math.pow(ratio, 1.5) * 3.5, 0, 5.0);
  // Multi-frequency 6.5Hz / 9.2Hz / 11.7Hz organic wind flutter
  const turbX =
    Math.sin(elapsedSec * 2 * Math.PI * 7.2 + runnerOffset) * 0.55 +
    Math.sin(elapsedSec * 2 * Math.PI * 11.4 + runnerOffset * 1.7) * 0.45;
  const turbY =
    Math.cos(elapsedSec * 2 * Math.PI * 6.4 + runnerOffset * 1.3) * 0.5 +
    Math.sin(elapsedSec * 2 * Math.PI * 9.6 + runnerOffset * 2.1) * 0.5;

  out.windStrength = windStrength;
  out.turbulenceX = turbX;
  out.turbulenceY = turbY;
};

/**
 * Evaluates natural eye blink (3.2~4.8s period per runner) and expression blendshapes (spec §4.2).
 */
export const solveExpressionState = (
  modeTag: RunnerSnapshot['locomotion']['tag'],
  aeroTag: RunnerSnapshot['aero']['tag'],
  isFinished: boolean,
  stridePhase: number,
  elapsedSec: number,
  runnerOffset: number,
  out: ExpressionState,
): void => {
  // Natural periodic blink (every ~3.8s, 0.14s blink pulse)
  const blinkCycle = 3.6 + (runnerOffset % 1.2);
  const bt = (elapsedSec + runnerOffset * 1.9) % blinkCycle;
  const naturalBlink = bt < 0.14 ? Math.sin((bt / 0.14) * Math.PI) : 0;

  if (isFinished) {
    out.name = 'finish';
    out.happy = 1.0;
    out.angry = 0;
    out.sad = 0;
    out.aa = 0.25;
    out.blink = naturalBlink * 0.5;
    out.browAngle = -0.04;
    out.browHeight = 0.008;
    out.mouthOpen = 0.35;
    out.mouthSmile = 1.0;
  } else if (modeTag === 'bonk') {
    const gasp = 0.5 + 0.5 * Math.sin(elapsedSec * 6.5 + runnerOffset);
    out.name = 'bonk';
    out.happy = 0;
    out.angry = 0;
    out.sad = 0.85;
    out.aa = 0.32 + gasp * 0.28;
    out.blink = Math.max(0.45, naturalBlink);
    out.browAngle = -0.32;
    out.browHeight = -0.008;
    out.mouthOpen = 0.45 + gasp * 0.38;
    out.mouthSmile = -0.75;
  } else if (modeTag === 'zone') {
    out.name = 'zone';
    out.happy = 0;
    out.angry = 0.9;
    out.sad = 0;
    out.aa = 0.35;
    out.blink = naturalBlink * 0.2;
    out.browAngle = 0.34;
    out.browHeight = -0.005;
    out.mouthOpen = 0.55;
    out.mouthSmile = 0.15;
  } else if (modeTag === 'last_spurt') {
    out.name = 'last_spurt';
    out.happy = 0;
    out.angry = 0.78;
    out.sad = 0;
    out.aa = 0.28 + Math.abs(Math.sin(stridePhase)) * 0.12;
    out.blink = naturalBlink * 0.25;
    out.browAngle = 0.28;
    out.browHeight = -0.004;
    out.mouthOpen = 0.42;
    out.mouthSmile = 0.1;
  } else if (aeroTag === 'drafting' || aeroTag === 'slingshot_burst') {
    out.name = 'drafting';
    out.happy = 0;
    out.angry = 0.38;
    out.sad = 0;
    out.aa = 0.14 + Math.abs(Math.sin(stridePhase)) * 0.08;
    out.blink = naturalBlink;
    out.browAngle = 0.14;
    out.browHeight = -0.002;
    out.mouthOpen = 0.18;
    out.mouthSmile = 0.08;
  } else {
    out.name = 'cruising';
    out.happy = 0.18;
    out.angry = 0;
    out.sad = 0;
    out.aa = 0.04;
    out.blink = naturalBlink;
    out.browAngle = 0.03;
    out.browHeight = 0.002;
    out.mouthOpen = 0.06;
    out.mouthSmile = 0.55;
  }
};

/**
 * Configures SpringBone joints on a real loaded @pixiv/three-vrm model
 * per docs/04-visual-animation-spec.md §4.1 (hair/ribbon/skirt stiffness + drag + gravity).
 */
export const tuneLoadedVrmSpringBones = (vrm: VRM): void => {
  const manager = vrm.springBoneManager;
  if (!manager) return;

  for (const joint of manager.joints) {
    const name = joint.bone.name.toLowerCase();
    if (name.includes('skirt') || name.includes('dress') || name.includes('pleat')) {
      joint.settings.stiffness = 0.75;
      joint.settings.dragForce = 0.35;
      joint.settings.gravityPower = 0.22;
    } else if (name.includes('ribbon') || name.includes('scarf') || name.includes('cape')) {
      joint.settings.stiffness = 0.26;
      joint.settings.dragForce = 0.22;
      joint.settings.gravityPower = 0.25;
    } else if (name.includes('hair') || name.includes('tail') || name.includes('pony')) {
      joint.settings.stiffness = 0.44;
      joint.settings.dragForce = 0.3;
      joint.settings.gravityPower = 0.34;
    }
  }
};

/**
 * Applies speed-linked wind + turbulence directly into a loaded VRM's SpringBone joints.
 */
export const applyWindToVrmSpringBones = (
  vrm: VRM,
  localBackX: number,
  localBackY: number,
  localBackZ: number,
  wind: SpringWindResult,
): void => {
  const manager = vrm.springBoneManager;
  if (!manager) return;
  const speedBlend = clamp(wind.windStrength / 3.2, 0, 1);
  const f = wind.windStrength * 0.28;
  const turbScale = 0.01 + speedBlend * 0.075;
  const baseGravY = -1.0 * (1 - speedBlend * 0.86);
  for (const joint of manager.joints) {
    const name = joint.bone.name.toLowerCase();
    const mult = name.includes('ribbon') ? 1.3 : name.includes('skirt') ? 0.5 : 1.0;
    joint.settings.gravityDir
      .set(
        localBackX * f * mult + wind.turbulenceX * turbScale * mult,
        localBackY * f * mult + baseGravY + wind.turbulenceY * turbScale * 0.7 * mult,
        localBackZ * f * mult,
      )
      .normalize();
  }
};

/**
 * Applies solved ExpressionState to a loaded VRM's expressionManager.
 */
export const applyExpressionToVrm = (vrm: VRM, expr: ExpressionState): void => {
  const em = vrm.expressionManager;
  if (!em) return;
  em.setValue('happy', expr.happy);
  em.setValue('angry', expr.angry);
  em.setValue('sad', expr.sad);
  em.setValue('aa', expr.aa);
  em.setValue('blink', expr.blink);
};
