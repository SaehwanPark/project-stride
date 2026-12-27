import * as THREE from 'three';
import { MAIN_BRANCH_ID } from '@shared/branded';
import { sampleTrackAtNormalizedT, type CompiledTrack } from '@sim/track-math';
import { fittings } from '../rim-fixture';

export function arenaLights(
  track: CompiledTrack,
  root: THREE.Group,
  image: THREE.Texture,
  display?: THREE.Group,
  tower?: THREE.Group,
) {
  const fit = fittings();
  function footing(mount: THREE.Group, x: number, w: number) {
    fit(mount, x, -11.083, 0, w, 22.34, w, 0x384862, true);
    fit(mount, x, -0.194, 0, 1.063 * w, 0.435, 1.063 * w, 0x788596, true);
    for (let i = 1; i <= 4; i++) {
      fit(mount, x, -1.804 * i, 0, 1.058 * w, 0.346, 1.058 * w, 0x253551, true);
      fit(mount, x, -1.804 * i + 0.09, 0, 1.063 * w, 0.094, 1.063 * w, 0xfab054, true);
    }
  }
  function place(at: number, lateral: number) {
    const {
      position: p,
      right: r,
      forward: f,
    } = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, at);
    const mount = new THREE.Group();
    mount.position.set(p.x + lateral * r.x, p.y, p.z + lateral * r.z);
    root.add(mount);
    return { mount, f, r };
  }
  if (display) {
    const led = new THREE.MeshBasicMaterial({ map: image }),
      face = new THREE.PlaneGeometry(13.878, 5.984);
    for (const [at, lateral, lift] of [
      [0.088, -21.5, 1.26],
      [0.935, -21.5, 3.47],
      [0.995, 14.72, 6.72],
    ] as const) {
      const { mount, f } = place(at, lateral);
      mount.rotation.y = Math.atan2(-f.x, -f.z) - Math.sign(lateral) * 0.34;
      mount.position.y += lift;
      mount.scale.setScalar(0.92);
      mount.add(display.clone(true));
      footing(mount, 0, 2.734);
      for (const direction of [-1, 1]) {
        const side = new THREE.Mesh(face, led);
        side.position.set(0, 12.65, direction * 0.571);
        side.rotation.y = direction === 1 ? 0 : Math.PI;
        mount.add(side);
      }
    }
  }
  if (tower)
    for (const [at, lateral] of [
      [0.04, -22],
      [0.06, 22],
      [0.95, -22],
      [0.95, 22],
    ] as const) {
      const { mount, r } = place(at, lateral);
      // The lens faces -Z in the Y-up export.
      mount.rotation.y = Math.atan2(r.x * Math.sign(lateral), r.z * Math.sign(lateral));
      mount.add(tower.clone(true));
      footing(mount, 0, 2.186);
    }
}
