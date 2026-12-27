import { batchScenery, disposeScenery } from './static-scenery';
import { includeInBay, SEA_LEVEL } from './bay-reflection';
import { plantGardens } from './court-gardens';
import { colonnade } from './colonnade';
import { buildHarbor } from './harbor';
import { cheering } from './arena/cheering';
import { grandstand } from './arena/stand';
import { createScoreboard } from './scoreboard';
import { metersLeft } from './race-calls';
import type { WorldSnapshot } from '@shared/index';
import { applyDirection } from './turn-paint';
import { guides } from './route-signs';
import { raceMarkers } from './race-markers';
import { buildRoadEdges } from './road-edges';
import { floodFilm, roadMesh } from './road-materials';
import { underTrees } from './grove/road-light';
import { FURNITURE_LAYER } from './static-shade';
import { buildIslands } from './coast/islands';
import { growWood } from './grove/wood';
import { addSupports } from './course-supports';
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
import { createFoliageCardAssets } from './foliage-cards';

type StadiumPropKind = PropKind | 'scoreboard' | 'light_tower' | 'distance_pole';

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
  const curbW = Math.round(size * 0.056);
  const segH = Math.round(size * 0.125);
  for (let y = 0; y < size; y += segH) {
    ctx.fillStyle = (y / segH) % 2 === 0 ? curbA : curbB;
    ctx.fillRect(0, y, curbW, segH);
    ctx.fillRect(size - curbW, y, curbW, segH);
  }
  // Subtle AO groove between curb and running lane
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fillRect(curbW, 0, 5, size);
  ctx.fillRect(size - curbW - 5, 0, 5, size);

  // Crisp inner white border line separating curb from running lane
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(curbW + 5, 0, Math.round(size * 0.015), size);
  ctx.fillRect(size - curbW - 5 - Math.round(size * 0.015), 0, Math.round(size * 0.015), size);

  if (centerLine) {
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    const dashW = Math.round(size * 0.014);
    for (let y = 32; y < size; y += 256) {
      ctx.fillRect(size * 0.5 - dashW * 0.5, y, dashW, 112);
    }
  }
};

/** 1024x1024 crisp sunlit racing surface atlases (Uma Musume vibrant color palette!). */
const createSurfaceTextures = (): Record<SurfaceType, THREE.CanvasTexture> => {
  const size = 1024;
  const rng = createViewRng(1337);

  // 1. Asphalt (crisp sunlit coastal Grand Prix blue-slate tarmac with lane grooves!)
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = size;
  asphaltCanvas.height = size;
  const aCtx = asphaltCanvas.getContext('2d')!;
  aCtx.fillStyle = '#55647c';
  aCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 24000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = 69 + Math.floor(rng() * 31);
    aCtx.fillStyle = `rgb(${v},${v + 11},${v + 24})`;
    aCtx.fillRect(x, y, 2, 2);
  }
  // Distinct subtle racing lane optical-flow wear tracks
  aCtx.fillStyle = 'rgba(255,255,255,0.045)';
  aCtx.fillRect(size * 0.18, 0, 120, size);
  aCtx.fillRect(size * 0.7, 0, 120, size);
  aCtx.fillStyle = 'rgba(15,23,42,0.16)';
  aCtx.fillRect(size * 0.44, 0, 120, size);
  drawCurbsAndLines(aCtx, size, '#ef4444', '#fffdf8', true);

  // 2. Turf (Uma Musume signature rich vibrant emerald-jade mowed stripes + blade grain!)
  const turfCanvas = document.createElement('canvas');
  turfCanvas.width = size;
  turfCanvas.height = size;
  const tCtx = turfCanvas.getContext('2d')!;
  const stripeH = 128;
  for (let y = 0; y < size; y += stripeH) {
    tCtx.fillStyle = (y / stripeH) % 2 === 0 ? '#6eb65a' : '#86c964';
    tCtx.fillRect(0, y, size, stripeH);
  }
  for (let i = 0; i < 16000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    tCtx.fillStyle = rng() > 0.45 ? 'rgba(198,255,156,0.22)' : 'rgba(12,68,30,0.2)';
    tCtx.fillRect(x, y, 2.5, 11);
  }
  drawCurbsAndLines(tCtx, size, '#ffffff', '#16a34a', false);

  // 3. Dirt (warm golden-ochre groomed track with linear harrow rakes!)
  const dirtCanvas = document.createElement('canvas');
  dirtCanvas.width = size;
  dirtCanvas.height = size;
  const dCtx = dirtCanvas.getContext('2d')!;
  dCtx.fillStyle = '#c98842';
  dCtx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 14) {
    dCtx.fillStyle = (x / 14) % 2 === 0 ? 'rgba(248,214,158,0.12)' : 'rgba(112,62,22,0.12)';
    dCtx.fillRect(x, 0, 7, size);
  }
  for (let i = 0; i < 20000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    dCtx.fillStyle = rng() > 0.48 ? 'rgba(255,226,176,0.24)' : 'rgba(104,54,20,0.22)';
    dCtx.fillRect(x, y, 2.2, 3.2);
  }
  drawCurbsAndLines(dCtx, size, '#ea580c', '#fef3c7', false);

  // Underwater gravel. The moving reflection belongs to the film above it.
  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = size;
  waterCanvas.height = size;
  const wCtx = waterCanvas.getContext('2d')!;
  wCtx.fillStyle = '#627c7e';
  wCtx.fillRect(0, 0, size, size);
  const pebbles = ['#779092','#697c74','#94a09a','#aaa394','#506b6c','#91afaf'];
  for (let i = 0; i < 18600; i++) {
    const radius = 1 + rng() * 6;
    wCtx.fillStyle = pebbles[Math.floor(rng() * pebbles.length)]!;
    wCtx.beginPath();
    wCtx.ellipse(rng() * size, rng() * size, radius, radius * 0.55, rng() * 3, 0, Math.PI * 2);
    wCtx.fill();
  }
  drawCurbsAndLines(wCtx, size, '#bcdcd7', '#344f5b', false);

  // 5. Shrine stone stairs (rich carved warm granite flagstones + moss joints + vermilion curb!)
  const stairCanvas = document.createElement('canvas');
  stairCanvas.width = size;
  stairCanvas.height = size;
  const sCtx = stairCanvas.getContext('2d')!;
  const stepH = 64;
  for (let y = 0; y < size; y += stepH) {
    sCtx.fillStyle = (y / stepH) % 2 === 0 ? '#cfc0a6' : '#c2b296';
    sCtx.fillRect(0, y, size, stepH);
    // Crisp dark riser shadow
    sCtx.fillStyle = 'rgba(58,44,32,0.52)';
    sCtx.fillRect(0, y, size, 10);
    // Sunlit bevel edge
    sCtx.fillStyle = 'rgba(255,248,232,0.64)';
    sCtx.fillRect(0, y + 10, size, 6);
    // Vertical stone joints + subtle lichen moss specks
    for (let x = ((y / stepH) % 2) * 64; x < size; x += 128) {
      sCtx.fillStyle = 'rgba(66,52,38,0.34)';
      sCtx.fillRect(x, y, 4, stepH);
      if (rng() > 0.6) {
        sCtx.fillStyle = 'rgba(74,124,62,0.28)';
        sCtx.fillRect(x - 10, y + 2, 24, 9);
      }
    }
  }
  drawCurbsAndLines(sCtx, size, '#dc2626', '#fef3c7', false);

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
      ctx.fillStyle = (x / cell + y / cell) % 2 === 0 ? '#ffffff' : '#0f172a';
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
  grad.addColorStop(0, '#02468a');
  grad.addColorStop(0.5, '#0284c7');
  grad.addColorStop(1, '#02468a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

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

  ctx.fillStyle = '#facc15';
  ctx.fillRect(64, 8, w - 128, 7);
  ctx.fillRect(64, h - 15, w - 128, 7);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 54px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PROJECT STRIDE  ·  GRAND PRIX', w * 0.5, h * 0.52);

  return configureCanvasTex(canvas, false);
};

const buildTexturedTrackRibbons = (
  track: CompiledTrack,
  materials: Record<SurfaceType, THREE.Material>,
  group: THREE.Group,
  water: THREE.Material,
): void => {
  for (const strip of track.decks) {
    const { surface } = strip;
    group.add(roadMesh(strip, materials[surface], track));
    if (surface === 'shallow_water') {
      const film = roadMesh(strip, water, track);
      film.position.y = 0.051;
      film.renderOrder = 1;
      group.add(film);
    }
  }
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
  readonly reflect: ReturnType<typeof floodFilm>['mirror']['draw'];
  update(race: WorldSnapshot, reducedMotion?: boolean): void;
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
  let disposed = false;
  const harbor = track.biome === 'sunset_harbor';
  const water = floodFilm(harbor);
  const rails = buildRoadEdges(track, group);
  const surfaceMaterials: Record<SurfaceType, THREE.Material> = {
    asphalt: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.asphalt, side: THREE.DoubleSide }),
    turf: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.turf, side: THREE.DoubleSide }),
    dirt: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.dirt, side: THREE.DoubleSide }),
    shallow_water: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.shallow_water, side: THREE.DoubleSide }),
    stairs: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.stairs, side: THREE.DoubleSide }),
  };

  buildTexturedTrackRibbons(track, surfaceMaterials, group, water.material);

  const checkerTex = createCheckeredLineTexture();
  const checkerMat = new THREE.MeshBasicMaterial({ map: checkerTex, side: THREE.DoubleSide });
  for (const tLine of [0.0085, 1]) {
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

  const foliage = createFoliageCardAssets();
  const crowns = growWood(track, group, foliage);
  const flowers = plantGardens(track, group, foliage);
  const pattern = underTrees(track, crowns, surfaceMaterials, flowers);
  applyDirection(Object.values(surfaceMaterials));
  const wheel = harbor ? buildHarbor(group, track) : undefined;
  if (track.biome === 'coastal_shrine') {
    buildIslands(group);
  } else if (!harbor) {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1800, 1800),
      createAnimeToonMaterial(0x309848),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.3;
    ground.receiveShadow = true;
    group.add(ground);
  }

  const supports = addSupports(group, track);
  supports.piers(track.serviceRoad);
  let festival: ReturnType<typeof cheering> | undefined;
  guides(track, group);
  const markers = raceMarkers(track, group, rails);
  const propGroup = new THREE.Group();
  group.add(propGroup);

  const bannerTex = createStartBannerTexture();
  const dress = grandstand(harbor);
  const board = createScoreboard();
  const jumbotronTex = board.texture;
  let loadedPropKinds = 0;
  const loader = new GLTFLoader();
  const propKinds: readonly StadiumPropKind[] = [
    'start_gate',
    'guardrail',
    'bridge_pillar',
    'torii_gate',
    'grandstand',
    'lantern',
    'stairs_step',
    'scoreboard',
    'light_tower',
    'distance_pole',
  ];

  const loadPropModels = async (): Promise<void> => {
    const templates = new Map<StadiumPropKind, THREE.Group>();
    const templateMaxY = new Map<StadiumPropKind, number>();

    const hasSeats = track.props.some(p => p.kind === 'grandstand');
    const [fans] = await Promise.all([
      hasSeats ? loader.loadAsync('/assets/characters/supporters.glb').catch(() => undefined) : undefined,
      ...propKinds.map(async (kind) => {
        try {
          const gltf = await loader.loadAsync(`/assets/props/${kind}.glb`);
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.castShadow = !pattern;
              if (pattern) obj.layers.enable(FURNITURE_LAYER);
              obj.receiveShadow = true;
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              for (const m of mats) {
                if (m instanceof THREE.MeshStandardMaterial) {
                  m.metalness = Math.min(m.metalness, 0.25);
                  m.roughness = Math.max(m.roughness, 0.42);
                  if (kind === 'grandstand' && obj.name.includes('stand_lights')) {
                    m.emissive.setHex(0xffd583);
                    m.emissiveIntensity = harbor ? 1.34 : 0.47;
                  } else if (kind === 'lantern' && obj.name.includes('glow')) {
                    m.emissive = new THREE.Color(0xffb703);
                    m.emissiveIntensity = 1.49;
                  } else if (kind === 'light_tower' && obj.name.includes('lamps')) {
                    m.emissive = new THREE.Color(0xfff8dc);
                    m.emissiveIntensity = 1.6;
                  }
                }
              }
            }
          });
          const bbox = new THREE.Box3().setFromObject(gltf.scene);
          templateMaxY.set(kind, bbox.max.y);
          templates.set(kind, gltf.scene);
          loadedPropKinds += 1;
        } catch {
          // Graceful fallback
        }
      }),
    ]);

    // A player can switch again before all GLBs arrive. Never install the stale scene.
    if (disposed) return;
    if (fans) festival = cheering(harbor, fans.scene);
    colonnade(track, propGroup, templates.get('torii_gate'), templates.get('lantern'));
    for (const anchor of track.props) {
      if (anchor.kind === 'torii_gate' || anchor.kind === 'lantern') continue;
      const tpl = templates.get(anchor.kind);
      if (!tpl) continue;
      const sample = sampleTrackAtNormalizedT(track, anchor.branchId, anchor.t);
      const clone = tpl.clone(true);

      const pillarHeight = anchor.kind === 'bridge_pillar'
        ? (templateMaxY.get('bridge_pillar') ?? 26.0) * anchor.scale
        : 0;
      const sinkY = pillarHeight > 0 ? -pillarHeight - 1.65 : 0;

      const mat = createPropPlacementMatrix(
        sample,
        anchor.lateralOffset as number,
        anchor.scale,
        anchor.yawOffset as number,
        sinkY,
      );
      clone.applyMatrix4(mat);
      if (pillarHeight > 0) {
        // Stretch down only. The crown must stay inside the deck even at low tide.
        const lift = Math.max(0, clone.position.y - SEA_LEVEL + 1.4);
        clone.position.y -= lift;
        clone.scale.y *= (pillarHeight + lift) / pillarHeight;
      }
      propGroup.add(clone);

      const yaw = Math.atan2(sample.forward.x, sample.forward.z) + (anchor.yawOffset as number);

      // Dress start_gate with crisp dual Grand Prix banners + glowing race start signal lights!
      if (anchor.kind === 'start_gate') {
        const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.FrontSide });
        const frontPlane = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 1.38), bannerMat);
        frontPlane.position.set(sample.position.x, sample.position.y + 8.15, sample.position.z);
        frontPlane.rotation.y = yaw;
        frontPlane.translateZ(0.86);

        const rearPlane = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 1.38), bannerMat);
        rearPlane.position.set(sample.position.x, sample.position.y + 8.15, sample.position.z);
        rearPlane.rotation.y = yaw + Math.PI;
        rearPlane.translateZ(0.86);
        propGroup.add(frontPlane, rearPlane);

        // Glowing racing gantry green light pods
        const lightGeo = new THREE.SphereGeometry(0.24, 10, 8);
        const lightMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
        for (let l = -2; l <= 2; l++) {
          for (const dir of [-1, 1]) {
            const pod = new THREE.Mesh(lightGeo, lightMat);
            pod.position.set(sample.position.x, sample.position.y + 7.22, sample.position.z);
            pod.rotation.y = yaw;
            pod.translateX(l * 2.8);
            pod.translateZ(dir * 0.92);
            propGroup.add(pod);
          }
        }
      }

      if (anchor.kind === 'grandstand') {
        dress(clone);
        festival?.fill(clone, anchor.t * track.totalLength, Math.sign(anchor.lateralOffset));
      }
    }

    // Giant Bob LED Jumbotron Scoreboards flanking the start/finish arena (grounded on bay piers!)
    const boardTpl = templates.get('scoreboard');
    const pierMat = createAnimeToonMaterial(0xdbe3ec);
    if (boardTpl) {
      const screenMat = new THREE.MeshBasicMaterial({ map: jumbotronTex, side: THREE.FrontSide });
      const legPierGeo = new THREE.BoxGeometry(2.6, 21, 2.6);
      for (const [tPos, lat] of [
        [0.088, -21.5],
        [0.935, -21.5],
        [0.995, 14.72],
      ] as const) {
        const bs = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, tPos);
        const bx = bs.position.x + bs.right.x * lat;
        const bz = bs.position.z + bs.right.z * lat;
        const yaw = Math.atan2(-bs.forward.x, -bs.forward.z) - Math.sign(lat) * 0.34;
        const holder = new THREE.Group();
        holder.position.set(bx, bs.position.y + (tPos > 0.99 ? 6.72 : 0), bz);
        holder.rotation.y = yaw;
        holder.scale.setScalar(0.92);
        holder.add(boardTpl.clone(true));

        for (const legX of [-4.6, 4.6]) {
          const pier = new THREE.Mesh(legPierGeo, pierMat);
          pier.position.set(legX, -10.47, 0);
          holder.add(pier);
        }

        const frontScreen = new THREE.Mesh(new THREE.PlaneGeometry(13.8, 5.9), screenMat);
        frontScreen.position.set(0, 12.65, 0.58);
        const backScreen = new THREE.Mesh(new THREE.PlaneGeometry(13.8, 5.9), screenMat);
        backScreen.position.set(0, 12.65, -0.58);
        backScreen.rotation.y = Math.PI;
        holder.add(frontScreen, backScreen);
        propGroup.add(holder);
      }
    }

    // Bob sculpted stadium floodlight pylons framing start/finish straight (grounded on bay piers!)
    const towerTpl = templates.get('light_tower');
    if (towerTpl) {
      const towerPierGeo = new THREE.BoxGeometry(2.3, 12.1, 2.3);
      for (const [tPos, lat] of [
        [0.04, -22],
        [0.06, 22],
        [0.95, -22],
        [0.95, 22],
      ] as const) {
        const ts = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, tPos);
        const holder = new THREE.Group();
        holder.position.set(
          ts.position.x + ts.right.x * lat,
          ts.position.y,
          ts.position.z + ts.right.z * lat,
        );
        // tower_lamps faces local -Z in glTF Y-up; point local +Z away from track center
        holder.rotation.y = Math.atan2(ts.right.x * Math.sign(lat), ts.right.z * Math.sign(lat));
        holder.add(towerTpl.clone(true));
        const pier = new THREE.Mesh(towerPierGeo, pierMat);
        pier.position.set(0, -6.02, 0);
        holder.add(pier);
        propGroup.add(holder);
      }
    }

    markers.install(templates.get('distance_pole'));

    festival?.update(0, 0, 0);
    // The wheel drives its axle and cabin matrices directly after the course is frozen.
    batchScenery(group, foliage.clusterGeo);
    pattern?.finish();
    group.traverse((part) => {
      if (track.biome !== 'test_oval') includeInBay(part);
      part.matrixAutoUpdate = false;
      part.matrixWorldAutoUpdate = false;
    });
    onPropsLoaded?.(loadedPropKinds);
  };

  void loadPropModels();

  return {
    group,
    reflect(renderer, stage, camera, focus) {
      pattern?.paint(renderer, stage);
      water.mirror.draw(renderer, stage, camera, focus);
    },
    get loadedPropKinds() {
      return loadedPropKinds;
    },
    update(race, reducedMotion) {
      const { elapsedSec } = race;
      const player = race.runners.find(r => r.isPlayer);
      board.update(race);
      water.update(elapsedSec);
      wheel?.(reducedMotion ? 0 : elapsedSec);
      markers.wind(elapsedSec);
      foliage.updateTime(elapsedSec);
      pattern?.update(elapsedSec);
      const left = player ? metersLeft(race, player.progress01) : Infinity;
      const distant = player && player.progress01 > 0.18 && left > 280;
      if (!distant && player && !reducedMotion) {
        festival?.update(elapsedSec, Math.max(0, 1 - left / 100), player.progress01 * track.totalLength);
      } else if (reducedMotion) {
        festival?.update(0, 0, 0);
      }
    },
    dispose() {
      disposed = true;
      scene.remove(group);
      disposeScenery(group);
      water.mirror.dispose();
      foliage.dispose();
      pattern?.dispose();
    },
  };
};
