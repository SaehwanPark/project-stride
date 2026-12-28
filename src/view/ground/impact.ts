import * as THREE from 'three';
import { onDeck } from './stride-plane';
import type { DomainEvent, RunnerSnapshot } from '@shared/index';
import { DECK_LIFT } from '@sim/tread';

type Strike = Extract<DomainEvent, { tag: 'footstep' }>;

// One origin per strike, shared by all its moving parts. Positions are local
// to the banked surface. Advancing and emitting are separate operations.
export function footEffects(
  scene: THREE.Scene,
  shape: THREE.BufferGeometry,
  vert: string,
  frag: string,
) {
  const marks = Array.from({ length: 32 }, () => {
    const age = { value: 0 },
      power = { value: 1 },
      seed = { value: 0 },
      turf = { value: 0 };
    const material = new THREE.ShaderMaterial({
      uniforms: { age, power, seed, turf },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      vertexShader: vert,
      fragmentShader: frag,
    });
    const mesh = new THREE.Mesh(shape, material);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.renderOrder = 3;
    scene.add(mesh);
    return { mesh, age, power, seed, turf, strike: null as Strike | null };
  });
  const up = new THREE.Vector3(),
    across = new THREE.Vector3(),
    front = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  let cursor = 0;
  return {
    strike(ev: Strike, quiet: boolean, contact = ev.contact) {
      const mark = marks[cursor]!;
      cursor = (cursor + 1) % marks.length;
      up.copy(ev.up).normalize();
      front.copy(ev.forward);
      across.crossVectors(up, front).normalize();
      front.crossVectors(across, up);
      mark.mesh.quaternion.setFromRotationMatrix(basis.makeBasis(across, up, front));
      mark.strike = ev;
      mark.mesh.position.copy(contact);
      mark.mesh.position.y += DECK_LIFT + (ev.surface === 'shallow_water' ? 0.051 : 0);
      mark.turf.value = ev.surface === 'turf' ? 1 : 0;
      mark.power.value =
        (quiet ? 0.44 : 1) *
        (0.55 + 0.56 * ev.intensity) *
        (ev.surfaceBoost ? 1.33 : ev.pushOff ? 1.16 : 1);
      mark.age.value = 0;
      mark.seed.value =
        (ev.tick * 7.73 + ev.cycle * 1.61 + (ev.foot === 'right' ? 4.28 : 0.47)) % (Math.PI * 2);
      mark.mesh.visible = true;
    },
    advance(dt: number, player?: RunnerSnapshot) {
      for (const { mesh, age, strike } of marks) {
        if (!mesh.visible) continue;
        if (player && strike?.runnerId === player.id) {
          onDeck(mesh.position, strike.contact, player);
          mesh.position.y += DECK_LIFT + (strike.surface === 'shallow_water' ? 0.051 : 0);
        }
        age.value += dt;
        if (age.value >= 0.53) mesh.visible = false;
      }
    },
    reset() {
      cursor = 0;
      for (const { mesh } of marks) mesh.visible = false;
    },
    dispose() {
      for (const { mesh } of marks) {
        mesh.removeFromParent();
        mesh.material.dispose();
      }
      shape.dispose();
    },
  };
}
