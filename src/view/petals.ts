import * as THREE from 'three';
import { createViewRng } from './toon-utils';

/** Gentle ambient drifting cherry-blossom petals around the coastal shrine race. */
export const buildDriftingPetals = (): {
  mesh: THREE.InstancedMesh;
  update: (elapsedSec: number, focus: THREE.Vector3) => void;
} => {
  const count = 160;
  const rng = createViewRng(9091);
  const geo = new THREE.BufferGeometry();
  const points: number[] = [],
    tones: number[] = [],
    tri: number[] = [];
  // A scalloped edge and an upturned crease catch the light on opposite faces.
  const rim: ReadonlyArray<readonly [number, number]> = [
    [-0.064, 0],
    [-0.042, -0.019],
    [-0.006, -0.038],
    [0.037, -0.032],
    [0.057, -0.013],
    [0.044, 0.002],
    [0.061, 0.009],
    [0.042, 0.028],
    [0.009, 0.035],
    [-0.037, 0.022],
  ];
  for (let j = 0; j < 3; j++) {
    const a = j * 2.191;
    const dx = j * 0.142,
      dy = j === 1 ? 0.079 : -0.042 * j;
    const s = 1 - j * 0.224;
    const base = points.length / 3;
    points.push(dx, dy, 0);
    tones.push(1, 0.614, 0.764);
    for (let i = 0; i < rim.length; i++) {
      const [x, y] = rim[i]!;
      points.push(
        dx + s * (x * Math.cos(a) - y * Math.sin(a)),
        dy + s * (y * Math.cos(a) + x * Math.sin(a)),
        s * (0.47 * Math.abs(y) + 0.13 * x),
      );
      tones.push(1, 0.79 + x * 2.6, 0.921 + y);
      tri.push(base, base + 1 + i, base + 1 + ((i + 1) % rim.length));
    }
  }
  geo.setIndex(tri);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffcce4,
    vertexColors: true,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    opacity: 0.92,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const offsets = new Float32Array(count * 3);
  const phases = new Float32Array(count * 3);
  const tmpColor = new THREE.Color();
  const palette = [0xffb7d5, 0xffe0ee, 0xfff0f6, 0xfb8fbe];

  for (let i = 0; i < count; i++) {
    offsets[i * 3] = (rng() - 0.5) * 60;
    offsets[i * 3 + 1] = rng() * 18;
    offsets[i * 3 + 2] = (rng() - 0.5) * 60;
    phases[i * 3] = rng() * Math.PI * 2;
    phases[i * 3 + 1] = 0.6 + rng() * 1.4;
    phases[i * 3 + 2] = 0.6 + rng() * 0.7;
    tmpColor.setHex(palette[i % palette.length]!);
    mesh.setColorAt(i, tmpColor);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const scratchPos = new THREE.Vector3();
  const scratchQuat = new THREE.Quaternion();
  const scratchEuler = new THREE.Euler();
  const scratchScale = new THREE.Vector3();
  const scratchMat = new THREE.Matrix4();

  return {
    mesh,
    update(elapsedSec, focus) {
      for (let i = 0; i < count; i++) {
        const ph = phases[i * 3]!;
        const spd = phases[i * 3 + 1]!;
        const scl = phases[i * 3 + 2]!;
        const ox = offsets[i * 3]! + Math.sin(elapsedSec * 0.9 + ph) * 3.2;
        const oz = offsets[i * 3 + 2]! + Math.cos(elapsedSec * 0.7 + ph) * 3.2;
        const yWrap = (((offsets[i * 3 + 1]! - elapsedSec * spd * 1.6) % 18) + 18) % 18;

        scratchPos.y = Math.max(0.4, focus.y - 3 + yWrap);
        scratchEuler.set(elapsedSec * 2.1 + ph, elapsedSec * 1.7 + ph, elapsedSec * 1.3);
        scratchQuat.setFromEuler(scratchEuler);
        // Wrap only outside the camera radius. Each gust has a fixed world anchor.
        const x = THREE.MathUtils.euclideanModulo(ox - focus.x + 30, 60) - 30;
        const z = THREE.MathUtils.euclideanModulo(oz - focus.z + 30, 60) - 30;
        const radius = x * x + z * z;
        const clear =
          THREE.MathUtils.smoothstep(radius, 25, 74) *
          (1 - THREE.MathUtils.smoothstep(radius, 411, 841));
        scratchPos.x = focus.x + x;
        scratchPos.z = focus.z + z;
        scratchScale.setScalar(scl * clear);
        scratchMat.compose(scratchPos, scratchQuat, scratchScale);
        mesh.setMatrixAt(i, scratchMat);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
};
