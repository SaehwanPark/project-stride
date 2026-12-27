import type { Paint } from './painted-faces';
import * as THREE from 'three';
export const haze = (sheet: Paint) => {
  const color = new THREE.Color();
  const air = new THREE.Color(0xc6edfe);
  const samples = 2481;
  for (const [layer, tint] of [0x9db6d5, 0x759ec2, 0x478a9b].entries()) {
    for (let i = 0; i <= samples; i++) {
      const a = (i * 2 * Math.PI) / samples;
      const f = layer * 41.13;
      const arc = (s: number, k = 0) => Math.cos(a * s + f + k);
      const height =
        (0.364 +
          0.17 * arc(5, 1) +
          0.129 * arc(8) +
          0.04 * arc(13, 1) +
          0.023 * arc(22) +
          0.016 * arc(42, 2.1) +
          0.0063 * arc(175) +
          0.0046 * arc(534, 1) +
          0.0053 * arc(991, 0.8)) *
        (194 - layer * 53);
      const radius =
        (1150 - layer * 166) * (1 + 0.021 * arc(3, 1) + 0.034 * arc(13) + 0.02 * arc(29));
      for (let j = 0; j < 7; j++) {
        const t = j / 6;
        const depth = radius - 189 * (1 - t) * (1 + 0.1 * arc(28) + 0.08 * arc(9));
        const p: [number, number, number] = [
          79 + Math.cos(a) * depth,
          -10 + t * height,
          -171 + Math.sin(a) * depth,
        ];
        const light =
          0.41 + 0.23 * arc(11, 0.8) + 0.11 * arc(24) + 0.082 * arc(67) - 0.021 * arc(130);
        color.setHex(tint).lerp(air, Math.max(0, (1 - t) * 0.572 + light * 0.163));
        const at = sheet.v(p, color);
        if (i && j) sheet.quad(at - 8, at - 1, at - 7, at);
      }
    }
  }
};
