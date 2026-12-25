import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { type VRM, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import type { RunnerSnapshot, Vec3 } from '@shared/index';
import {
  BASE_HIP_Y,
  createComputedGaitPose,
  FOOT_SOLE_HEIGHT,
  LEG_SHIN_LEN,
  LEG_THIGH_LEN,
  solveGaitPose,
  type ComputedGaitPose,
} from './gait-solver';
import {
  addChromaticOutline,
  createAnimeFaceAtlas1024,
  createAnimeMToonMaterial,
  createCrispBibTexture,
  createHairMatCapTexture,
  createHairStrandAtlas1024,
  createMetalMatCapTexture,
  createOutfitAtlas2048,
  createShoeOutsoleAtlas1024,
  createSoftContactShadowTexture,
  tuneLoadedVrmMToon,
} from './mtoon-materials';
import {
  applyExpressionToVrm,
  applyWindToVrmSpringBones,
  computeSpringWind,
  createExpressionState,
  solveExpressionState,
  tuneLoadedVrmSpringBones,
  type ExpressionState,
  type SpringWindResult,
} from './spring-expression';

export interface DebugPoseOverride {
  readonly mode?: RunnerSnapshot['locomotion']['tag'];
  readonly aero?: RunnerSnapshot['aero']['tag'];
  readonly speedMps?: number;
  readonly phase01?: number;
  readonly cornerSide?: -1 | 1;
  readonly leanAngle?: number;
  readonly slope?: number;
  readonly staminaRatio?: number;
  readonly isFinished?: boolean;
  readonly elapsedSec?: number;
  readonly soloShot?: boolean;
}

export interface RunnerVisualMetrics {
  readonly torsoPitchDeg: number;
  readonly cornerRollDeg: number;
  readonly headPitchDeg: number;
  readonly headRollDeg: number;
  readonly headYawDeg: number;
  readonly hipHeightM: number;
  readonly footSlideErrorCm: number;
  readonly flightRatio: number;
  readonly isFlight: boolean;
  readonly springWindStrength: number;
  readonly activeClipWeights: {
    readonly jog: number;
    readonly run_drive: number;
    readonly full_sprint: number;
    readonly playbackRate: number;
  };
  readonly contactShadowScale: number;
  readonly contactShadowOpacity: number;
  readonly expressionState: ExpressionState['name'];
  readonly skirtMaxDeflectionDeg: number;
  readonly toeLWorld: Vec3;
  readonly toeRWorld: Vec3;
  readonly phase01: number;
}

interface ChainSegment {
  readonly pivot: THREE.Group;
  readonly basePitch: number;
}

interface SkirtPanel {
  readonly pivot: THREE.Group;
  readonly angle: number; // radial angle around hips (0 = +Z front, PI = -Z back)
  readonly dirX: number;
  readonly dirZ: number;
  readonly baseFlare: number;
}

interface FaceExpressionRig {
  readonly browL: THREE.Mesh;
  readonly browR: THREE.Mesh;
  readonly lidL: THREE.Mesh;
  readonly lidR: THREE.Mesh;
  readonly mouth: THREE.Mesh;
}

interface ArticulatedRig {
  readonly root: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly hips: THREE.Group;
  readonly chest: THREE.Group;
  readonly head: THREE.Group;
  readonly headTarget: THREE.Object3D;
  readonly faceExpr: FaceExpressionRig;
  readonly earLeft: THREE.Group;
  readonly earRight: THREE.Group;
  readonly ponytailRoot: THREE.Group;
  readonly ponytailSegs: readonly ChainSegment[];
  readonly tailRoot: THREE.Group;
  readonly tailSegs: readonly ChainSegment[];
  readonly ribbonLeft: readonly ChainSegment[];
  readonly ribbonRight: readonly ChainSegment[];
  readonly skirtPanels: readonly SkirtPanel[];
  readonly armL: THREE.Group;
  readonly armR: THREE.Group;
  readonly foreArmL: THREE.Group;
  readonly foreArmR: THREE.Group;
  readonly legL: THREE.Group;
  readonly legR: THREE.Group;
  readonly shinL: THREE.Group;
  readonly shinR: THREE.Group;
  readonly footL: THREE.Group;
  readonly footR: THREE.Group;
  readonly toeL: THREE.Object3D;
  readonly toeR: THREE.Object3D;
  readonly auraGroup: THREE.Group;
  readonly auraStreaks: readonly THREE.Mesh[];
  readonly draftRing: THREE.Mesh;
  readonly contactShadow: THREE.Mesh;
  hairSpringAngle: number;
  hairSpringVel: number;
  tailSpringYaw: number;
  tailSpringYawVel: number;
  skirtMaxDeflectionDeg: number;
  vrm: VRM | null;
  readonly ownedTextures: THREE.Texture[];
  readonly pose: ComputedGaitPose;
  readonly expr: ExpressionState;
  readonly wind: SpringWindResult;
  readonly metrics: {
    torsoPitchDeg: number;
    cornerRollDeg: number;
    headPitchDeg: number;
    headRollDeg: number;
    headYawDeg: number;
    hipHeightM: number;
    footSlideErrorCm: number;
    flightRatio: number;
    isFlight: boolean;
    springWindStrength: number;
    contactShadowScale: number;
    contactShadowOpacity: number;
    toeLWorld: { x: number; y: number; z: number };
    toeRWorld: { x: number; y: number; z: number };
  };
}

const RAD2DEG = 180 / Math.PI;
const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

// Shared lazily created textures reused across all runners (zero duplicate GPU uploads)
let sharedMetalMatCap: THREE.CanvasTexture | null = null;
let sharedHairMatCap: THREE.CanvasTexture | null = null;
let sharedShadowTex: THREE.CanvasTexture | null = null;

const getSharedMetalMatCap = (): THREE.CanvasTexture => {
  if (!sharedMetalMatCap) sharedMetalMatCap = createMetalMatCapTexture();
  return sharedMetalMatCap;
};
const getSharedHairMatCap = (): THREE.CanvasTexture => {
  if (!sharedHairMatCap) sharedHairMatCap = createHairMatCapTexture();
  return sharedHairMatCap;
};
const getSharedShadowTex = (): THREE.CanvasTexture => {
  if (!sharedShadowTex) sharedShadowTex = createSoftContactShadowTexture();
  return sharedShadowTex;
};

/**
 * Smooth sculpted LatheGeometry helper for natural athletic anime proportions
 * (no blunt raw cylinders!). Automatically orders profile points BOTTOM->TOP
 * (ascending Y) so Three.js LatheGeometry ALWAYS generates OUTWARD-facing normals
 * (critical for both MToon shading AND inverted-hull chromatic outlines!).
 */
const makeSculptedLathe = (
  profile: readonly (readonly [number, number])[],
  segments = 16,
  scaleX = 1.0,
  scaleZ = 1.0,
): THREE.LatheGeometry => {
  const ordered =
    profile.length >= 2 && profile[0]![1] > profile[profile.length - 1]![1]
      ? [...profile].reverse()
      : profile;
  const pts = ordered.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(pts, segments);
  if (scaleX !== 1 || scaleZ !== 1) geo.scale(scaleX, 1, scaleZ);
  geo.computeVertexNormals();
  return geo;
};

/**
 * Builds a seamless flowing multi-segment hair / tail / ribbon chain.
 * Uses overlapping tapered lathe teardrop segments (NO ugly black seam rings or bobbles!).
 */
const createFlowingChain = (
  parent: THREE.Group,
  material: THREE.Material,
  _baseHex: number,
  _kind: 'hair' | 'cloth',
  radii: readonly number[],
  lengths: readonly number[],
  basePitches: readonly number[],
  isGhost: boolean,
  scaleX = 1.0,
  scaleZ = 1.0,
): ChainSegment[] => {
  const segs: ChainSegment[] = [];
  let host: THREE.Group = parent;
  for (let i = 0; i < lengths.length; i++) {
    const rTop = radii[i]!;
    const rBot = radii[i + 1] ?? rTop * 0.35;
    const rMid = Math.max(rTop, rBot) * (i === 0 ? 1.08 : 1.02);
    const len = lengths[i]!;
    const pivot = new THREE.Group();
    if (i > 0) {
      pivot.position.set(0, -lengths[i - 1]! * 0.84, 0);
    }

    const geo = makeSculptedLathe(
      [
        [rTop * 0.88, 0.045],
        [rTop * 1.0, -len * 0.14],
        [rMid, -len * 0.5],
        [rBot * 0.98, -len * 0.85],
        [rBot, -len * 1.05],
      ],
      16,
      scaleX,
      scaleZ,
    );
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = !isGhost;
    pivot.add(mesh);

    host.add(pivot);
    segs.push({ pivot, basePitch: basePitches[i] ?? 0 });
    host = pivot;
  }
  return segs;
};

/**
 * Creates a gracefully curved Uma Musume horse ear (rounded organic teardrop, never sharp cone).
 */
const makeSculptedEar = (
  side: -1 | 1,
  hairMat: THREE.Material,
  innerEarMat: THREE.Material,
  accentMat: THREE.Material,
  hairHex: number,
  isGhost: boolean,
): THREE.Group => {
  const ear = new THREE.Group();
  ear.position.set(side * 0.088, 0.258, 0.012);
  ear.rotation.set(-0.14, side * -0.18, side * -0.2);

  const outerGeo = makeSculptedLathe(
    [
      [0.032, 0.0],
      [0.046, 0.045],
      [0.043, 0.1],
      [0.029, 0.155],
      [0.011, 0.19],
      [0.002, 0.205],
    ],
    12,
    0.85,
    0.58,
  );
  const outer = new THREE.Mesh(outerGeo, hairMat);
  outer.castShadow = !isGhost;
  addChromaticOutline(outer, hairHex, 'hair', isGhost, 0.82);
  ear.add(outer);

  const innerGeo = makeSculptedLathe(
    [
      [0.018, 0.018],
      [0.028, 0.055],
      [0.024, 0.1],
      [0.012, 0.145],
      [0.002, 0.168],
    ],
    10,
    0.78,
    0.26,
  );
  const inner = new THREE.Mesh(innerGeo, innerEarMat);
  inner.position.set(0, 0, 0.018);
  ear.add(inner);

  if (side === 1) {
    const ribbonBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.033, 0.01, 6, 14),
      accentMat,
    );
    ribbonBand.rotation.x = Math.PI * 0.5;
    ribbonBand.scale.set(0.9, 0.65, 1);
    ribbonBand.position.y = 0.042;
    ear.add(ribbonBand);

    const smallBow = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.026, 0.018),
      accentMat,
    );
    smallBow.position.set(0.025, 0.048, 0.022);
    smallBow.rotation.z = -0.35;
    ear.add(smallBow);
  }
  return ear;
};

/**
 * Builds the 14-panel overlapping articulated pleated skirt hinged at the waist belt.
 * Uses trapezoidal flared geometry + inner dark lining so zero gaps open between pleats
 * even during maximum 85° High Knee or 28° Corner Lean thigh-capsule deflection!
 */
const buildPleatedSkirtPanels = (
  hips: THREE.Group,
  outfitMat: THREE.Material,
  whiteTrimMat: THREE.Material,
  primaryHex: number,
  isGhost: boolean,
): SkirtPanel[] => {
  const count = 14;
  const panels: SkirtPanel[] = [];
  // Inner flared waist yoke sits cleanly underneath belt so zero triangular gaps appear!
  const yokeGeo = makeSculptedLathe(
    [
      [0.21, -0.11],
      [0.185, -0.05],
      [0.155, 0.01],
      [0.132, 0.058],
    ],
    18,
    1.05,
    0.92,
  );
  const yoke = new THREE.Mesh(yokeGeo, outfitMat);
  yoke.castShadow = !isGhost;
  hips.add(yoke);

  // Tapered flared pleat panel (narrower at waist, wider at ruffle hem)
  const panelGeo = new THREE.BoxGeometry(0.168, 0.285, 0.018, 2, 1, 1);
  const posAttr = panelGeo.attributes.position as THREE.BufferAttribute;
  for (let v = 0; v < posAttr.count; v++) {
    const y = posAttr.getY(v);
    if (y < 0) {
      posAttr.setX(v, posAttr.getX(v) * 1.44);
    } else {
      posAttr.setX(v, posAttr.getX(v) * 0.78);
    }
  }
  panelGeo.translate(0, -0.14, 0);
  panelGeo.computeVertexNormals();

  const ruffleGeo = new THREE.BoxGeometry(0.242, 0.038, 0.021);
  ruffleGeo.translate(0, -0.272, 0);

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);
    const pivot = new THREE.Group();
    pivot.position.set(dirX * 0.13, 0.048, dirZ * 0.112);
    pivot.rotation.y = angle;
    const baseFlare = 0.36;
    pivot.rotation.x = -baseFlare;

    const panel = new THREE.Mesh(panelGeo, outfitMat);
    panel.castShadow = !isGhost;
    addChromaticOutline(panel, primaryHex, 'cloth', isGhost, 0.42);
    pivot.add(panel);

    const ruffle = new THREE.Mesh(ruffleGeo, whiteTrimMat);
    pivot.add(ruffle);

    hips.add(pivot);
    panels.push({ pivot, angle, dirX, dirZ, baseFlare });
  }
  return panels;
};

const buildArticulatedRig = (
  colorHex: number,
  accentHex: number,
  bibNumber: number,
  isGhost = false,
): ArticulatedRig => {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const ownedTextures: THREE.Texture[] = [];
  const opacity = isGhost ? 0.32 : 1.0;
  const transparent = isGhost;
  const metalMc = getSharedMetalMatCap();
  const hairMc = getSharedHairMatCap();

  // Harmonized vibrant anime racing palette
  const baseColor = new THREE.Color(colorHex);
  const hairHex = baseColor.clone().lerp(new THREE.Color(0x281e3b), 0.28).getHex();
  const sockHex = 0x242c44;
  const goldHex = 0xfbbf24;

  // High-resolution procedural atlases (spec §2.2!)
  const faceTex = createAnimeFaceAtlas1024(colorHex);
  const hairTex = createHairStrandAtlas1024(hairHex);
  const outfitTex = createOutfitAtlas2048(colorHex, accentHex);
  const soleTex = createShoeOutsoleAtlas1024(accentHex);
  const bibTex = createCrispBibTexture(bibNumber, accentHex, colorHex);
  ownedTextures.push(faceTex, hairTex, outfitTex, soleTex, bibTex);

  // Exact MToon 1.0 shader materials with chromatic shade colors & zero #000000 outlines!
  const primaryMat = createAnimeMToonMaterial(colorHex, 'cloth', { transparent, opacity });
  const skirtMat = createAnimeMToonMaterial(0xffffff, 'cloth', {
    map: outfitTex,
    transparent,
    opacity,
  });
  const accentMat = createAnimeMToonMaterial(accentHex, 'cloth', { transparent, opacity });
  const whiteMat = createAnimeMToonMaterial(0xfbfdff, 'cloth', { transparent, opacity });
  const goldMat = createAnimeMToonMaterial(goldHex, 'metal', {
    matcap: metalMc,
    transparent,
    opacity,
  });
  const skinMat = createAnimeMToonMaterial(0xffe8d8, 'skin', { transparent, opacity });
  const innerEarMat = createAnimeMToonMaterial(0xffb4c4, 'skin', { transparent, opacity });
  const sockMat = createAnimeMToonMaterial(sockHex, 'cloth', { transparent, opacity });
  const hairMat = createAnimeMToonMaterial(0xffffff, 'hair', {
    map: hairTex,
    matcap: hairMc,
    angelRingColor: baseColor.clone().lerp(new THREE.Color(0xffffff), 0.78),
    transparent,
    opacity,
  });
  const shoeMat = createAnimeMToonMaterial(accentHex, 'cloth', {
    transparent,
    opacity,
    emissiveBoost: isGhost ? 0.35 : 0.0,
  });
  const soleMat = createAnimeMToonMaterial(0xffffff, 'shoe_sole', {
    map: soleTex,
    matcap: metalMc,
    transparent,
    opacity,
  });
  const faceMat = createAnimeMToonMaterial(0xffffff, 'face', {
    map: faceTex,
    faceNormalMix: 0.9, // Spherical normal transfer -> zero polygon cheek/nose shadows!
    faceCenterLocal: new THREE.Vector3(0, 0.0, 0.0),
    transparent,
    opacity,
  });
  const bibMat = createAnimeMToonMaterial(0xffffff, 'cloth', {
    map: bibTex,
    transparent,
    opacity,
  });

  // Soft radial feathered ground-normal-aligned Contact Shadow (spec §4.3)
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 1.15),
    new THREE.MeshBasicMaterial({
      map: getSharedShadowTex(),
      transparent: true,
      opacity: isGhost ? 0 : 0.56,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // Hips / Waist group (5.8-head athletic ratio, inseam ~0.82m = 51% total height!)
  const hips = new THREE.Group();
  hips.position.y = BASE_HIP_Y;
  bodyPivot.add(hips);

  const pelvisGeo = makeSculptedLathe(
    [
      [0.105, 0.11],
      [0.125, 0.05],
      [0.145, -0.02],
      [0.132, -0.09],
      [0.095, -0.12],
    ],
    14,
    1.08,
    0.88,
  );
  const pelvis = new THREE.Mesh(pelvisGeo, sockMat);
  hips.add(pelvis);

  // Articulated 12-panel pleated racing skirt with thigh-capsule collision deflection!
  const skirtPanels = buildPleatedSkirtPanels(hips, skirtMat, whiteMat, colorHex, isGhost);

  // Tailored waist belt & metallic buckle
  const waistBelt = new THREE.Mesh(
    new THREE.TorusGeometry(0.132, 0.022, 8, 22),
    sockMat,
  );
  waistBelt.rotation.x = Math.PI / 2;
  waistBelt.scale.set(1.06, 0.88, 1);
  waistBelt.position.y = 0.068;
  addChromaticOutline(waistBelt, sockHex, 'cloth', isGhost, 0.72);
  hips.add(waistBelt);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.048, 0.026), goldMat);
  beltBuckle.position.set(0, 0.068, 0.124);
  addChromaticOutline(beltBuckle, goldHex, 'metal', isGhost, 0.8);
  hips.add(beltBuckle);

  // Sculpted back sash bow anchoring horse tail cleanly
  const backBow = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.065, 0.048), accentMat);
  backBow.position.set(0, 0.045, -0.138);
  addChromaticOutline(backBow, accentHex, 'cloth', isGhost, 0.78);
  hips.add(backBow);

  // Seamless flowing articulated horse tail
  const tailRoot = new THREE.Group();
  tailRoot.position.set(0, 0.032, -0.155);
  const tailSegs = createFlowingChain(
    tailRoot,
    hairMat,
    hairHex,
    'hair',
    [0.056, 0.084, 0.078, 0.052, 0.012],
    [0.14, 0.2, 0.21, 0.18],
    [0.16, 0.06, -0.04, -0.08],
    isGhost,
    0.92,
    1.18,
  );
  hips.add(tailRoot);

  // Upper Torso / Tailored Racing Silks Jacket (graceful waist-to-shoulder taper!)
  const chest = new THREE.Group();
  chest.position.y = 0.085;
  hips.add(chest);

  const torsoGeo = makeSculptedLathe(
    [
      [0.105, 0.0],
      [0.118, 0.09],
      [0.142, 0.2],
      [0.152, 0.29],
      [0.136, 0.355],
      [0.052, 0.375],
    ],
    16,
    1.08,
    0.82,
  );
  const torso = new THREE.Mesh(torsoGeo, primaryMat);
  torso.castShadow = !isGhost;
  addChromaticOutline(torso, colorHex, 'cloth', isGhost, 0.85);
  chest.add(torso);

  // Tapered white sailor racing collar
  const collarGeo = makeSculptedLathe(
    [
      [0.172, 0.285],
      [0.164, 0.325],
      [0.138, 0.368],
      [0.068, 0.372],
    ],
    18,
    1.12,
    0.88,
  );
  const sailorCollar = new THREE.Mesh(collarGeo, whiteMat);
  addChromaticOutline(sailorCollar, 0xffffff, 'cloth', isGhost, 0.72);
  chest.add(sailorCollar);

  const collarTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.164, 0.011, 8, 22),
    goldMat,
  );
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.scale.set(1.12, 0.88, 1);
  collarTrim.position.y = 0.292;
  chest.add(collarTrim);

  // Cute butterfly front racing bow ribbon
  const frontRibbon = new THREE.Group();
  frontRibbon.position.set(0, 0.29, 0.148);
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), goldMat);
  const bowWingL = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.08, 8), accentMat);
  bowWingL.rotation.z = -Math.PI * 0.5;
  bowWingL.position.x = -0.04;
  bowWingL.scale.set(1, 1, 0.42);
  const bowWingR = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.08, 8), accentMat);
  bowWingR.rotation.z = Math.PI * 0.5;
  bowWingR.position.x = 0.04;
  bowWingR.scale.set(1, 1, 0.42);
  frontRibbon.add(bowKnot, bowWingL, bowWingR);
  chest.add(frontRibbon);

  // Crisp 512x512 back racing bib plate (3rd-person focal point!)
  const bibMesh = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.155, 0.014), bibMat);
  bibMesh.position.set(0, 0.175, -0.132);
  chest.add(bibMesh);

  // Flowing twin back ribbons attached behind sailor collar
  const ribbonKnot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), accentMat);
  ribbonKnot.position.set(0, 0.325, -0.146);
  chest.add(ribbonKnot);

  const ribbonRootL = new THREE.Group();
  ribbonRootL.position.set(-0.042, 0.315, -0.15);
  ribbonRootL.rotation.z = -0.18;
  const ribbonLeft = createFlowingChain(
    ribbonRootL,
    accentMat,
    accentHex,
    'cloth',
    [0.028, 0.026, 0.022],
    [0.16, 0.19, 0.17],
    [0.32, 0.16, 0.08],
    isGhost,
    1.15,
    0.24,
  );
  chest.add(ribbonRootL);

  const ribbonRootR = new THREE.Group();
  ribbonRootR.position.set(0.042, 0.315, -0.15);
  ribbonRootR.rotation.z = 0.18;
  const ribbonRight = createFlowingChain(
    ribbonRootR,
    primaryMat,
    colorHex,
    'cloth',
    [0.028, 0.026, 0.022],
    [0.18, 0.2, 0.18],
    [0.3, 0.18, 0.08],
    isGhost,
    1.15,
    0.24,
  );
  chest.add(ribbonRootR);

  // Graceful slim neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.09, 12), skinMat);
  neck.position.y = 0.395;
  addChromaticOutline(neck, 0xffe8d8, 'skin', isGhost, 0.65);
  chest.add(neck);

  // Head group (5.8-head refined anime proportion!)
  const head = new THREE.Group();
  head.position.y = 0.435;
  chest.add(head);

  const headTarget = new THREE.Object3D();
  headTarget.position.set(0, 0.31, 0);
  head.add(headTarget);

  // Rotate sphere -PI/2 around Y so texture u=0.5 faces straight +Z forward!
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.145, 26, 22), faceMat);
  headMesh.position.y = 0.132;
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.scale.set(0.98, 1.0, 0.96);
  headMesh.castShadow = !isGhost;
  addChromaticOutline(headMesh, 0xffe8d8, 'face', isGhost, 0.9);
  head.add(headMesh);

  // Dynamic 3D facial expression overlays (eyebrows, eyelids for blink/bonk, mouth)
  const browMat = createAnimeMToonMaterial(0x3a2436, 'hair', { transparent, opacity });
  const browGeo = new THREE.BoxGeometry(0.034, 0.005, 0.004);
  const browL = new THREE.Mesh(browGeo, browMat);
  browL.position.set(-0.04, 0.168, 0.133);
  const browR = new THREE.Mesh(browGeo, browMat);
  browR.position.set(0.04, 0.168, 0.133);

  const lidGeo = new THREE.BoxGeometry(0.048, 0.003, 0.006);
  const lidL = new THREE.Mesh(lidGeo, skinMat);
  lidL.position.set(-0.04, 0.135, 0.14);
  lidL.scale.y = 0.01;
  const lidR = new THREE.Mesh(lidGeo, skinMat);
  lidR.position.set(0.04, 0.135, 0.14);
  lidR.scale.y = 0.01;

  // Dynamic open-mouth cavity shown during panting/shouting/finish (smile line is crisp on face atlas!)
  const mouthMat = createAnimeMToonMaterial(0xd96272, 'skin', { transparent, opacity });
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), mouthMat);
  mouth.position.set(0, 0.088, 0.131);
  mouth.scale.set(0.95, 0.01, 0.45);
  head.add(browL, browR, lidL, lidR, mouth);

  // Full seamless anime hair shell with textured vertical strands + Angel Ring!
  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.156, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.68),
    hairMat,
  );
  hairBack.position.set(0, 0.142, -0.016);
  hairBack.rotation.x = -0.82;
  hairBack.scale.set(1.03, 1.03, 1.08);
  addChromaticOutline(hairBack, hairHex, 'hair', isGhost, 0.9);
  head.add(hairBack);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.159, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
    hairMat,
  );
  hairCrown.position.set(0, 0.146, 0.0);
  addChromaticOutline(hairCrown, hairHex, 'hair', isGhost, 0.85);
  head.add(hairCrown);

  // Layered sculpted bangs framing the sparkling jewel eyes
  for (const [bx, bz, rotZ, rotX, len] of [
    [-0.072, 0.125, 0.2, -0.24, 0.132],
    [-0.028, 0.136, 0.07, -0.28, 0.115],
    [0.024, 0.136, -0.06, -0.28, 0.118],
    [0.07, 0.125, -0.2, -0.24, 0.134],
  ] as const) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.038, len, 10), hairMat);
    bang.position.set(bx, 0.188, bz);
    bang.rotation.set(Math.PI + rotX, 0, rotZ);
    bang.scale.set(1.06, 1, 0.42);
    head.add(bang);
  }
  for (const side of [-1, 1]) {
    const sideLock = new THREE.Mesh(
      makeSculptedLathe(
        [
          [0.036, 0.0],
          [0.04, -0.08],
          [0.028, -0.17],
          [0.006, -0.24],
        ],
        10,
        0.78,
        0.55,
      ),
      hairMat,
    );
    sideLock.position.set(side * 0.136, 0.155, 0.048);
    sideLock.rotation.set(0.08, 0, side * 0.1);
    addChromaticOutline(sideLock, hairHex, 'hair', isGhost, 0.72);
    head.add(sideLock);
  }

  // Sculpted Horse Ears
  const earLeft = makeSculptedEar(-1, hairMat, innerEarMat, accentMat, hairHex, isGhost);
  const earRight = makeSculptedEar(1, hairMat, innerEarMat, accentMat, hairHex, isGhost);
  head.add(earLeft, earRight);

  // Flowing articulated ponytail
  const ponytailRoot = new THREE.Group();
  ponytailRoot.position.set(0, 0.182, -0.148);
  const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.017, 8, 16), accentMat);
  hairTie.rotation.x = Math.PI * 0.15;
  addChromaticOutline(hairTie, accentHex, 'cloth', isGhost, 0.78);
  ponytailRoot.add(hairTie);

  const ponytailSegs = createFlowingChain(
    ponytailRoot,
    hairMat,
    hairHex,
    'hair',
    [0.056, 0.082, 0.072, 0.044, 0.01],
    [0.14, 0.2, 0.21, 0.17],
    [0.14, 0.06, -0.04, -0.08],
    isGhost,
    0.96,
    1.12,
  );
  head.add(ponytailRoot);

  // Sculpted Arms (graceful puff sleeve -> tapered bare arm -> wristband -> athletic glove)
  const makeArm = (side: -1 | 1): { upper: THREE.Group; lower: THREE.Group } => {
    const upper = new THREE.Group();
    upper.position.set(side * 0.18, 0.305, 0);

    const shoulderPuff = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), primaryMat);
    addChromaticOutline(shoulderPuff, colorHex, 'cloth', isGhost, 0.78);
    upper.add(shoulderPuff);

    const upperArmGeo = makeSculptedLathe(
      [
        [0.036, 0.0],
        [0.038, -0.09],
        [0.033, -0.18],
        [0.03, -0.235],
      ],
      12,
    );
    const upperArm = new THREE.Mesh(upperArmGeo, skinMat);
    addChromaticOutline(upperArm, 0xffe8d8, 'skin', isGhost, 0.78);
    upper.add(upperArm);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.049, 0.044, 0.11, 12),
      primaryMat,
    );
    sleeve.position.y = -0.045;
    addChromaticOutline(sleeve, colorHex, 'cloth', isGhost, 0.78);
    upper.add(sleeve);

    const sleeveTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.045, 0.008, 6, 14),
      whiteMat,
    );
    sleeveTrim.rotation.x = Math.PI / 2;
    sleeveTrim.position.y = -0.098;
    upper.add(sleeveTrim);

    const lower = new THREE.Group();
    lower.position.y = -0.235;

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), skinMat);
    lower.add(elbow);

    const foreGeo = makeSculptedLathe(
      [
        [0.032, 0.0],
        [0.035, -0.06],
        [0.026, -0.16],
        [0.022, -0.205],
      ],
      12,
    );
    const foreMesh = new THREE.Mesh(foreGeo, skinMat);
    addChromaticOutline(foreMesh, 0xffe8d8, 'skin', isGhost, 0.78);
    lower.add(foreMesh);

    const wristBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.032, 0.045, 12),
      accentMat,
    );
    wristBand.position.y = -0.175;
    lower.add(wristBand);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), whiteMat);
    glove.position.y = -0.215;
    glove.scale.set(0.88, 1.12, 0.8);
    addChromaticOutline(glove, 0xffffff, 'cloth', isGhost, 0.75);
    lower.add(glove);

    upper.add(lower);
    chest.add(upper);
    return { upper, lower };
  };
  const armLPair = makeArm(-1);
  const armRPair = makeArm(1);

  // Sculpted Athletic Legs (curved quad/hamstring thigh -> knee -> calf -> ankle -> spike shoe!)
  const makeLeg = (
    side: -1 | 1,
  ): { thigh: THREE.Group; shin: THREE.Group; foot: THREE.Group; toe: THREE.Object3D } => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.088, -0.015, 0);

    const thighGeo = makeSculptedLathe(
      [
        [0.072, 0.0],
        [0.076, -0.09],
        [0.066, -0.22],
        [0.052, -0.34],
        [0.046, -LEG_THIGH_LEN],
      ],
      14,
      0.96,
      1.06,
    );
    const thighMesh = new THREE.Mesh(thighGeo, skinMat);
    thighMesh.castShadow = !isGhost;
    addChromaticOutline(thighMesh, 0xffe8d8, 'skin', isGhost, 0.85);
    thigh.add(thighMesh);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), skinMat);
    kneeCap.position.y = -LEG_THIGH_LEN;
    thigh.add(kneeCap);

    const shin = new THREE.Group();
    shin.position.y = -LEG_THIGH_LEN;

    // Upper knee/calf bare skin strip peeking above racing sock
    const upperCalfGeo = makeSculptedLathe(
      [
        [0.046, 0.0],
        [0.05, -0.06],
        [0.048, -0.095],
      ],
      14,
    );
    const upperCalf = new THREE.Mesh(upperCalfGeo, skinMat);
    addChromaticOutline(upperCalf, 0xffe8d8, 'skin', isGhost, 0.72);
    shin.add(upperCalf);

    // Sculpted calf gastrocnemius curve tapering sharply to athletic ankle!
    const sockGeo = makeSculptedLathe(
      [
        [0.049, -0.088],
        [0.054, -0.145],
        [0.048, -0.24],
        [0.036, -0.34],
        [0.034, -LEG_SHIN_LEN],
      ],
      14,
      0.96,
      1.06,
    );
    const sock = new THREE.Mesh(sockGeo, sockMat);
    sock.castShadow = !isGhost;
    addChromaticOutline(sock, sockHex, 'cloth', isGhost, 0.82);
    shin.add(sock);

    const sockBand1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.049, 0.009, 6, 16),
      accentMat,
    );
    sockBand1.rotation.x = Math.PI / 2;
    sockBand1.position.y = -0.095;
    shin.add(sockBand1);

    const sockBand2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.051, 0.007, 6, 16),
      whiteMat,
    );
    sockBand2.rotation.x = Math.PI / 2;
    sockBand2.position.y = -0.122;
    shin.add(sockBand2);

    // Athletic running shoe with high-contrast textured outsole & metallic spike studs!
    const foot = new THREE.Group();
    foot.position.y = -LEG_SHIN_LEN;

    const shoeUpper = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.045, 0.125, 8, 12),
      shoeMat,
    );
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.position.set(0, -0.012, 0.055);
    shoeUpper.scale.set(0.95, 1.0, 0.72);
    shoeUpper.castShadow = !isGhost;
    addChromaticOutline(shoeUpper, accentHex, 'cloth', isGhost, 0.8);
    foot.add(shoeUpper);

    // Crisp side racing stripe
    const shoeStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.094, 0.018, 0.095),
      primaryMat,
    );
    shoeStripe.position.set(0, -0.014, 0.052);
    foot.add(shoeStripe);

    // High-contrast white midsole
    const shoeMidsole = new THREE.Mesh(
      new THREE.BoxGeometry(0.098, 0.02, 0.228),
      whiteMat,
    );
    shoeMidsole.position.set(0, -0.036, 0.055);
    foot.add(shoeMidsole);

    // Textured contrasting outsole with bright metallic spike glints facing DOWN (-Y)
    const outsole = new THREE.Mesh(
      new THREE.PlaneGeometry(0.096, 0.222),
      soleMat,
    );
    outsole.rotation.x = Math.PI / 2;
    outsole.position.set(0, -FOOT_SOLE_HEIGHT, 0.055);
    foot.add(outsole);

    // Physical metallic forefoot spike studs that catch backlight when kicking up!
    const studGeo = new THREE.ConeGeometry(0.008, 0.018, 6);
    for (const [sx, sz] of [
      [-0.026, 0.12],
      [0.026, 0.12],
      [0, 0.145],
      [-0.028, 0.075],
      [0.028, 0.075],
    ] as const) {
      const stud = new THREE.Mesh(studGeo, goldMat);
      stud.rotation.x = Math.PI;
      stud.position.set(sx, -FOOT_SOLE_HEIGHT - 0.007, sz);
      foot.add(stud);
    }

    // Exact toe-bone tracking node for VFX/sound sync & foot-slide verification
    const toe = new THREE.Object3D();
    toe.position.set(0, -FOOT_SOLE_HEIGHT, 0.14);
    foot.add(toe);

    shin.add(foot);
    thigh.add(shin);
    hips.add(thigh);
    return { thigh, shin, foot, toe };
  };
  const legLPair = makeLeg(-1);
  const legRPair = makeLeg(1);

  // Sleek swept-backward wind-streak speed aura (NO awkward waist hula hoops!)
  const auraGroup = new THREE.Group();
  auraGroup.position.set(0, 0.9, -0.35);
  root.add(auraGroup);

  const auraStreaks: THREE.Mesh[] = [];
  const streakGeo = new THREE.PlaneGeometry(0.06, 1.55);
  streakGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x38bdf8 : 0xfef08a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const streak = new THREE.Mesh(streakGeo, mat);
    streak.position.set(Math.cos(ang) * 0.62, Math.sin(ang) * 0.56, -0.55 - (i % 3) * 0.3);
    auraGroup.add(streak);
    auraStreaks.push(streak);
  }

  // Subtle translucent ground ring for drafting / corner lean
  const draftRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.63, 32),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  draftRing.rotation.x = -Math.PI / 2;
  draftRing.position.y = 0.032;
  root.add(draftRing);

  return {
    root,
    bodyPivot,
    hips,
    chest,
    head,
    headTarget,
    faceExpr: { browL, browR, lidL, lidR, mouth },
    earLeft,
    earRight,
    ponytailRoot,
    ponytailSegs,
    tailRoot,
    tailSegs,
    ribbonLeft,
    ribbonRight,
    skirtPanels,
    armL: armLPair.upper,
    armR: armRPair.upper,
    foreArmL: armLPair.lower,
    foreArmR: armRPair.lower,
    legL: legLPair.thigh,
    legR: legRPair.thigh,
    shinL: legLPair.shin,
    shinR: legRPair.shin,
    footL: legLPair.foot,
    footR: legRPair.foot,
    toeL: legLPair.toe,
    toeR: legRPair.toe,
    auraGroup,
    auraStreaks,
    draftRing,
    contactShadow,
    hairSpringAngle: 0,
    hairSpringVel: 0,
    tailSpringYaw: 0,
    tailSpringYawVel: 0,
    skirtMaxDeflectionDeg: 0,
    vrm: null,
    ownedTextures,
    pose: createComputedGaitPose(),
    expr: createExpressionState(),
    wind: { windStrength: 0, turbulenceX: 0, turbulenceY: 0 },
    metrics: {
      torsoPitchDeg: 0,
      cornerRollDeg: 0,
      headPitchDeg: 0,
      headRollDeg: 0,
      headYawDeg: 0,
      hipHeightM: BASE_HIP_Y,
      footSlideErrorCm: 0,
      flightRatio: 0,
      isFlight: false,
      springWindStrength: 0,
      contactShadowScale: 1,
      contactShadowOpacity: 0.56,
      toeLWorld: { x: 0, y: 0, z: 0 },
      toeRWorld: { x: 0, y: 0, z: 0 },
    },
  };
};

export interface RunnerViewPool {
  updateAll(
    runners: readonly RunnerSnapshot[],
    dt: number,
    elapsedSec: number,
    poseOverride?: DebugPoseOverride | null,
  ): void;
  updateGhost(pos: Vec3 | null, headingYaw: number, stridePhase: number): void;
  getFootWorldPos(runnerId: string, foot: 'left' | 'right', out: THREE.Vector3): boolean;
  getPlayerVisualMetrics(runnerId: string): RunnerVisualMetrics | null;
  getRunnerBounds(
    runnerId: string,
    footOut: THREE.Vector3,
    headOut: THREE.Vector3,
  ): boolean;
  loadCustomVrm(url: string): Promise<boolean>;
  dispose(): void;
}

export const createRunnerViewPool = (scene: THREE.Scene): RunnerViewPool => {
  const rigs = new Map<string, ArticulatedRig>();
  const ghostRig = buildArticulatedRig(0xe0f2fe, 0x38bdf8, 0, true);
  ghostRig.root.visible = false;
  scene.add(ghostRig.root);

  // Pre-allocated scratch vectors & quaternions (ZERO hot-loop allocations!)
  const scratchToeL = new THREE.Vector3();
  const scratchToeR = new THREE.Vector3();
  const scratchGroundUp = new THREE.Vector3();
  const scratchWorldUp = new THREE.Vector3(0, 1, 0);
  const scratchShadowQuat = new THREE.Quaternion();
  const scratchFlatRot = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(1, 0, 0),
    -Math.PI / 2,
  );
  const scratchThighDirL = new THREE.Vector3();
  const scratchThighDirR = new THREE.Vector3();
  const skirtRawPushes = new Float32Array(16);

  const getOrCreate = (r: RunnerSnapshot, index: number): ArticulatedRig => {
    const existing = rigs.get(r.id);
    if (existing) return existing;
    const bib = r.isPlayer ? 1 : index + 1;
    const rig = buildArticulatedRig(r.colorHex, r.accentHex, bib, false);
    scene.add(rig.root);
    rigs.set(r.id, rig);
    return rig;
  };

  const applyRigPoseAndPhysics = (
    rig: ArticulatedRig,
    speed: number,
    phase01: number,
    leanAngle: number,
    slope: number,
    staminaRatio: number,
    modeTag: RunnerSnapshot['locomotion']['tag'],
    aeroTag: RunnerSnapshot['aero']['tag'],
    cornerSide: -1 | 1,
    isFinished: boolean,
    upX: number,
    upY: number,
    upZ: number,
    dt: number,
    elapsedSec: number,
    runnerOffset: number,
    snapPhysics: boolean,
  ): void => {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const pose = rig.pose;
    const expr = rig.expr;
    const wind = rig.wind;

    // 1. Solve phase-synchronized biomechanics + additive procedural layers
    solveGaitPose(
      speed,
      phase01,
      leanAngle,
      slope,
      staminaRatio,
      modeTag,
      cornerSide,
      elapsedSec,
      runnerOffset,
      pose,
    );

    const isIdle = speed < 0.45;
    const isBonk = modeTag === 'bonk';
    const isZone = modeTag === 'zone';
    const isSpurt = modeTag === 'last_spurt' || isZone;

  // 2. Apply skeletal rotations — rotate bodyPivot AROUND THE HIPS JOINT (world Y = hipHeight!)
    // so pitching forward 35° NEVER swings the feet downward through the asphalt!
    rig.bodyPivot.position.y = pose.hipHeight;
    rig.bodyPivot.rotation.set(pose.bodyForwardPitch, 0, pose.bodyRoll);

    rig.hips.position.y = 0;
    rig.hips.rotation.set(0, pose.hipsTwistY, 0);

    rig.chest.position.y = 0.085 + pose.shoulderHeave;
    rig.chest.rotation.set(pose.chestPitch, pose.chestTwistY, 0);

    rig.head.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);

    rig.legL.rotation.set(pose.legLPitch, 0, pose.legLRoll);
    rig.legR.rotation.set(pose.legRPitch, 0, pose.legRRoll);
    rig.shinL.rotation.set(pose.shinLPitch, 0, 0);
    rig.shinR.rotation.set(pose.shinRPitch, 0, 0);
    rig.footL.rotation.set(pose.footLPitch, 0, 0);
    rig.footR.rotation.set(pose.footRPitch, 0, 0);

    rig.armL.rotation.set(pose.armLPitch, 0, pose.armLRoll);
    rig.armR.rotation.set(pose.armRPitch, 0, pose.armRRoll);
    rig.foreArmL.rotation.set(pose.foreArmLPitch, 0, 0);
    rig.foreArmR.rotation.set(pose.foreArmRPitch, 0, 0);

    // 3. Analytical Thigh/Hips Capsule Collider -> Smooth Neighbor-Coupled Skirt Panel Push-Out (0% clipping!)
    scratchThighDirL.set(
      Math.sin(pose.legLRoll) * 0.9,
      -Math.cos(pose.legLPitch),
      -Math.sin(pose.legLPitch),
    );
    scratchThighDirR.set(
      Math.sin(pose.legRRoll) * 0.9,
      -Math.cos(pose.legRPitch),
      -Math.sin(pose.legRPitch),
    );

    const panelCount = rig.skirtPanels.length;
    for (let i = 0; i < panelCount; i++) {
      const sp = rig.skirtPanels[i]!;
      const dotL = sp.dirX * scratchThighDirL.x + sp.dirZ * scratchThighDirL.z;
      const dotR = sp.dirX * scratchThighDirR.x + sp.dirZ * scratchThighDirR.z;
      skirtRawPushes[i] = Math.max(0, dotL, dotR);
    }

    let maxDeflDeg = 0;
    for (let i = 0; i < panelCount; i++) {
      const sp = rig.skirtPanels[i]!;
      const prev = skirtRawPushes[(i + panelCount - 1) % panelCount] ?? 0;
      const next = skirtRawPushes[(i + 1) % panelCount] ?? 0;
      const coupled = Math.max(skirtRawPushes[i] ?? 0, Math.max(prev, next) * 0.58);
      const backLift = Math.max(0, -sp.dirZ) * clamp(speed / 22, 0, 1) * 0.22;
      const neededFlare = sp.baseFlare + coupled * 0.56 + backLift;
      sp.pivot.rotation.x = -neededFlare;
      const defl = (neededFlare - sp.baseFlare) * RAD2DEG;
      if (defl > maxDeflDeg) maxDeflDeg = defl;
    }
    rig.skirtMaxDeflectionDeg = maxDeflDeg;

    // 4. Dynamic SpringBone Wind + High-Frequency Turbulence (spec §4.1!)
    computeSpringWind(speed, elapsedSec, runnerOffset, wind);
    const targetLift = isIdle
      ? 0.14
      : clamp(0.28 + (wind.windStrength / 5.0) * 1.15 + (isSpurt ? 0.16 : 0), 0.14, 1.48);

    if (snapPhysics) {
      rig.hairSpringAngle = targetLift;
      rig.hairSpringVel = 0;
      rig.tailSpringYaw = clamp(-leanAngle * 1.1, -0.45, 0.45);
      rig.tailSpringYawVel = 0;
    } else {
      const hairForce = (targetLift - rig.hairSpringAngle) * 44 - rig.hairSpringVel * 7.2;
      rig.hairSpringVel += hairForce * safeDt;
      rig.hairSpringAngle += rig.hairSpringVel * safeDt;

      const targetTailYaw = clamp(-leanAngle * 1.1, -0.45, 0.45);
      const tailForce = (targetTailYaw - rig.tailSpringYaw) * 32 - rig.tailSpringYawVel * 5.6;
      rig.tailSpringYawVel += tailForce * safeDt;
      rig.tailSpringYaw += rig.tailSpringYawVel * safeDt;
    }

    const flutterAmp = isIdle ? 0.025 : 0.055 + (wind.windStrength / 5.0) * 0.095;
    // Subtract bodyForwardPitch and headPitch so high-speed hair streams HORIZONTALLY behind!
    const worldHorizComp = -(pose.bodyForwardPitch + pose.headPitch) * 0.65;
    const liftAngle = clamp(
      rig.hairSpringAngle + worldHorizComp + wind.turbulenceY * flutterAmp * 0.35,
      0.16,
      1.52,
    );

    rig.ponytailRoot.rotation.set(
      liftAngle,
      wind.turbulenceX * 0.065,
      0,
    );
    for (let i = 0; i < rig.ponytailSegs.length; i++) {
      const seg = rig.ponytailSegs[i]!;
      const horizFlatten = clamp(wind.windStrength / 3.6, 0, 1);
      seg.pivot.rotation.x =
        seg.basePitch * (1 - horizFlatten * 0.85) +
        wind.turbulenceY * flutterAmp * (0.4 + i * 0.32);
    }

    const tailLift = clamp(
      0.22 + rig.hairSpringAngle * 0.92 - pose.bodyForwardPitch * 0.4,
      0.22,
      1.48,
    );
    rig.tailRoot.rotation.set(
      tailLift,
      rig.tailSpringYaw + wind.turbulenceX * 0.08,
      0,
    );
    for (let i = 0; i < rig.tailSegs.length; i++) {
      const seg = rig.tailSegs[i]!;
      const horizFlatten = clamp(wind.windStrength / 3.6, 0, 1);
      seg.pivot.rotation.x =
        seg.basePitch * (1 - horizFlatten * 0.85) +
        wind.turbulenceX * flutterAmp * (0.35 + i * 0.28);
    }

    for (let i = 0; i < rig.ribbonLeft.length; i++) {
      const seg = rig.ribbonLeft[i]!;
      seg.pivot.rotation.x =
        i === 0
          ? clamp(0.18 + rig.hairSpringAngle * 0.95, 0.2, 1.5) + wind.turbulenceY * flutterAmp * 0.4
          : wind.turbulenceX * flutterAmp * (0.65 + i * 0.35);
    }
    for (let i = 0; i < rig.ribbonRight.length; i++) {
      const seg = rig.ribbonRight[i]!;
      seg.pivot.rotation.x =
        i === 0
          ? clamp(0.2 + rig.hairSpringAngle * 0.98, 0.22, 1.52) - wind.turbulenceY * flutterAmp * 0.35
          : -wind.turbulenceX * flutterAmp * (0.65 + i * 0.35);
    }

    // 5. Expressive Horse Ears (spec §4.1: perked -> laid back -35° at Zone/Spurt -> drooped on Bonk!)
    const earPitch = isBonk
      ? 0.56
      : isSpurt
        ? -0.61 // -35 degrees aerodynamic lay-back!
        : isIdle
          ? -0.1
          : -0.22 - clamp(speed / 24, 0, 1) * 0.2;
    const earSplay = isBonk ? 0.55 : 0.2;
    rig.earLeft.rotation.set(
      earPitch + wind.turbulenceY * 0.03,
      0.18,
      earSplay,
    );
    rig.earRight.rotation.set(
      earPitch - wind.turbulenceX * 0.03,
      -0.18,
      -earSplay,
    );

    // 6. Facial Expression BlendShapes + Natural Blink (spec §4.2)
    solveExpressionState(
      modeTag,
      aeroTag,
      isFinished,
      phase01 * Math.PI * 2,
      elapsedSec,
      runnerOffset,
      expr,
    );
    rig.faceExpr.browL.position.y = 0.168 + expr.browHeight;
    rig.faceExpr.browR.position.y = 0.168 + expr.browHeight;
    rig.faceExpr.browL.rotation.z = -expr.browAngle;
    rig.faceExpr.browR.rotation.z = expr.browAngle;

    const blinkScale = Math.max(0.01, expr.blink * 10.5);
    rig.faceExpr.lidL.scale.y = blinkScale;
    rig.faceExpr.lidR.scale.y = blinkScale;

    // Show open mouth cavity cleanly only on battle-cry / bonk / panting states
    const openFactor = expr.mouthOpen > 0.22 ? (expr.mouthOpen - 0.22) * 1.6 : 0;
    rig.faceExpr.mouth.visible = openFactor > 0.05;
    rig.faceExpr.mouth.scale.set(0.85 + openFactor * 0.5, 0.1 + openFactor * 1.15, 0.45);
    rig.faceExpr.mouth.rotation.z = 0;

    // 7. Ground-Normal-Aligned Soft Contact Shadow reacting to hipHeight (spec §4.3!)
    const shadowHeightOffset = Math.max(0, pose.hipHeight - (BASE_HIP_Y - 0.06));
    const shadowScale = clamp(1.0 - shadowHeightOffset * 1.35, 0.68, 1.05);
    const shadowOpacity =
      rig.root === ghostRig.root
        ? 0
        : clamp(0.6 - shadowHeightOffset * 1.45, 0.24, 0.62);
    rig.contactShadow.scale.set(shadowScale, shadowScale, 1);
    const shMat = rig.contactShadow.material as THREE.MeshBasicMaterial;
    shMat.opacity = shadowOpacity;
    scratchGroundUp.set(upX, upY, upZ).normalize();
    scratchShadowQuat.setFromUnitVectors(scratchWorldUp, scratchGroundUp);
    rig.contactShadow.quaternion.copy(scratchShadowQuat).multiply(scratchFlatRot);

    // 8. Sleek wind-streak speed aura (swept backward, NEVER slices torso!)
    const showAura = isZone || aeroTag === 'slingshot_burst' || modeTag === 'last_spurt';
    for (let i = 0; i < rig.auraStreaks.length; i++) {
      const s = rig.auraStreaks[i]!;
      const mat = s.material as THREE.MeshBasicMaterial;
      if (!showAura) {
        mat.opacity = 0;
      } else {
        const isZoneCol = isZone ? 0x38bdf8 : modeTag === 'last_spurt' ? 0xf97316 : 0xfef08a;
        mat.color.setHex(i % 2 === 0 ? isZoneCol : 0xfef08a);
        const pulse = 0.45 + 0.55 * Math.sin(elapsedSec * 16 + i * 1.4);
        mat.opacity = (isZone ? 0.58 : 0.36) * pulse;
        s.position.z = -0.75 - ((elapsedSec * 6.5 + i * 0.45) % 1.4);
      }
    }

    // Subtle ground ring for drafting / corner lean
    const ringMat = rig.draftRing.material as THREE.MeshBasicMaterial;
    if (aeroTag === 'drafting') {
      ringMat.color.setHex(0x38bdf8);
      ringMat.opacity = 0.48 + Math.sin(elapsedSec * 12) * 0.14;
    } else if (modeTag === 'corner_lean') {
      ringMat.color.setHex(0xfacc15);
      ringMat.opacity = 0.44;
    } else {
      ringMat.opacity = 0;
    }

    // Update exact world-space toe matrices and enforce ZERO ground penetration!
    rig.root.updateMatrixWorld(true);
    rig.toeL.getWorldPosition(scratchToeL);
    rig.toeR.getWorldPosition(scratchToeR);
    const groundY = rig.root.position.y;
    const minToeRelY = Math.min(scratchToeL.y - groundY, scratchToeR.y - groundY);
    if (minToeRelY < 0.008) {
      const liftY = 0.008 - minToeRelY;
      rig.bodyPivot.position.y += liftY;
      rig.root.updateMatrixWorld(true);
      rig.toeL.getWorldPosition(scratchToeL);
      rig.toeR.getWorldPosition(scratchToeR);
    }

    rig.metrics.torsoPitchDeg = pose.bodyForwardPitch * RAD2DEG;
    rig.metrics.cornerRollDeg = -pose.bodyRoll * RAD2DEG;
    rig.metrics.headPitchDeg = pose.headPitch * RAD2DEG;
    rig.metrics.headRollDeg = pose.headRoll * RAD2DEG;
    rig.metrics.headYawDeg = pose.headYaw * RAD2DEG;
    rig.metrics.hipHeightM = pose.hipHeight;
    rig.metrics.footSlideErrorCm = pose.footSlideErrorCm;
    rig.metrics.flightRatio = pose.flightRatio;
    rig.metrics.isFlight = pose.isFlight;
    rig.metrics.springWindStrength = wind.windStrength;
    rig.metrics.contactShadowScale = shadowScale;
    rig.metrics.contactShadowOpacity = shadowOpacity;
    rig.metrics.toeLWorld.x = scratchToeL.x;
    rig.metrics.toeLWorld.y = scratchToeL.y;
    rig.metrics.toeLWorld.z = scratchToeL.z;
    rig.metrics.toeRWorld.x = scratchToeR.x;
    rig.metrics.toeRWorld.y = scratchToeR.y;
    rig.metrics.toeRWorld.z = scratchToeR.z;

    // 9. Optional Real Loaded VRM Humanoid + SpringBone Wind + Expression Hook
    if (rig.vrm) {
      const hum = rig.vrm.humanoid;
      const spine = hum.getNormalizedBoneNode('spine');
      const headBone = hum.getNormalizedBoneNode('head');
      const lUpper = hum.getNormalizedBoneNode('leftUpperLeg');
      const rUpper = hum.getNormalizedBoneNode('rightUpperLeg');
      const lLower = hum.getNormalizedBoneNode('leftLowerLeg');
      const rLower = hum.getNormalizedBoneNode('rightLowerLeg');
      if (spine) spine.rotation.set(pose.bodyForwardPitch, pose.chestTwistY, pose.bodyRoll);
      if (headBone) headBone.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);
      if (lUpper) lUpper.rotation.x = pose.legLPitch;
      if (rUpper) rUpper.rotation.x = pose.legRPitch;
      if (lLower) lLower.rotation.x = pose.shinLPitch;
      if (rLower) rLower.rotation.x = pose.shinRPitch;
      applyWindToVrmSpringBones(rig.vrm, 0, 0.12, -1, wind);
      applyExpressionToVrm(rig.vrm, expr);
      rig.vrm.update(safeDt);
    }
  };

  return {
    updateAll(runners, dt, elapsedSec, poseOverride = null) {
      const soloShot = poseOverride?.soloShot === true;
      for (let i = 0; i < runners.length; i++) {
        const r = runners[i]!;
        const rig = getOrCreate(r, i);
        rig.root.visible = !(soloShot && !r.isPlayer);
        rig.root.position.set(r.worldPos.x, r.worldPos.y, r.worldPos.z);
        rig.root.rotation.set(0, r.headingYaw as number, 0);

        const isOverridden = r.isPlayer && poseOverride !== null;
        const speed = isOverridden && poseOverride.speedMps !== undefined
          ? poseOverride.speedMps
          : (r.speed as number);
        const phase01 = isOverridden && poseOverride.phase01 !== undefined
          ? poseOverride.phase01
          : (((r.stridePhase as number) / (Math.PI * 2)) % 1 + 1) % 1;
        const modeTag = isOverridden && poseOverride.mode !== undefined
          ? poseOverride.mode
          : r.locomotion.tag;
        const aeroTag = isOverridden && poseOverride.aero !== undefined
          ? poseOverride.aero
          : r.aero.tag;
        const cornerSide: -1 | 1 = isOverridden && poseOverride.cornerSide !== undefined
          ? poseOverride.cornerSide
          : r.locomotion.tag === 'corner_lean'
            ? r.locomotion.side
            : (r.leanAngle as number) >= 0
              ? 1
              : -1;
        const leanAngle = isOverridden && poseOverride.leanAngle !== undefined
          ? poseOverride.leanAngle
          : (r.leanAngle as number);
        const slope = isOverridden && poseOverride.slope !== undefined
          ? poseOverride.slope
          : r.slope;
        const staminaRatio = isOverridden && poseOverride.staminaRatio !== undefined
          ? poseOverride.staminaRatio
          : (r.stamina as number) / Math.max(1, r.staminaMax as number);
        const isFinished = isOverridden && poseOverride.isFinished !== undefined
          ? poseOverride.isFinished
          : r.finishTick !== null;
        const effElapsed = isOverridden && poseOverride.elapsedSec !== undefined
          ? poseOverride.elapsedSec
          : elapsedSec;

        applyRigPoseAndPhysics(
          rig,
          speed,
          phase01,
          leanAngle,
          slope,
          staminaRatio,
          modeTag,
          aeroTag,
          cornerSide,
          isFinished,
          r.up.x,
          r.up.y,
          r.up.z,
          dt,
          effElapsed,
          i * 1.13,
          isOverridden,
        );
      }
    },

    updateGhost(pos, headingYaw, stridePhase) {
      if (!pos) {
        ghostRig.root.visible = false;
        return;
      }
      ghostRig.root.visible = true;
      ghostRig.root.position.set(pos.x, pos.y, pos.z);
      ghostRig.root.rotation.set(0, headingYaw, 0);
      applyRigPoseAndPhysics(
        ghostRig,
        18,
        ((stridePhase / (Math.PI * 2)) % 1 + 1) % 1,
        0,
        0,
        1,
        'cruising',
        'clean_air',
        1,
        false,
        0,
        1,
        0,
        0.016,
        0,
        0,
        false,
      );
    },

    getFootWorldPos(runnerId, foot, out) {
      const rig = rigs.get(runnerId);
      if (!rig) return false;
      const node = foot === 'left' ? rig.toeL : rig.toeR;
      node.getWorldPosition(out);
      return true;
    },

    getRunnerBounds(runnerId, footOut, headOut) {
      const rig = rigs.get(runnerId);
      if (!rig) return false;
      footOut.copy(rig.root.position);
      rig.headTarget.getWorldPosition(headOut);
      return true;
    },

    getPlayerVisualMetrics(runnerId) {
      const rig = rigs.get(runnerId);
      if (!rig) return null;
      return {
        torsoPitchDeg: rig.metrics.torsoPitchDeg,
        cornerRollDeg: rig.metrics.cornerRollDeg,
        headPitchDeg: rig.metrics.headPitchDeg,
        headRollDeg: rig.metrics.headRollDeg,
        headYawDeg: rig.metrics.headYawDeg,
        hipHeightM: rig.metrics.hipHeightM,
        footSlideErrorCm: rig.metrics.footSlideErrorCm,
        flightRatio: rig.metrics.flightRatio,
        isFlight: rig.metrics.isFlight,
        springWindStrength: rig.metrics.springWindStrength,
        activeClipWeights: {
          jog: rig.pose.clips.jog,
          run_drive: rig.pose.clips.run_drive,
          full_sprint: rig.pose.clips.full_sprint,
          playbackRate: rig.pose.clips.playbackRate,
        },
        contactShadowScale: rig.metrics.contactShadowScale,
        contactShadowOpacity: rig.metrics.contactShadowOpacity,
        expressionState: rig.expr.name,
        skirtMaxDeflectionDeg: rig.skirtMaxDeflectionDeg,
        toeLWorld: { ...rig.metrics.toeLWorld },
        toeRWorld: { ...rig.metrics.toeRWorld },
        phase01: rig.pose.phase01,
      };
    },

    async loadCustomVrm(url: string): Promise<boolean> {
      try {
        const loader = new GLTFLoader();
        loader.register((parser) => new VRMLoaderPlugin(parser));
        const gltf = await loader.loadAsync(url);
        const vrm = gltf.userData.vrm as VRM | undefined;
        if (!vrm) return false;
        VRMUtils.removeUnnecessaryVertices(gltf.scene);
        tuneLoadedVrmMToon(vrm, getSharedHairMatCap(), getSharedMetalMatCap());
        tuneLoadedVrmSpringBones(vrm);
        const playerRig = rigs.get('player');
        if (playerRig) {
          playerRig.bodyPivot.visible = false;
          vrm.scene.rotation.y = Math.PI;
          playerRig.root.add(vrm.scene);
          playerRig.vrm = vrm;
        }
        return true;
      } catch {
        return false;
      }
    },

    dispose() {
      for (const rig of rigs.values()) {
        for (const tex of rig.ownedTextures) tex.dispose();
        scene.remove(rig.root);
      }
      rigs.clear();
      for (const tex of ghostRig.ownedTextures) tex.dispose();
      scene.remove(ghostRig.root);
    },
  };
};
