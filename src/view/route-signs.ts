import * as THREE from 'three';
import { MAIN_BRANCH_ID } from '@shared/branded';
import { sampleTrackAt, type CompiledTrack } from '@sim/track-math';
import { FURNITURE_LAYER } from './static-shade';

type Side = -1 | 1;
const paint = (width: number, height: number, draw: (p: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map });
};
const word = (p: CanvasRenderingContext2D, size: number, x: number, y: number) => {
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  p.font = '950 ' + size + 'px "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  p.fillText('지름길', x, y);
};
const arrow = (p: CanvasRenderingContext2D, x: number, y: number, side: Side, dim: number) => {
  p.save();
  p.translate(x, y);
  p.scale(side * dim, dim);
  p.beginPath();
  p.moveTo(-0.47, 0.206);
  p.lineTo(0.031, -0.251);
  p.lineTo(-0.241, -0.251);
  p.lineTo(-0.241, -0.46);
  p.lineTo(0.452, -0.46);
  p.lineTo(0.452, 0.226);
  p.lineTo(0.232, 0.226);
  p.lineTo(0.232, -0.083);
  p.lineTo(-0.316, 0.432);
  p.closePath();
  p.fill();
  p.restore();
};
const ink = 0x193248,
  panel = 0x3c5361,
  black = 0x0a1a2c,
  white = 0xfff7de,
  gold = 0xffad21;
export function guides(track: CompiledTrack, group: THREE.Group) {
  const guide = new THREE.Group();
  guide.name = 'Route signs';
  const paints = new Map<number, THREE.Material>();
  const cube = new THREE.BoxGeometry();
  const screen = new THREE.PlaneGeometry();
  // Local +X points screen-right on approach. The brace and unlettered
  // backing stay on the outside when the broadcast looks back.
  const anchor = (s: number, side: Side) => {
    const root = new THREE.Group();
    guide.add(root);
    const sample = sampleTrackAt(track, MAIN_BRANCH_ID, s);
    const { position: p, right: r, forward: f } = sample;
    const d = side * (sample.width * 0.5 + 0.256);
    root.position.set(p.x + r.x * d, p.y + r.y * d, p.z + r.z * d);
    root.rotation.y = Math.atan2(-f.x, -f.z);
    const span = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      depth: number,
      c: number,
      angle = 0,
    ) => {
      let material = paints.get(c);
      if (!material) {
        material = new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 });
        paints.set(c, material);
      }
      const part = new THREE.Mesh(cube, material);
      part.position.set(x, y, z);
      part.scale.set(w, h, depth);
      part.rotation.z = angle;
      root.add(part);
      return part;
    };
    const face = (x: number, y: number, z: number, w: number, h: number, mat: THREE.Material) => {
      const mesh = new THREE.Mesh(screen, mat);
      mesh.name = 'Junction symbol';
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, 1);
      root.add(mesh);
    };
    const foot = (h: number) => {
      span(0, 0.565, 0, 0.248, 0.908, 0.25, ink);
      span(0, 0.224, 0, 0.326, 0.286, 0.365, panel);
      span(0, 0.981, 0, 0.282, 0.133, 0.274, panel);
      span(0, h / 2 + 0.112, 0, 0.167, h - 0.164, 0.192, white);
      span(0, 1.161, 0, 0.194, 0.316, 0.217, gold);
      span(0, 1.08, 0.119, 0.194, 0.086, 0.041, black);
    };
    return { span, face, foot };
  };

  for (const b of track.branchList) {
    const side = b.side;
    const { span, foot, face } = anchor(Math.max(0, b.forkS - 19.43), side);
    foot(4.432);
    const mat = paint(1280, 512, (p) => {
      p.fillStyle = '#122944';
      p.fillRect(0, 0, 1280, 512);
      p.fillStyle = '#ffbc26';
      p.fillRect(side === 1 ? 819 : 0, 0, 461, 512);
      p.fillStyle = '#112743';
      arrow(p, 640 + side * 407, 250, side, 362);
      p.fillStyle = '#fff5df';
      word(p, 224, 640 - side * 220, 268);
      p.fillStyle = '#ffbc26';
      p.fillRect(420 - side * 220, 426, 444, 17);
    });
    const x = side * 2.174,
      y = 3.466;
    span(x, y, -0.039, 4.45, 1.842, 0.348, ink);
    span(x, y, 0.141, 4.387, 1.811, 0.07, gold);
    face(x, y, 0.18, 4.285, 1.712, mat);
    span(x, y + 0.93, 0.025, 4.59, 0.114, 0.575, panel);
    span(x, y + 0.878, 0.302, 4.51, 0.048, 0.042, black);
    for (const dy of [-0.431, 0.431]) span(x, y + dy, -0.239, 4.21, 0.095, 0.111, panel);
    span(side * 0.934, 2.291, -0.096, 0.16, 2.618, 0.181, panel, -side * 0.849);
    for (const off of [-1.82, 1.82]) span(x + off, y, -0.267, 0.193, 1.43, 0.19, panel);
  }

  guide.traverse((o) => {
    if (o instanceof THREE.Mesh) o.layers.enable(FURNITURE_LAYER);
  });
  group.add(guide);
}
