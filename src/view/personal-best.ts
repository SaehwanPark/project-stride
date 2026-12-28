import * as THREE from 'three';
import { push } from '@sim/isol-stride';
import type { Cast } from './athlete';
import type { CompiledTrack } from '@sim/track-math';
import type { RunnerSnapshot } from '@shared/index';
import type { CinematicPostFxHandle } from './postfx-pass';
import { createGhostLabel } from './ghost-label';

export interface PersonalBest {
  readonly player: RunnerSnapshot;
  readonly field: readonly RunnerSnapshot[];
  readonly knownKit: boolean;
}

export function personalBestView(
  runner: NonNullable<Cast['personalBest']>,
  post: CinematicPostFxHandle,
) {
  const actor = new THREE.Group();
  actor.name = 'PersonalBest';
  actor.add(runner.root);
  actor.visible = false;
  runner.root.traverse((part) => {
    part.layers.set(0);
    part.castShadow = false;
    part.receiveShadow = false;
    // In this offscreen pass the shoe carries its own ink. Live feet keep
    // the same silhouette mask as the rest of a live athlete.
    if (
      part instanceof THREE.Mesh &&
      part.material instanceof THREE.ShaderMaterial &&
      part.material.defines.SHOE
    ) {
      part.material.defines.PERSONAL_BEST = 1;
    }
  });
  const label = createGhostLabel();
  label.visible = false;
  label.material.transparent = false;
  label.material.alphaTest = 0.54;
  label.material.depthWrite = true;
  label.center.set(0.5, 0);
  const anchor = runner.root.getObjectByName('Head')!;
  const up = new THREE.Vector3(0, 1, 0),
    tilt = up.clone(),
    yaw = new THREE.Quaternion();
  const fade = { value: 0 },
    known = { value: 1 };
  const previous = new THREE.Scene();
  previous.add(actor, label);
  const depth = new THREE.DepthTexture(1, 1);
  const surface = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    depthTexture: depth,
  });
  Object.assign(post.material.uniforms, {
    pbInk: { value: surface.texture },
    pbDepth: { value: depth },
    pbStrength: fade,
    pbRecorded: known,
  });
  return {
    show(
      record: PersonalBest | undefined,
      alpha: number,
      track: CompiledTrack,
      time: number,
      dt: number,
      reduced: boolean,
    ) {
      actor.visible = label.visible = !!record && alpha > 0;
      fade.value = record ? alpha : 0;
      if (!record || !actor.visible) return;
      const r = record.player;
      known.value = Number(record.knownKit);
      const phase = (((r.stridePhase / (2 * Math.PI)) % 1) + 1) % 1;
      const cue =
        r.stridePhase < push.end * Math.PI * 2 && time < 2
          ? 'launch'
          : r.speed < 0.25
            ? 'idle'
            : 'run';
      actor.position.copy(r.worldPos);
      tilt.copy(up).lerp(r.up, 0.72).normalize();
      actor.quaternion
        .setFromUnitVectors(up, tilt)
        .multiply(yaw.setFromAxisAngle(up, r.headingYaw));
      actor.updateMatrixWorld(true);
      runner.pose({
        runner: r,
        track,
        field: record.field,
        cue,
        phase,
        speed: r.speed,
        time,
        dt,
        lean: r.leanAngle,
        mode: r.locomotion.tag,
        reduced,
      });
      anchor.getWorldPosition(label.position);
      label.position.y = Math.max(label.position.y + 0.428, actor.position.y + 1.936);
    },
    draw(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera) {
      if (!actor.visible) return;
      // Constrain the projected badge on the reference 720-line view.
      const unit =
        (2 * camera.position.distanceTo(label.position)) /
        (720 * camera.projectionMatrix.elements[5]!);
      const span = THREE.MathUtils.clamp(0.72 / unit, 40, 55) * unit;
      label.scale.set(span, (span * 80) / 192, 1);
      const target = renderer.getRenderTarget();
      const shadow = renderer.shadowMap.autoUpdate;
      const { width, height } = post.sceneTarget;
      surface.setSize(width, height);
      try {
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(surface);
        renderer.clear();
        renderer.render(previous, camera);
      } finally {
        renderer.setRenderTarget(target);
        renderer.shadowMap.autoUpdate = shadow;
      }
    },
    dispose() {
      actor.removeFromParent();
      label.removeFromParent();
      label.material.map?.dispose();
      label.material.dispose();
      surface.dispose();
      depth.dispose();
    },
  };
}
