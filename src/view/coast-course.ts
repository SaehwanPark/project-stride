import * as THREE from 'three';
import type { CompiledTrack, SplineSample } from '@sim/track-math';

export const coastalMarkers = (group: THREE.Group, track: CompiledTrack) => {
  const parts: { matrix: THREE.Matrix4; color: number }[] = [];
  const dummy = new THREE.Object3D();
  const place = (
    s: SplineSample,
    side: number,
    h: number,
    height: number,
    color: number,
    width: number,
  ) => {
    dummy.position
      .copy(s.position)
      .addScaledVector(new THREE.Vector3().copy(s.right), side * (s.width * 0.5 + 0.12));
    dummy.position.y += h;
    dummy.rotation.y = Math.atan2(s.forward.x, s.forward.z);
    dummy.scale.set(width, height, 0.21);
    dummy.updateMatrix();
    parts.push({ matrix: dummy.matrix.clone(), color });
  };
  const paint = (samples: readonly SplineSample[], branch: boolean) => {
    let cursor = 0;
    for (const s of samples) {
      if (s.s < cursor) continue;
      if (branch ? s.s < 32 || s.s > samples.at(-1)!.s - 32 : s.t < 0.15 || s.t > 0.55) continue;
      cursor = s.s + (s.t < 0.31 && !branch ? 9 : 13);
      for (const side of [-1, 1]) {
        if (
          !branch &&
          track.branchList.some(
            (b) =>
              side === b.side && (Math.abs(s.s - b.forkS) < 36 || Math.abs(s.s - b.mergeS) < 36),
          )
        )
          continue;
        place(s, side, 0.71, 1.54, 0x163a59, 0.18);
        place(s, side, 1.54, 0.34, branch ? 0xf19539 : 0x17c4df, 0.23);
        place(s, side, 1.78, 0.14, 0xfff5ab, 0.24);
      }
    }
  };
  paint(track.samples, false);
  for (const b of track.branchList) if (b.forkT < 0.55) paint(b.samples, true);
  const poles = new THREE.InstancedMesh(
    new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial(),
    parts.length,
  );
  parts.forEach(({ matrix, color }, i) => {
    poles.setMatrixAt(i, matrix);
    poles.setColorAt(i, new THREE.Color(color));
  });
  group.add(poles);
  return poles;
};
