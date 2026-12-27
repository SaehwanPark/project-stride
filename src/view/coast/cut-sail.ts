import * as THREE from 'three';
// The mainsail and jib share an atlas so the curved bands stay smooth from water level.
export const silkTexture = (tint: number) => {
  const fabric = document.createElement('canvas');
  fabric.width = 768;
  fabric.height = 768;
  const c = fabric.getContext('2d');
  if (!c) return null;
  c.fillStyle = '#fffdf4';
  c.fillRect(0, 0, 768, 768);
  c.fillStyle = '#' + tint.toString(16).padStart(6, '0');
  for (const [y, d] of [
    [-140, 288],
    [342, 25],
    [400, 64],
    [486, 12],
  ] as const) {
    c.beginPath();
    c.moveTo(0, y - 80);
    c.quadraticCurveTo(226, y + 62, 384, y + 58);
    c.lineTo(384, y + 59 + d);
    c.quadraticCurveTo(209, y + 76 + d, 0, y - 80 + d);
    c.fill();
  }
  c.beginPath();
  c.moveTo(384, 479);
  c.lineTo(768, 304);
  c.lineTo(768, 768);
  c.lineTo(384, 768);
  c.fill();
  c.beginPath();
  c.moveTo(384, 430);
  c.lineTo(768, 255);
  c.lineTo(768, 283);
  c.lineTo(384, 460);
  c.fill();
  c.fillStyle = '#fff1a7';
  c.beginPath();
  c.arc(571, 539, 71, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#133661';
  c.beginPath();
  c.moveTo(427, 599);
  c.bezierCurveTo(523, 610, 554, 546, 719, 538);
  c.bezierCurveTo(612, 552, 509, 666, 427, 599);
  c.fill();
  c.fillStyle = '#fff5dc';
  c.beginPath();
  c.moveTo(442, 621);
  c.bezierCurveTo(524, 641, 608, 556, 687, 568);
  c.bezierCurveTo(583, 578, 553, 688, 442, 621);
  c.fill();
  c.fillRect(0, 57, 291, 18);
  c.fillRect(0, 91, 223, 12);
  c.fillStyle = '#10263e40';
  for (let i = 0; i < 768; i += 77) c.fillRect(0, i, 768, 2);
  c.fillStyle = '#173457';
  for (const j of [0, 379, 762]) c.fillRect(j, 0, 6, 768);
  c.fillStyle = '#10263e67';
  c.fillRect(0, 753, 768, 13);
  const tex = new THREE.CanvasTexture(fabric);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
};

export const cutSail = (fabric: THREE.Texture | null) => {
  const g = new THREE.BufferGeometry(),
    pos: number[] = [],
    gust: number[] = [],
    color: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  const columns = 14,
    rows = 21;
  for (const front of [false, true])
    for (let y = 0; y <= rows; y++)
      for (let x = 0; x <= columns; x++) {
        const u = x / columns,
          v = y / rows;
        const foot = front ? 4.11 : 4.49;
        const chord = front ? foot * (1 - v) : 0.54 + (foot - 0.54) * Math.pow(1 - v, 0.7);
        const sag = Math.sin(Math.PI * u) * 0.174 * (1 - 0.46 * v);
        const X = (sag + u * (front ? -0.05 : 0.219)) * chord;
        const Y = front ? 1.78 + 9.34 * v - 0.721 * u * (1 - v) : 1.668 + 10.418 * v + 0.105 * u;
        const Z = front ? 0.512 + u * chord : 0.262 - u * chord;
        pos.push(X, Y, Z);
        // Hem and seams stay on the spars. Only deflect the interior.
        gust.push(Math.sin(Math.PI * u) * Math.sin(v * Math.PI) * 0.329, 0, 0);
        const light =
          (front ? 0.75 : 0.86) +
          0.189 * Math.sin(4.11 * u - 0.566) +
          0.081 * v +
          0.012 * Math.sin(v * 41);
        color.push(light * 1.036, light, light * 0.915 + 0.13);
        uv.push(((front ? 1 : 0) + 0.005 + u * 0.99) * 0.5, 0.009 + v * 0.98);
        if (x && y) {
          const n = pos.length / 3 - 1;
          const above = n - columns - 1;
          ix.push(above - 1, n - 1, above, above, n - 1, n);
        }
      }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.morphAttributes.position = [new THREE.Float32BufferAttribute(gust, 3)];
  g.morphTargetsRelative = true;
  g.setIndex(ix);
  const mat = new THREE.MeshBasicMaterial({
    map: fabric,
    side: THREE.DoubleSide,
    vertexColors: true,
  });
  return new THREE.Mesh(g, mat);
};
