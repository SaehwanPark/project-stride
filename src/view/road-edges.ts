import * as THREE from 'three';
import { sampleTrackAt, type CompiledTrack } from '@sim/track-math';
import { MAIN_BRANCH_ID } from '@shared/branded';

export const buildRoadEdges = (track: CompiledTrack, group: THREE.Group) => {
  const geometry = new THREE.BoxGeometry();
  const rock = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const blocks: THREE.Matrix4[] = [],
    colors: number[] = [];
  const x = new THREE.Vector3(),
    y = new THREE.Vector3(),
    z = new THREE.Vector3();
  const anchor = new THREE.Vector3();
  const put = (
    offset: number,
    lift: number,
    width: number,
    height: number,
    depth: number,
    color: number,
  ) => {
    const p = anchor.clone().addScaledVector(x, offset).addScaledVector(y, lift);
    blocks.push(
      new THREE.Matrix4()
        .makeBasis(x, y, z)
        .scale(new THREE.Vector3(width, height, depth))
        .setPosition(p),
    );
    colors.push(color);
  };
  for (const id of [MAIN_BRANCH_ID, ...track.branchList.map((b) => b.id)]) {
    const length = track.branches.get(id)?.length ?? track.totalLength;
    const spacing = 1.38;
    for (let i = 0; i < length / spacing; i++) {
      const s = (i + 0.5) * spacing;
      const lane = sampleTrackAt(track, id, s);
      if (lane.surface === 'asphalt' || lane.surface === 'turf') continue;
      if (id !== MAIN_BRANCH_ID && Math.min(s, length - s) < 30) continue;
      anchor.copy(lane.position);
      x.copy(lane.right);
      y.copy(lane.up);
      z.crossVectors(x, y).normalize();
      for (const side of [-1, 1]) {
        // Keep both approaches to a branch clear, even on a bank.
        if (
          id === MAIN_BRANCH_ID &&
          track.branchList.some(
            (b) => b.side === side && (Math.abs(s - b.forkS) < 34 || Math.abs(s - b.mergeS) < 34),
          )
        )
          continue;
        const edge = lane.width * 0.5 * side;
        const wet = lane.surface === 'shallow_water';
        const stone = lane.surface === 'stairs';
        const color = [0x928a80, 0x837e79, 0x787370, 0x948979][(i * 7 + side + 4) % 4]!;
        put(edge + side * 0.062, -0.16, 0.38, 0.54, spacing - 0.014, color);
        put(edge + side * 0.062, 0.122, 0.415, 0.078, spacing - 0.018, wet ? 0x76949a : 0xc2b7a0);
        if (!stone) {
          const trough = edge - side * 0.26;
          put(trough, 0.027, 0.255, 0.023, spacing + 0.015, wet ? 0x2d5156 : 0x543f35);
          if (i % 3 === 0) {
            for (let k = 0; k < 7; k++) {
              const shift = (k - 3) * 0.077;
              anchor.addScaledVector(z, shift);
              put(trough, 0.044, 0.26, 0.022, 0.042, 0x989b94);
              anchor.addScaledVector(z, -shift);
            }
          }
        }
      }
    }
  }
  const wall = new THREE.InstancedMesh(geometry, rock, blocks.length);
  const tint = new THREE.Color();
  blocks.forEach((matrix, i) => {
    wall.setMatrixAt(i, matrix);
    wall.setColorAt(i, tint.setHex(colors[i]!));
  });
  if (blocks.length) group.add(wall);
  return () => {
    wall.dispose();
    geometry.dispose();
    rock.dispose();
  };
};
