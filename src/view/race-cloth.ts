import * as THREE from 'three';
import { print, type Side } from './rim-fixture';

export function insignia(dusk: boolean, alternate: boolean) {
  const base = dusk ? (alternate ? '#682554' : '#b42339') : alternate ? '#008688' : '#0758ac';
  const dark = dusk ? '#47142f' : '#10376e';
  const trim = dusk ? '#ffaf3e' : '#ffd251';
  const ivory = '#fffce0';
  const map = print(1024, 512, (p) => {
    p.fillStyle = base;
    p.fillRect(0, 0, 1024, 512);
    const field = (ink: string, ...v: number[]) => {
      p.fillStyle = ink;
      p.beginPath();
      p.moveTo(v[0]!, v[1]!);
      for (let j = 2; j < v.length; j += 2) p.lineTo(v[j]!, v[j + 1]!);
      p.closePath();
      p.fill();
    };
    field(dark, 0, 0, 1024, 0, 1024, 16, 528, 112, 316, 303, 150, 469, 0, 490);
    field(dark, 1024, 431, 1024, 512, 0, 512, 0, 473, 413, 398, 735, 385);
    field(trim, 40, 322, 168, 360, 406, 166, 1002, 71, 511, 210, 191, 408, 40, 366);
    field(ivory, 59, 199, 222, 180, 351, 64, 693, 49, 365, 117, 214, 262);
    field(ivory, 266, 387, 524, 260, 769, 221, 565, 299);
    field(trim, 357, 494, 545, 419, 1024, 392, 1024, 408);
    p.fillStyle = ivory;
    p.beginPath();
    p.arc(125, 109, 45, 0, Math.PI * 2);
    p.fill();
    for (const y of [0, 492]) {
      p.fillStyle = ivory;
      p.fillRect(0, y, 1024, 20);
      p.fillStyle = trim;
      p.fillRect(0, y ? y - 14 : y + 27, 1024, 6);
    }
    p.fillStyle = ivory;
    p.fillRect(0, 0, 25, 512);
    p.fillStyle = dark;
    p.fillRect(25, 0, 6, 512);
    p.fillStyle = '#ffd58080';
    for (let y = 2; y < 512; y += 8) p.fillRect(11, y, 5, 3);
  });
  return new THREE.MeshLambertMaterial({
    map,
    emissiveMap: map,
    emissive: 0x797979,
    side: THREE.DoubleSide,
  });
}

// Integrate tangent direction along the yarn instead of displacing the end
// points. Each row keeps its length while the free tips lag the wind.
export function pennant(
  group: THREE.Group,
  material: THREE.Material,
  side: Side,
  phase: number,
  azimuth: number,
) {
  const n = 22,
    rows = 8;
  const shape = new THREE.PlaneGeometry(1, 1, n, rows);
  const pos = shape.getAttribute('position');
  (pos as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
  const flag = new THREE.Mesh(shape, material);
  flag.name = 'Cloth';
  // Wind heading is fixed in the world. Put the eyelets on the leeward
  // side rather than mirroring the wind on the opposite shoulder.
  flag.rotation.y = azimuth;
  flag.position.set(0.061 * Math.cos(azimuth) * side, 4.145, -0.061 * Math.sin(azimuth) * side);
  shape.boundingSphere = new THREE.Sphere(new THREE.Vector3(side * 1.16, 0, 0), 1.94);
  group.add(flag);
  const animate = (t: number) => {
    const gust = Math.sin(t * 1.51 + phase);
    const breeze = t * 6.452 + phase + gust * 0.48;
    const intensity = 0.39 + gust * 0.13;
    for (let row = 0; row <= rows; row++) {
      const across = row / rows - 0.5;
      const pitch = (2.036 + 1.155 * Math.abs(across)) / n;
      let x = 0,
        y = -across * 1.096,
        z = 0;
      for (let i = 0; i <= n; i++) {
        pos.setXYZ(row * (n + 1) + i, side * x, y, side * z);
        const s = (i + 0.5) * pitch;
        const crest = breeze - 3.867 * s + across * 1.755;
        const kink = 0.131 * Math.sin(1.951 * breeze - 7.196 * s - across * 1.771);
        const turn = 0.116 * gust + intensity * Math.sin(crest) + kink;
        const tilt = -0.143 + 0.088 * gust + 0.134 * Math.sin(crest + 0.815);
        x += pitch * Math.sqrt(1 - tilt * tilt - turn * turn);
        y += pitch * tilt;
        z += pitch * turn;
      }
    }
    pos.needsUpdate = true;
    shape.computeVertexNormals();
  };
  animate(0);
  return animate;
}
