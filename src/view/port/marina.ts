import * as THREE from 'three';
import { createViewRng } from '../toon-utils';
import { paintedFaces } from '../coast/painted-faces';
import type { Point } from '../coast/coast-models';

const tau = Math.PI * 2;
const evening = () => {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 768;
  const pen = c.getContext('2d')!;
  const roll = createViewRng(19595);
  const gradient = pen.createLinearGradient(0, 0, 768, 0);
  gradient.addColorStop(0, '#99aec0');
  gradient.addColorStop(0.37, '#f6e5dd');
  gradient.addColorStop(0.455, '#c3acd1');
  gradient.addColorStop(0.68, '#e8f8ff');
  gradient.addColorStop(1, '#99aec0');
  pen.fillStyle = gradient;
  pen.fillRect(0, 0, 768, 768);
  for (let k = 0; k < 32; k++) {
    const y = k * 24;
    pen.fillStyle = '#1c2e634b';
    pen.fillRect(0, y + 18, 768, 5);
    pen.fillStyle = '#ffffff6e';
    pen.fillRect(0, y, 768, 2);
    const lit = roll();
    for (let j = 0; j < 48; j++) {
      pen.fillStyle = roll() < lit * 0.61 ? '#ffda8cd6' : '#142c6a42';
      pen.fillRect(j * 16, y + 3, 14, 13);
      if (roll() > 0.82) {
        pen.fillStyle = '#ffeed3';
        pen.fillRect(j * 16, y + 10, 14, 5);
      }
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
};

export const shipyard = () => {
  const hull = paintedFaces(),
    glazing = paintedFaces();
  const uv: number[] = [];
  type Section = { r: number; y: number; cut?: number; slide?: number };
  type Profile = {
    n: number;
    w: number;
    b: number;
    t: number;
    point: (x: number, y: number, z: number) => Point;
  };
  const lathe = ({ n, w, b, t, point }: Profile) => {
    const at = (q: Section, j: number): Point => {
      const a = (tau * j) / n + t;
      return point(
        Math.cos(a) * q.r * w + (q.slide ?? 0),
        q.y + (q.cut ?? 0) * Math.cos(a),
        Math.sin(a) * q.r * b,
      );
    };
    const span = (lower: Section, upper: Section, tint: number, polished = false) => {
      const mat = polished ? glazing : hull;
      const base = new THREE.Color(tint);
      const top = new THREE.Color(tint).lerp(new THREE.Color(0xffad81), polished ? 0.21 : 0);
      const cols = Math.max(n, Math.round((Math.PI * (w + b) * lower.r) / 1.97));
      const low = lower.y / 100;
      const high = low + Math.max(1, Math.round((upper.y - lower.y) / 3.23)) / 32;
      for (let i = 0; i < n; i++) {
        const a = at(lower, i),
          c = at(upper, i),
          d = at(lower, i + 1),
          e = at(upper, i + 1);
        const length = Math.hypot(d[0] - a[0], d[2] - a[2]);
        const reflection = length < 0.0001 ? 0 : (a[2] - d[2] + 0.1 * (d[0] - a[0])) / length;
        const key = 0.693 + 0.394 * reflection + 0.664 * Math.max(0, reflection) ** 14;
        const edge = polished ? 0.755 : 1;
        const p = mat.v(a, base, key * edge),
          r = mat.v(d, base, key * edge);
        const s = mat.v(c, top, key * 1.142),
          u = mat.v(e, top, key * 1.142);
        mat.quad(p, r, s, u);
        if (polished) {
          const left = (i * cols) / (n * 48),
            right = ((i + 1) * cols) / (n * 48);
          uv.push(left, low, right, low, left, high, right, high);
        }
      }
    };
    const lid = (plane: Section, tint: number) => {
      const middle = hull.v(point(plane.slide ?? 0, plane.y, 0), tint, 1.132);
      const rim = Array.from({ length: n }, (_, i) => hull.v(at(plane, i), tint, 0.921));
      for (let i = 0; i < n; i++) hull.tri(middle, rim[i]!, rim[(i + 1) % n]!);
    };
    return { span, lid, at };
  };
  const install = (town: THREE.Group) => {
    hull.install(town);
    const material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      map: evening(),
      side: THREE.DoubleSide,
    });
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec3 pane=texture2D(map,vMapUv).rgb;
      float eveningLight=smoothstep(.14,.35,pane.r-pane.b);
      diffuseColor.rgb+=vec3(1.379,.678,.296)*eveningLight;
    `,
      );
    };
    const m = glazing.install(town, material);
    m.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  };
  return { lathe, install };
};
