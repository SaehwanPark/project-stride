import * as THREE from 'three';
import { paintedFaces } from '../coast/painted-faces';
import { createViewRng } from '../toon-utils';
export function beyondHarbor(town: THREE.Group) {
  const bands = paintedFaces();
  const roll = createViewRng(8155);
  const sunset = new THREE.Color(0xffac71);
  const dusk = new THREE.Color(),
    evening = new THREE.Color(0xd07980);
  const sides = 596;
  for (const [layer, r] of [1087, 946, 793].entries()) {
    const tint = [0xde8393, 0xb46885, 0x90507d][layer]!;
    const height = [174, 113, 61][layer]!;
    const phase = layer * 2.43;
    const lines: number[][] = [];
    for (let i = 0; i < sides; i++) {
      const a = (Math.PI * 2 * i) / sides;
      const wave = (n: number) => Math.cos(a * n + phase);
      const x = Math.cos(a),
        z = Math.sin(a);
      const facing = Math.max(0, -x - 0.099 * z);
      const glaze = Math.pow(facing, 11) * 0.33;
      const west = THREE.MathUtils.smoothstep(facing, 0.818, 0.984);
      const bend =
        0.19 * wave(6) +
        0.155 * wave(11) +
        0.099 * wave(25) +
        0.049 * wave(53) +
        0.026 * wave(118) +
        0.013 * wave(212);
      const high = (0.563 + bend) * height * (1 - 0.83 * west);
      const ring = r + 25 * wave(5) + 17 * wave(13) + 9 * wave(37);
      const strip: number[] = [];
      for (let j = 0; j < 7; j++) {
        const d = j / 6;
        const radius = ring - 79 * (1 - d) + roll() * 4.73;
        const y = -7.52 + high * d;
        const gleam = 0.48 + 0.157 * wave(17) + 0.084 * wave(48);
        dusk.setHex(tint).lerp(evening, (1 - d) * 0.558);
        dusk.lerp(sunset, glaze * (0.618 + 0.605 * gleam) + 0.087 * (1 - d));
        const value = 0.877 + 0.031 * roll() + 0.143 * gleam + 0.087 * d;
        strip.push(bands.v([-174 + x * radius, y, -132 + z * radius], dusk, value));
      }
      lines.push(strip);
    }
    for (let i = 0; i < sides; i++) {
      const a = lines[i]!,
        b = lines[(i + 1) % sides]!;
      for (let j = 0; j < 6; j++) bands.quad(a[j]!, b[j]!, a[j + 1]!, b[j + 1]!);
    }
  }
  const mesh = bands.install(
    town,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }),
  );
  mesh.name = 'Outer ridges';
}
