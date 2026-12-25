import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MAIN_BRANCH_ID } from '@shared/branded';
import type { PropKind, SurfaceType } from '@shared/index';
import {
  sampleTrackAtNormalizedT,
  type CompiledTrack,
  type SplineSample,
} from '@sim/track-math';
import { createAnimeToonMaterial, createViewRng } from './toon-utils';

const configureCanvasTex = (canvas: HTMLCanvasElement, repeatY = true): THREE.CanvasTexture => {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/** Draws shared crisp beveled racing curbs and edge lines on surface textures. */
const drawCurbsAndLines = (
  ctx: CanvasRenderingContext2D,
  size: number,
  curbA: string,
  curbB: string,
  centerLine = true,
): void => {
  const curbW = 28;
  const segH = 64;
  for (let y = 0; y < size; y += segH) {
    ctx.fillStyle = (y / segH) % 2 === 0 ? curbA : curbB;
    ctx.fillRect(0, y, curbW, segH);
    ctx.fillRect(size - curbW, y, curbW, segH);
  }
  // Crisp inner white border line separating curb from running lane
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillRect(curbW, 0, 8, size);
  ctx.fillRect(size - curbW - 8, 0, 8, size);

  if (centerLine) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let y = 16; y < size; y += 128) {
      ctx.fillRect(size * 0.5 - 4, y, 8, 56);
    }
  }
};

const createSurfaceTextures = (): Record<SurfaceType, THREE.CanvasTexture> => {
  const size = 512;
  const rng = createViewRng(1337);

  // 1. Asphalt (smooth sunlit coastal Grand Prix tarmac with fine aggregate)
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = size;
  asphaltCanvas.height = size;
  const aCtx = asphaltCanvas.getContext('2d')!;
  aCtx.fillStyle = '#475569';
  aCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 14000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = 64 + Math.floor(rng() * 24);
    aCtx.fillStyle = `rgb(${v},${v + 8},${v + 18})`;
    aCtx.fillRect(x, y, 1.25, 1.25);
  }
  // Subtle racing lane worn strips for speed optical flow
  aCtx.fillStyle = 'rgba(255,255,255,0.038)';
  aCtx.fillRect(size * 0.2, 0, 56, size);
  aCtx.fillRect(size * 0.68, 0, 56, size);
  drawCurbsAndLines(aCtx, size, '#ef4444', '#fffdf8', true);

  // 2. Turf (Uma Musume iconic manicured emerald mowed stripes!)
  const turfCanvas = document.createElement('canvas');
  turfCanvas.width = size;
  turfCanvas.height = size;
  const tCtx = turfCanvas.getContext('2d')!;
  for (let y = 0; y < size; y += 64) {
    tCtx.fillStyle = (y / 64) % 2 === 0 ? '#2ea853' : '#3ec464';
    tCtx.fillRect(0, y, size, 64);
  }
  for (let i = 0; i < 3600; i++) {
    const x = rng() * size;
    const y = rng() * size;
    tCtx.fillStyle = rng() > 0.5 ? 'rgba(200,255,180,0.22)' : 'rgba(20,90,40,0.18)';
    tCtx.fillRect(x, y, 2, 7);
  }
  drawCurbsAndLines(tCtx, size, '#f8fafc', '#22c55e', false);

  // 3. Dirt (smooth warm packed ochre track with fine soil grain)
  const dirtCanvas = document.createElement('canvas');
  dirtCanvas.width = size;
  dirtCanvas.height = size;
  const dCtx = dirtCanvas.getContext('2d')!;
  dCtx.fillStyle = '#c48f5a';
  dCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 12000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const light = rng() > 0.45;
    dCtx.fillStyle = light ? 'rgba(244,210,164,0.2)' : 'rgba(122,76,38,0.18)';
    dCtx.fillRect(x, y, 1.5, 2);
  }
  // Subtle compacted ruts
  dCtx.fillStyle = 'rgba(105,64,32,0.12)';
  dCtx.fillRect(size * 0.25, 0, 44, size);
  dCtx.fillRect(size * 0.67, 0, 44, size);
  drawCurbsAndLines(dCtx, size, '#d97706', '#fef3c7', false);

  // 4. Shallow water (crystal turquoise riverbed + shimmering caustics!)
  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = size;
  waterCanvas.height = size;
  const wCtx = waterCanvas.getContext('2d')!;
  wCtx.fillStyle = '#0ea5c6';
  wCtx.fillRect(0, 0, size, size);
  // Subtle bright stone cobbles underneath
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 6 + rng() * 14;
    wCtx.fillStyle = rng() > 0.5 ? 'rgba(14,116,144,0.32)' : 'rgba(186,230,253,0.24)';
    wCtx.beginPath();
    wCtx.ellipse(x, y, r, r * 0.68, rng() * Math.PI, 0, Math.PI * 2);
    wCtx.fill();
  }
  // Sparkling white caustic wave arcs
  wCtx.strokeStyle = 'rgba(240,249,255,0.52)';
  wCtx.lineWidth = 3;
  for (let i = 0; i < 90; i++) {
    const x = rng() * size;
    const y = rng() * size;
    wCtx.beginPath();
    wCtx.arc(x, y, 10 + rng() * 20, 0.2, 2.3);
    wCtx.stroke();
  }
  drawCurbsAndLines(wCtx, size, '#e0f2fe', '#0284c7', false);

  // 5. Shrine stone stairs (carved warm flagstone steps + vermilion side edge)
  const stairCanvas = document.createElement('canvas');
  stairCanvas.width = size;
  stairCanvas.height = size;
  const sCtx = stairCanvas.getContext('2d')!;
  const stepH = 32;
  for (let y = 0; y < size; y += stepH) {
    sCtx.fillStyle = (y / stepH) % 2 === 0 ? '#d8ccb8' : '#cec0a8';
    sCtx.fillRect(0, y, size, stepH);
    // Step riser shadow line
    sCtx.fillStyle = 'rgba(72,58,44,0.42)';
    sCtx.fillRect(0, y, size, 5);
    // Sunlit bevel edge
    sCtx.fillStyle = 'rgba(255,250,238,0.55)';
    sCtx.fillRect(0, y + 5, size, 3);
    // Vertical stone joints
    for (let x = ((y / stepH) % 2) * 32; x < size; x += 64) {
      sCtx.fillStyle = 'rgba(85,70,54,0.28)';
      sCtx.fillRect(x, y, 2, stepH);
    }
  }
  drawCurbsAndLines(sCtx, size, '#c2410c', '#fef3c7', false);

  return {
    asphalt: configureCanvasTex(asphaltCanvas),
    turf: configureCanvasTex(turfCanvas),
    dirt: configureCanvasTex(dirtCanvas),
    shallow_water: configureCanvasTex(waterCanvas),
    stairs: configureCanvasTex(stairCanvas),
  };
};

const createCheckeredLineTexture = (): THREE.CanvasTexture => {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const cell = 32;
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      ctx.fillStyle = ((x / cell + y / cell) % 2 === 0) ? '#ffffff' : '#0f172a';
      ctx.fillRect(x, y, cell, cell);
    }
  }
  return configureCanvasTex(canvas, false);
};

const createStartBannerTexture = (): THREE.CanvasTexture => {
  const w = 1024;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#0369a1');
  grad.addColorStop(0.5, '#0284c7');
  grad.addColorStop(1, '#0369a1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Checkered end blocks
  const sq = 16;
  for (let side = 0; side < 2; side++) {
    const startX = side === 0 ? 0 : w - sq * 4;
    for (let r = 0; r < h / sq; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
        ctx.fillRect(startX + c * sq, r * sq, sq, sq);
      }
    }
  }

  // Crisp gold accent lines
  ctx.fillStyle = '#fde047';
  ctx.fillRect(64, 8, w - 128, 6);
  ctx.fillRect(64, h - 14, w - 128, 6);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 54px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PROJECT STRIDE  ·  GRAND PRIX', w * 0.5, h * 0.52);

  return configureCanvasTex(canvas, false);
};

const buildSurfaceSubRibbon = (
  samples: readonly SplineSample[],
  material: THREE.Material,
  uvRepeatPerMeter = 0.085,
  yOffset = 0.01,
): THREE.Mesh => {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i]!;
    const hw = (s.width as number) * 0.5;
    positions.push(
      s.position.x - s.right.x * hw,
      s.position.y - s.right.y * hw + yOffset,
      s.position.z - s.right.z * hw,
      s.position.x + s.right.x * hw,
      s.position.y + s.right.y * hw + yOffset,
      s.position.z + s.right.z * hw,
    );
    const v = (s.s as number) * uvRepeatPerMeter;
    uvs.push(0, v, 1, v);
    if (i < samples.length - 1) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, material);
  mesh.receiveShadow = true;
  return mesh;
};

/** Splits a spline sample list into contiguous surface runs so each surface uses its own crisp texture! */
const buildTexturedTrackRibbons = (
  samples: readonly SplineSample[],
  materials: Record<SurfaceType, THREE.Material>,
  group: THREE.Group,
): void => {
  if (samples.length < 2) return;
  let runStart = 0;
  for (let i = 1; i <= samples.length; i++) {
    const isEnd = i === samples.length;
    const changed = !isEnd && samples[i]!.surface !== samples[runStart]!.surface;
    if (isEnd || changed) {
      // Overlap by 1 sample so there are zero cracks between surface transitions
      const sliceEnd = Math.min(samples.length, i + 1);
      const slice = samples.slice(runStart, sliceEnd);
      if (slice.length >= 2) {
        const surf = samples[runStart]!.surface;
        const uvRate = surf === 'stairs' ? 0.14 : surf === 'turf' ? 0.065 : 0.085;
        group.add(buildSurfaceSubRibbon(slice, materials[surf], uvRate, 0.02));
      }
      runStart = i;
    }
  }
};

/** Clean raised concrete viaduct deck skirt sitting BELOW the surface ribbon to eliminate curb clipping. */
const buildDeckSkirt = (
  samples: readonly SplineSample[],
  material: THREE.Material,
): THREE.Mesh => {
  const positions: number[] = [];
  const indices: number[] = [];
  const depth = 1.8;

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i]!;
    const hw = (s.width as number) * 0.5 + 0.38;
    const topY = -0.02; // strictly below top road ribbon
    positions.push(
      s.position.x - s.right.x * hw,
      s.position.y - s.right.y * hw + topY,
      s.position.z - s.right.z * hw,
      s.position.x - s.right.x * hw,
      s.position.y - s.right.y * hw - depth,
      s.position.z - s.right.z * hw,
      s.position.x + s.right.x * hw,
      s.position.y + s.right.y * hw + topY,
      s.position.z + s.right.z * hw,
      s.position.x + s.right.x * hw,
      s.position.y + s.right.y * hw - depth,
      s.position.z + s.right.z * hw,
    );
    if (i < samples.length - 1) {
      const b = i * 4;
      const n = (i + 1) * 4;
      indices.push(b, b + 1, n, b + 1, n + 1, n);
      indices.push(b + 2, n + 2, b + 3, b + 3, n + 2, n + 3);
      indices.push(b + 1, b + 3, n + 1, b + 3, n + 3, n + 1);
      // Top shoulder apron
      indices.push(b, n, b + 2, b + 2, n, n + 2);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, material);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
};

/**
 * Replaces the green ribbed torus caterpillar with an organic, sunlit, multi-tone woodland
 * canopy tunnel seated firmly on earthen hillside banks on BOTH sides of the road!
 */
const buildLushForestTunnel = (track: CompiledTrack, group: THREE.Group): void => {
  const rng = createViewRng(777);
  const bankMat = createAnimeToonMaterial(0x4b7f41);
  const trunkMat = createAnimeToonMaterial(0x5c4033);
  const leafMats = [
    createAnimeToonMaterial(0x1f6e3a),
    createAnimeToonMaterial(0x2d8a4e),
    createAnimeToonMaterial(0x4ba856),
    createAnimeToonMaterial(0x74c65c),
  ];
  const sakuraMat = createAnimeToonMaterial(0xffb7d5);

  const puffGeo = new THREE.IcosahedronGeometry(1, 2);
  const trunkGeo = new THREE.CylinderGeometry(0.42, 0.72, 11.5, 8);
  const bankPositions: number[] = [];
  const bankIndices: number[] = [];

  for (const tunnel of track.tunnels) {
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const t = tunnel.startT + ((tunnel.endT - tunnel.startT) * i) / steps;
      const s = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, t);
      const hw = (s.width as number) * 0.5 + 0.35;

      // Grounded grassy hillside embankment walls running down into the ocean/earth
      for (const side of [-1, 1]) {
        const innerX = s.position.x + s.right.x * side * hw;
        const innerZ = s.position.z + s.right.z * side * hw;
        const outerX = s.position.x + s.right.x * side * (hw + 20);
        const outerZ = s.position.z + s.right.z * side * (hw + 20);
        bankPositions.push(
          innerX, s.position.y - 0.1, innerZ,
          outerX, s.position.y - 14.0, outerZ,
        );
      }

      if (i < steps) {
        const b = i * 4;
        const n = (i + 1) * 4;
        // Left bank
        bankIndices.push(b, n, b + 1, b + 1, n, n + 1);
        // Right bank
        bankIndices.push(b + 2, b + 3, n + 2, b + 3, n + 3, n + 2);
      }

      // Gnarled rooted trees along both embankments
      if (i % 2 === 0) {
        for (const side of [-1, 1]) {
          const offset = hw + 2.3 + rng() * 1.4;
          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.set(
            s.position.x + s.right.x * side * offset,
            s.position.y + 4.4,
            s.position.z + s.right.z * side * offset,
          );
          trunk.rotation.z = side * (0.14 + rng() * 0.12);
          trunk.castShadow = true;
          group.add(trunk);
        }
      }

      // Layered multi-tone leafy puffs arching organically overhead (higher airy clearance, no road intrusion)
      const archPuffs = 7;
      for (let k = 0; k < archPuffs; k++) {
        const frac = k / (archPuffs - 1);
        const ang = frac * Math.PI;
        const rX = hw + 3.4 + (rng() - 0.5) * 1.4;
        const rY = 9.8 + Math.sin(ang) * 2.6 + (rng() - 0.5) * 1.4;
        const isSakura = rng() > 0.86;
        const mat = isSakura ? sakuraMat : leafMats[Math.floor(rng() * leafMats.length)]!;
        const puff = new THREE.Mesh(puffGeo, mat);
        puff.position.set(
          s.position.x + s.right.x * Math.cos(ang) * rX,
          s.position.y + Math.sin(ang) * rY + 2.0,
          s.position.z + s.right.z * Math.cos(ang) * rX,
        );
        const sc = 3.0 + rng() * 2.1;
        puff.scale.set(sc * 1.15, sc * 0.88, sc * 1.25);
        group.add(puff);
      }

      // Extra outer flank tree crowns to blend the embankment into a full forest hillside
      if (i % 3 === 0) {
        for (const side of [-1, 1]) {
          const flank = new THREE.Mesh(
            puffGeo,
            leafMats[Math.floor(rng() * leafMats.length)]!,
          );
          const off = hw + 7.5 + rng() * 7.5;
          flank.position.set(
            s.position.x + s.right.x * side * off,
            s.position.y + 1.0 + rng() * 3.5,
            s.position.z + s.right.z * side * off,
          );
          const sc = 5.5 + rng() * 4.5;
          flank.scale.set(sc * 1.2, sc * 0.9, sc * 1.2);
          group.add(flank);
        }
      }
    }
  }

  if (bankPositions.length > 0) {
    const bankGeo = new THREE.BufferGeometry();
    bankGeo.setAttribute('position', new THREE.Float32BufferAttribute(bankPositions, 3));
    bankGeo.setIndex(bankIndices);
    bankGeo.computeVertexNormals();
    const bankMesh = new THREE.Mesh(bankGeo, bankMat);
    bankMesh.receiveShadow = true;
    bankMesh.material.side = THREE.DoubleSide;
    group.add(bankMesh);
  }
};

/** Organic sculpted coastal islands with sandy shore, foam rings, cedar & sakura groves, and lighthouse. */
const buildSculptedIslands = (group: THREE.Group): void => {
  const rng = createViewRng(5512);
  const sandMat = createAnimeToonMaterial(0xf3dfb2);
  const grassMat = createAnimeToonMaterial(0x3f9142);
  const cliffMat = createAnimeToonMaterial(0x7c8594);
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const cedarLeafMat = createAnimeToonMaterial(0x1e6b3a);
  const sakuraLeafMat = createAnimeToonMaterial(0xffb7d5);
  const trunkMat = createAnimeToonMaterial(0x5c4033);

  const buildIsland = (cx: number, cz: number, radius: number, height: number, addLighthouse = false): void => {
    const segs = 28;
    const geo = new THREE.PlaneGeometry(radius * 2, radius * 2, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const d = Math.hypot(x, z) / radius;
      const ridge =
        Math.sin(x * 0.045 + cx * 0.1) * 0.18 +
        Math.cos(z * 0.055 + cz * 0.1) * 0.16;
      const mound = Math.max(0, 1 - d * d) * (1 + ridge);
      const y = -5.5 + mound * (height + 5.5);
      pos.setY(i, y);
    }
    geo.computeVertexNormals();
    const island = new THREE.Mesh(geo, grassMat);
    island.position.set(cx, 0, cz);
    island.receiveShadow = true;
    group.add(island);

    // Subtle sandy shoreline shelf + crisp white foam ring at sea level
    const shore = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.9, radius * 1.02, 2.2, 28),
      sandMat,
    );
    shore.position.set(cx, -3.5, cz);
    group.add(shore);

    const foam = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.98, radius * 1.12, 32),
      foamMat,
    );
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(cx, -3.65, cz);
    group.add(foam);

    // Scatter lush cedar & sakura trees across the upper slopes
    const treeCount = Math.min(28, Math.floor(radius * 0.35));
    const crownGeo = new THREE.IcosahedronGeometry(1, 1);
    const trunkGeo = new THREE.CylinderGeometry(0.4, 0.65, 5, 6);
    for (let t = 0; t < treeCount; t++) {
      const ang = rng() * Math.PI * 2;
      const dist = radius * (0.12 + rng() * 0.62);
      const lx = Math.cos(ang) * dist;
      const lz = Math.sin(ang) * dist;
      const d = dist / radius;
      const ly = -3.8 + Math.max(0, 1 - d * d) * (height + 4.2);
      if (ly < 0.2) continue;

      const isSakura = rng() > 0.72;
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(cx + lx, ly + 1.5, cz + lz);
      group.add(trunk);

      const crown = new THREE.Mesh(crownGeo, isSakura ? sakuraLeafMat : cedarLeafMat);
      const sc = 3.2 + rng() * 2.8;
      crown.position.set(cx + lx, ly + 4.8 + sc * 0.35, cz + lz);
      crown.scale.set(sc * 1.1, sc * 0.92, sc * 1.1);
      group.add(crown);
    }

    // Iconic red-and-white coastal lighthouse landmark
    if (addLighthouse) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.6, 15, 14), createAnimeToonMaterial(0xffffff));
      base.position.set(cx, height + 5.0, cz);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.1, 3.8, 14), createAnimeToonMaterial(0xef4444));
      band.position.set(cx, height + 8.5, cz);
      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(1.9, 1.9, 2.2, 12),
        new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      );
      lantern.position.set(cx, height + 13.5, cz);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 2.6, 14), createAnimeToonMaterial(0xef4444));
      roof.position.set(cx, height + 15.8, cz);
      group.add(base, band, lantern, roof);
    }
  };

  buildIsland(-105, -240, 82, 34);
  buildIsland(-130, -110, 74, 24);
  buildIsland(345, -230, 86, 32, true);
  buildIsland(320, -20, 72, 22);
  buildIsland(150, 185, 92, 18);
  buildIsland(-115, 115, 72, 20);

  // Sculpted organic coastal rock stacks with white foam rings (no flat pancake cylinder caps)
  const stacks: [number, number, number, number][] = [
    [15, -425, 18, 22],
    [140, -520, 22, 26],
    [290, -470, 20, 24],
    [195, -295, 13, 15],
  ];
  for (const [x, z, r, h] of stacks) {
    const rockGeo = new THREE.IcosahedronGeometry(r, 2);
    const rp = rockGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rp.count; i++) {
      const vx = rp.getX(i);
      const vy = rp.getY(i);
      const vz = rp.getZ(i);
      const noise = 0.85 + 0.28 * Math.sin(vx * 0.25 + x) * Math.cos(vz * 0.25 + z);
      rp.setXYZ(i, vx * noise, vy * (h / r) * 0.58 * (vy > 0 ? 1.15 : 0.7), vz * noise);
    }
    rockGeo.computeVertexNormals();
    const stack = new THREE.Mesh(rockGeo, cliffMat);
    stack.position.set(x, h * 0.12 - 3.0, z);
    group.add(stack);

    const moss = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.55, 1), grassMat);
    moss.position.set(x, h * 0.45 - 2.0, z);
    moss.scale.set(1.1, 0.35, 1.0);
    group.add(moss);

    const foam = new THREE.Mesh(new THREE.RingGeometry(r * 0.9, r * 1.22, 24), foamMat);
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(x, -3.65, z);
    group.add(foam);
  }
};

/** Scatter cheering colorful spectators across grandstands + fluttering flags along the course. */
const buildFestivalDetails = (track: CompiledTrack, group: THREE.Group): {
  update: (elapsedSec: number) => void;
} => {
  const rng = createViewRng(2026);
  const poleMat = createAnimeToonMaterial(0xf8fafc);
  const flagPalette = [0x0ea5e9, 0xfacc15, 0xf43f5e, 0x22c55e, 0xa855f7];
  const flags: THREE.Mesh[] = [];

  const flagGeo = new THREE.PlaneGeometry(1.7, 0.85, 4, 1);
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.06, 4.4, 6);

  for (let i = 0; i < track.samples.length - 1; i += 10) {
    const s = track.samples[i]!;
    if (s.t > 0.14 && s.t < 0.31) continue; // skip forest tunnel
    // Place poles cleanly outside the outer deck shoulder apron so they never stand on the road
    const hw = (s.width as number) * 0.5 + 0.68;
    for (const side of [-1, 1]) {
      // Skip right side near branch forks so shortcut lane stays wide open
      const nearFork = track.branchList.some(
        (b) => b.side === side && s.t >= b.forkT - 0.025 && s.t <= b.mergeT + 0.025,
      );
      if (nearFork) continue;
      const pole = new THREE.Mesh(poleGeo, poleMat);
      const px = s.position.x + s.right.x * side * hw;
      const pz = s.position.z + s.right.z * side * hw;
      pole.position.set(px, s.position.y + 2.2, pz);
      group.add(pole);

      const flagMat = new THREE.MeshBasicMaterial({
        color: flagPalette[(i + (side > 0 ? 1 : 0)) % flagPalette.length]!,
        side: THREE.DoubleSide,
      });
      const flag = new THREE.Mesh(flagGeo, flagMat);
      flag.position.set(px + s.right.x * side * 0.85, s.position.y + 3.9, pz + s.right.z * side * 0.85);
      flag.rotation.y = Math.atan2(s.forward.x, s.forward.z) + Math.PI * 0.5;
      flag.userData.baseRotY = flag.rotation.y;
      flag.userData.phase = i * 0.7 + side;
      group.add(flag);
      flags.push(flag);
    }
  }

  // Cheering crowd silhouettes tucked inside every grandstand anchor!
  const crowdGeo = new THREE.CapsuleGeometry(0.22, 0.42, 4, 6);
  const crowdMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const standAnchors = track.props.filter((p) => p.kind === 'grandstand');
  const perStand = 28;
  const totalCrowd = standAnchors.length * perStand;
  let crowdMesh: THREE.InstancedMesh | null = null;
  if (totalCrowd > 0) {
    crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, totalCrowd);
    const tmpCol = new THREE.Color();
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const scl = new THREE.Vector3(1, 1, 1);
    let idx = 0;

    for (const anchor of standAnchors) {
      const s = sampleTrackAtNormalizedT(track, anchor.branchId, anchor.t);
      const yaw = Math.atan2(s.forward.x, s.forward.z) + (anchor.yawOffset as number);
      q.setFromEuler(new THREE.Euler(0, yaw, 0));
      for (let k = 0; k < perStand; k++) {
        const tier = k % 4;
        const along = ((Math.floor(k / 4) - 3) / 3.5) * 5.6;
        const depth = (tier - 1.5) * 1.15;
        const lx = along * Math.cos(yaw) + depth * Math.sin(yaw);
        const lz = -along * Math.sin(yaw) + depth * Math.cos(yaw);
        p.set(
          s.position.x + s.right.x * (anchor.lateralOffset as number) + lx,
          s.position.y + 1.15 + tier * 0.9,
          s.position.z + s.right.z * (anchor.lateralOffset as number) + lz,
        );
        m.compose(p, q, scl);
        crowdMesh.setMatrixAt(idx, m);
        tmpCol.setHex(flagPalette[Math.floor(rng() * flagPalette.length)]!);
        crowdMesh.setColorAt(idx, tmpCol);
        idx += 1;
      }
    }
    crowdMesh.instanceMatrix.needsUpdate = true;
    if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
    group.add(crowdMesh);
  }

  // Blooming lush multi-puff sakura trees flanking the shrine torii stairs!
  const trunkMat = createAnimeToonMaterial(0x52372c);
  const sakuraMat = createAnimeToonMaterial(0xffb7d5);
  const sakuraLightMat = createAnimeToonMaterial(0xffe0ee);
  const sakuraDeepMat = createAnimeToonMaterial(0xf796bf);
  const crownGeo = new THREE.IcosahedronGeometry(1, 2);
  const tGeo = new THREE.CylinderGeometry(0.28, 0.48, 5.2, 7);
  for (let t = 0.78; t <= 0.92; t += 0.028) {
    const s = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, t);
    const hw = (s.width as number) * 0.5 + 3.4;
    for (const side of [-1, 1]) {
      const bx = s.position.x + s.right.x * side * hw;
      const bz = s.position.z + s.right.z * side * hw;
      const trunk = new THREE.Mesh(tGeo, trunkMat);
      trunk.position.set(bx, s.position.y + 2.2, bz);
      group.add(trunk);

      const cx = s.position.x + s.right.x * side * (hw - 0.5);
      const cz = s.position.z + s.right.z * side * (hw - 0.5);
      const c1 = new THREE.Mesh(crownGeo, side > 0 ? sakuraMat : sakuraLightMat);
      c1.position.set(cx, s.position.y + 5.7, cz);
      c1.scale.set(2.4, 1.75, 2.4);
      const c2 = new THREE.Mesh(crownGeo, sakuraLightMat);
      c2.position.set(cx - s.right.x * side * 1.15, s.position.y + 6.4, cz - s.right.z * side * 1.15);
      c2.scale.set(1.75, 1.35, 1.75);
      const c3 = new THREE.Mesh(crownGeo, sakuraDeepMat);
      c3.position.set(cx + s.right.x * side * 1.0, s.position.y + 5.1, cz + s.right.z * side * 1.0);
      c3.scale.set(1.9, 1.3, 1.9);
      group.add(c1, c2, c3);
    }
  }

  // Shortcut fork glowing chevron arrow signboards
  for (const branch of track.branchList) {
    const forkSample = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, branch.forkT - 0.012);
    const hw = (forkSample.width as number) * 0.5;
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 256;
    signCanvas.height = 96;
    const ctx = signCanvas.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SHORTCUT ▸', 128, 48);

    const signTex = configureCanvasTex(signCanvas, false);
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.4),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }),
    );
    signMesh.position.set(
      forkSample.position.x + forkSample.right.x * branch.side * (hw + 1.8),
      forkSample.position.y + 3.2,
      forkSample.position.z + forkSample.right.z * branch.side * (hw + 1.8),
    );
    signMesh.rotation.y = Math.atan2(-forkSample.forward.x, -forkSample.forward.z);
    group.add(signMesh);
  }

  return {
    update(elapsedSec) {
      for (const f of flags) {
        const base = f.userData.baseRotY as number;
        const ph = f.userData.phase as number;
        f.rotation.y = base + Math.sin(elapsedSec * 5.2 + ph) * 0.22;
      }
    },
  };
};

const createPropPlacementMatrix = (
  sample: SplineSample,
  lateralOffset: number,
  scale: number,
  yawOffset: number,
  sinkY = 0,
): THREE.Matrix4 => {
  const mat = new THREE.Matrix4();
  const pos = new THREE.Vector3(
    sample.position.x + sample.right.x * lateralOffset,
    sample.position.y + sample.right.y * lateralOffset + sinkY,
    sample.position.z + sample.right.z * lateralOffset,
  );
  const yaw = Math.atan2(sample.forward.x, sample.forward.z) + yawOffset;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
  const scl = new THREE.Vector3(scale, scale, scale);
  mat.compose(pos, q, scl);
  return mat;
};

export interface BuiltTrackHandle {
  readonly group: THREE.Group;
  readonly loadedPropKinds: number;
  update(elapsedSec: number): void;
  dispose(): void;
}

export const buildTrackWorld = (
  scene: THREE.Scene,
  track: CompiledTrack,
  onPropsLoaded?: (count: number) => void,
): BuiltTrackHandle => {
  const group = new THREE.Group();
  scene.add(group);

  const surfaceTextures = createSurfaceTextures();
  const surfaceMaterials: Record<SurfaceType, THREE.Material> = {
    asphalt: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.asphalt, side: THREE.DoubleSide }),
    turf: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.turf, side: THREE.DoubleSide }),
    dirt: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.dirt, side: THREE.DoubleSide }),
    shallow_water: new THREE.MeshStandardMaterial({
      map: surfaceTextures.shallow_water,
      roughness: 0.14,
      metalness: 0.25,
      side: THREE.DoubleSide,
    }),
    stairs: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.stairs, side: THREE.DoubleSide }),
  };

  const skirtMat = createAnimeToonMaterial(0xdbe3ec, { side: THREE.DoubleSide });

  // Main track + shortcuts (sink any branch segment overlapping the main track deck underneath
  // so main surfaces like shallow_water NEVER get stabbed by a jagged dirt wedge!)
  buildTexturedTrackRibbons(track.samples, surfaceMaterials, group);
  group.add(buildDeckSkirt(track.samples, skirtMat));

  for (const branch of track.branchList) {
    const safeBranchSamples = branch.samples.filter((bs) => {
      // Find minimum horizontal distance from this branch sample center to the main track centerline
      let minDist = Infinity;
      let mainHalfW = 7.0;
      for (let m = 0; m < track.samples.length; m += 2) {
        const ms = track.samples[m]!;
        const d = Math.hypot(bs.position.x - ms.position.x, bs.position.z - ms.position.z);
        if (d < minDist) {
          minDist = d;
          mainHalfW = (ms.width as number) * 0.5;
        }
      }
      return minDist >= mainHalfW + 0.85;
    });
    if (safeBranchSamples.length >= 2) {
      buildTexturedTrackRibbons(safeBranchSamples, surfaceMaterials, group);
      group.add(buildDeckSkirt(safeBranchSamples, skirtMat));
    }
  }

  // Crisp checkered Start / Finish line decals laid cleanly above asphalt
  const checkerTex = createCheckeredLineTexture();
  const checkerMat = new THREE.MeshBasicMaterial({ map: checkerTex, side: THREE.DoubleSide });
  for (const tLine of [0.0085, 0.992]) {
    const ls = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, tLine);
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry((ls.width as number) - 1.2, 3.0),
      checkerMat,
    );
    decal.position.set(ls.position.x, ls.position.y + 0.055, ls.position.z);
    decal.rotation.order = 'YXZ';
    decal.rotation.y = Math.atan2(ls.forward.x, ls.forward.z);
    decal.rotation.x = -Math.PI / 2;
    group.add(decal);
  }

  // Lush woodland tunnel canopy & grounded embankments
  buildLushForestTunnel(track, group);

  // Sculpted islands, rock stacks, lighthouse, or flat oval ground
  if (track.biome === 'coastal_shrine') {
    buildSculptedIslands(group);
  } else {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1800, 1800),
      createAnimeToonMaterial(0x4b9952),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.3;
    ground.receiveShadow = true;
    group.add(ground);
  }

  const festival = buildFestivalDetails(track, group);
  const propGroup = new THREE.Group();
  group.add(propGroup);

  const bannerTex = createStartBannerTexture();
  let loadedPropKinds = 0;
  const loader = new GLTFLoader();
  const propKinds: readonly PropKind[] = [
    'start_gate',
    'guardrail',
    'bridge_pillar',
    'torii_gate',
    'grandstand',
    'lantern',
    'stairs_step',
  ];

  const loadPropModels = async (): Promise<void> => {
    const templates = new Map<PropKind, THREE.Group>();
    const templateMaxY = new Map<PropKind, number>();

    await Promise.all(
      propKinds.map(async (kind) => {
        try {
          const gltf = await loader.loadAsync(`/assets/props/${kind}.glb`);
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              for (const m of mats) {
                if (m instanceof THREE.MeshStandardMaterial) {
                  m.metalness = Math.min(m.metalness, 0.25);
                  m.roughness = Math.max(m.roughness, 0.45);
                  // Make stone shrine lantern inner glow warmly emissive!
                  if (kind === 'lantern' && obj.name.includes('glow')) {
                    m.emissive = new THREE.Color(0xffb703);
                    m.emissiveIntensity = 2.0;
                  }
                }
              }
            }
          });
          // Measure true Y-up bounding height so bridge_pillar ALWAYS anchors UNDER the deck!
          const bbox = new THREE.Box3().setFromObject(gltf.scene);
          templateMaxY.set(kind, bbox.max.y);
          templates.set(kind, gltf.scene);
          loadedPropKinds += 1;
        } catch {
          // Graceful fallback
        }
      }),
    );

    for (const anchor of track.props) {
      const tpl = templates.get(anchor.kind);
      if (!tpl) continue;
      const sample = sampleTrackAtNormalizedT(track, anchor.branchId, anchor.t);
      const clone = tpl.clone(true);

      // Compute exact top-aligned sinkY for bridge_pillar so cap sits flush UNDER deck skirt!
      let sinkY = 0;
      if (anchor.kind === 'bridge_pillar') {
        const maxY = templateMaxY.get('bridge_pillar') ?? 26.0;
        sinkY = -maxY * anchor.scale - 1.65;
      }

      const mat = createPropPlacementMatrix(
        sample,
        anchor.lateralOffset as number,
        anchor.scale,
        anchor.yawOffset as number,
        sinkY,
      );
      clone.applyMatrix4(mat);
      propGroup.add(clone);

      // Add crisp non-mirrored Start/Finish Grand Prix banners facing both sides!
      if (anchor.kind === 'start_gate') {
        const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.FrontSide });
        const yaw = Math.atan2(sample.forward.x, sample.forward.z) + (anchor.yawOffset as number);
        const frontPlane = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 1.38), bannerMat);
        frontPlane.position.set(sample.position.x, sample.position.y + 8.15, sample.position.z);
        frontPlane.rotation.y = yaw;
        frontPlane.translateZ(0.86);

        const rearPlane = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 1.38), bannerMat);
        rearPlane.position.set(sample.position.x, sample.position.y + 8.15, sample.position.z);
        rearPlane.rotation.y = yaw + Math.PI;
        rearPlane.translateZ(0.86);
        propGroup.add(frontPlane, rearPlane);
      }

      // Add warm glowing halo orb above stone shrine lanterns
      if (anchor.kind === 'lantern') {
        const glow = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 10, 10),
          new THREE.MeshBasicMaterial({
            color: 0xffd166,
            transparent: true,
            opacity: 0.42,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        glow.position.set(
          sample.position.x + sample.right.x * (anchor.lateralOffset as number),
          sample.position.y + 1.85 * anchor.scale,
          sample.position.z + sample.right.z * (anchor.lateralOffset as number),
        );
        propGroup.add(glow);
      }
    }

    // Automatically line elevated sections with crisp Bob guardrails outside start/forks
    const railTpl = templates.get('guardrail');
    if (railTpl) {
      for (let i = 0; i < track.samples.length - 1; i += 4) {
        const s = track.samples[i]!;
        if (s.t < 0.08 || s.t > 0.94) continue;
        const nearFork = track.branchList.some(
          (b) => Math.abs(s.t - b.forkT) < 0.035 || Math.abs(s.t - b.mergeT) < 0.035,
        );
        if (nearFork) continue;
        const hw = (s.width as number) * 0.5 + 0.28;
        for (const side of [-1, 1]) {
          const rail = railTpl.clone(true);
          const mat = createPropPlacementMatrix(s, side * hw, 1.0, Math.PI * 0.5, 0);
          rail.applyMatrix4(mat);
          propGroup.add(rail);
        }
      }
    }

    onPropsLoaded?.(loadedPropKinds);
  };

  void loadPropModels();

  return {
    group,
    get loadedPropKinds() {
      return loadedPropKinds;
    },
    update(elapsedSec) {
      // Gently animate shallow_water caustic texture scrolling along track!
      surfaceTextures.shallow_water.offset.y = -elapsedSec * 0.28;
      festival.update(elapsedSec);
    },
    dispose() {
      scene.remove(group);
      Object.values(surfaceTextures).forEach((t) => t.dispose());
      checkerTex.dispose();
      bannerTex.dispose();
      skirtMat.dispose();
      checkerMat.dispose();
    },
  };
};
