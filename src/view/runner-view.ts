import type { PresentedRunner } from './run-out';
import type { AthleteCue } from './athlete-cue';
import type { Cast } from './athlete';
import { SIM_DT } from '@sim/constants';
import type { CompiledTrack } from '@sim/track-math';
import { applyEffort, zoneMotion } from './effort-motion';
import { WATER_LAYER } from './water-reflection';
import { createGhostLabel } from './ghost-label';
import { bindPonytail } from './ponytail';
import { clearSwing, plantShoe } from './plant';
import { shoeRack } from './shoes';
import * as THREE from 'three';
import { type VRM, VRMUtils } from '@pixiv/three-vrm';
import { asShoeId, SLINGSHOT_TICKS, type RunnerSnapshot, type Vec3 } from '@shared/index';
import {
  CHARACTER_ARCHETYPES,
  createAnimeHeadGeometry,
  createContinuousPleatedSkirtGeometry,
  createExpressiveHandGroup,
  createRibbonHairGeometry,
  createRunningShoeGeometry,
  createWindRibbonGeometry,
  type CharacterArchetype,
  type ContinuousSkirtMeshData,
} from './character-geometry';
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
  createSoftContactShadowTexture,
} from './mtoon-materials';
import {
  applyExpressionToVrm,
  applyWindToVrmSpringBones,
  computeSpringWind,
  createExpressionState,
  solveExpressionState,
  type ExpressionState,
  type SpringWindResult,
} from './spring-expression';
import {
  applyGaitPoseToVrm,
  BUNDLED_VRM_CAST,
  createVrmInstanceFromBuffer,
  loadBundledVrmInstance,
  loadMixamoClipIntoVrm,
  type VrmInstanceHandle,
} from './vrm-pipeline';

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
  readonly lighting?: 'sun' | 'forest' | 'coast' | 'backlight';
  readonly soloShot?: boolean;
  readonly cue?: AthleteCue;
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

interface FlowingHairPivot {
  readonly pivot: THREE.Group;
  readonly basePitch: number;
  readonly baseYaw: number;
  readonly baseRoll: number;
  readonly flutterPhase: number;
  readonly mult: number;
}

interface ArticulatedRig {
  readonly root: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly equip: ReturnType<typeof shoeRack>;
  readonly hips: THREE.Group;
  readonly chest: THREE.Group;
  readonly head: THREE.Group;
  readonly headTarget: THREE.Object3D;
  readonly faceExpr: THREE.Vector4;
  readonly earLeft: THREE.Group;
  readonly earRight: THREE.Group;
  readonly ahoge: THREE.Group;
  readonly flexHair?: ReturnType<typeof bindPonytail>;
  readonly hairPivots: readonly FlowingHairPivot[];
  readonly tailRoot: THREE.Group;
  readonly tailWisps: readonly THREE.Group[];
  readonly ribbonLeft: THREE.Group;
  readonly ribbonRight: THREE.Group;
  readonly skirtData: ContinuousSkirtMeshData;
  readonly skirtMesh: THREE.Mesh;
  readonly petticoatData: ContinuousSkirtMeshData;
  readonly petticoatMesh: THREE.Mesh;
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
  readonly contactShadow: THREE.Mesh;
  hairSpringAngle: number;
  hairSpringVel: number;
  tailSpringYaw: number;
  tailSpringYawVel: number;
  skirtMaxDeflectionDeg: number;
  vrm: VRM | null;
  vrmHandle: VrmInstanceHandle | null;
  vrmLoadStarted: boolean;
  readonly archetypeIndex: number;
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

// Shared lazily created textures & static geometry reused across all 8 runners
let sharedMetalMatCap: THREE.CanvasTexture | null = null;
let sharedHairMatCap: THREE.CanvasTexture | null = null;
let sharedShadowTex: THREE.CanvasTexture | null = null;
let sharedHeadGeo: THREE.BufferGeometry | null = null;
let sharedShoeGeo: THREE.BufferGeometry | null = null;
let sharedWindRibbonGeo: THREE.BufferGeometry | null = null;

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
const getSharedHeadGeo = (): THREE.BufferGeometry => {
  if (!sharedHeadGeo) sharedHeadGeo = createAnimeHeadGeometry();
  return sharedHeadGeo;
};
const getSharedShoeGeo = (): THREE.BufferGeometry => {
  if (!sharedShoeGeo) sharedShoeGeo = createRunningShoeGeometry();
  return sharedShoeGeo;
};
const getSharedWindRibbonGeo = (): THREE.BufferGeometry => {
  if (!sharedWindRibbonGeo) sharedWindRibbonGeo = createWindRibbonGeometry(2.15);
  return sharedWindRibbonGeo;
};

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

// Grid position fixes a runner's colour, even after a change of leader.
const HAIR_PALETTES = [
  0x273467, 0x702135, 0x924320, 0x40225d,
  0x192847, 0xc37025, 0x66798d, 0x822754,
];

/**
 * Creates a gracefully curved Uma Musume horse ear with optional cute racing ribbon bow.
 */
const makeSculptedEar = (
  side: -1 | 1,
  hairMat: THREE.Material,
  innerEarMat: THREE.Material,
  accentMat: THREE.Material,
  goldMat: THREE.Material,
  hairHex: number,
  archetype: CharacterArchetype,
  isGhost: boolean,
): THREE.Group => {
  const ear = new THREE.Group();
  ear.position.set(side * 0.084, 0.258, 0.01);
  ear.rotation.set(-0.14, side * -0.18, side * -0.2);
  ear.scale.setScalar(archetype.earScale);

  const outerGeo = makeSculptedLathe(
    [
      [0.032, 0.0],
      [0.048, 0.045],
      [0.044, 0.105],
      [0.029, 0.16],
      [0.011, 0.198],
      [0.002, 0.215],
    ],
    14,
    0.85,
    0.58,
  );
  const outer = new THREE.Mesh(outerGeo, hairMat);
  outer.castShadow = !isGhost;
  addChromaticOutline(outer, hairHex, 'hair', isGhost, 0.85);
  ear.add(outer);

  const innerGeo = makeSculptedLathe(
    [
      [0.018, 0.02],
      [0.029, 0.056],
      [0.024, 0.104],
      [0.012, 0.15],
      [0.002, 0.174],
    ],
    12,
    0.78,
    0.26,
  );
  const inner = new THREE.Mesh(innerGeo, innerEarMat);
  inner.position.set(0, 0, 0.018);
  ear.add(inner);

  if (side === 1 && archetype.hasEarBow) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.034, 0.01, 8, 16),
      accentMat,
    );
    band.rotation.x = Math.PI * 0.5;
    band.scale.set(0.92, 0.68, 1);
    band.position.y = 0.044;
    ear.add(band);

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), goldMat);
    knot.position.set(0.028, 0.05, 0.024);
    ear.add(knot);

    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.048, 8), accentMat);
      wing.position.set(0.028 + s * 0.022, 0.05 + s * 0.004, 0.022);
      wing.rotation.z = s * Math.PI * 0.52;
      wing.scale.set(1, 1, 0.45);
      ear.add(wing);
    }
  }
  return ear;
};

/**
 * Builds lush sweeping continuous anime bangs, cheek-framing sidelocks, nape hair, and ahoge!
 * Zero flat triangles, zero bald dome forehead!
 */
const addLayeredFrontAndCrownHair = (
  head: THREE.Group,
  hairMat: THREE.Material,
  hairHex: number,
  archetype: CharacterArchetype,
  goldMat: THREE.Material,
  accentMat: THREE.Material,
  isGhost: boolean,
): THREE.Group => {
  // Full rounded outer back-and-crown hair shell wrapping cleanly behind ears & down to nape
  const hairShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.158, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.72),
    hairMat,
  );
  hairShell.position.set(0, 0.146, -0.014);
  hairShell.rotation.x = -0.82;
  hairShell.scale.set(1.03, 1.04, 1.07);
  hairShell.castShadow = !isGhost;
  addChromaticOutline(hairShell, hairHex, 'hair', isGhost, 0.88);
  head.add(hairShell);

  // Rotate hairCrown pitch slightly back so the UV pole sits hidden inside back shell (no asterisk seam!)
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hairMat,
  );
  hairCrown.position.set(0, 0.15, 0.0);
  hairCrown.rotation.x = -0.45;
  addChromaticOutline(hairCrown, hairHex, 'hair', isGhost, 0.82);
  head.add(hairCrown);

  // Sweeping multi-layered curved bangs covering forehead gracefully down to upper lash line
  const bangSpecs: readonly { xOff: number; skew: number; len: number; width: number }[] = [
    { xOff: -0.092, skew: -0.012, len: 0.132, width: 0.036 },
    { xOff: -0.056, skew: 0.008, len: 0.118, width: 0.034 },
    { xOff: -0.02, skew: 0.018, len: 0.108, width: 0.032 },
    { xOff: 0.018, skew: 0.014, len: 0.105, width: 0.032 },
    { xOff: 0.056, skew: -0.01, len: 0.118, width: 0.034 },
    { xOff: 0.092, skew: -0.018, len: 0.134, width: 0.036 },
  ];
  for (let i = 0; i < bangSpecs.length; i++) {
    const b = bangSpecs[i]!;
    const pts = [
      new THREE.Vector3(b.xOff * 0.72, 0.278, 0.032),
      new THREE.Vector3(b.xOff * 0.96, 0.244, 0.122),
      new THREE.Vector3(b.xOff + b.skew * 0.6, 0.244 - b.len * 0.56, 0.152),
      new THREE.Vector3(b.xOff + b.skew, 0.244 - b.len, 0.134),
    ];
    const lockGeo = createRibbonHairGeometry(
      pts,
      (t) => b.width * (1.0 - Math.pow(t, 1.35) * 0.92),
      (t) => 0.018 * (1.0 - t * 0.72),
      14,
      8,
    );
    const lock = new THREE.Mesh(lockGeo, hairMat);
    lock.castShadow = !isGhost;
    addChromaticOutline(lock, hairHex, 'hair', isGhost, 0.65);
    head.add(lock);
  }

  // Flowing curved cheek-framing side locks draping nicely below the jawline
  for (const side of [-1, 1] as const) {
    const mainSide = [
      new THREE.Vector3(side * 0.12, 0.232, 0.03),
      new THREE.Vector3(side * 0.152, 0.145, 0.068),
      new THREE.Vector3(side * 0.142, 0.045, 0.088),
      new THREE.Vector3(side * 0.106, -0.055, 0.072),
    ];
    const sideGeo = createRibbonHairGeometry(
      mainSide,
      (t) => 0.036 * (1.0 - Math.pow(t, 1.45) * 0.88),
      (t) => 0.02 * (1.0 - t * 0.7),
      18,
      8,
    );
    const sideMesh = new THREE.Mesh(sideGeo, hairMat);
    sideMesh.castShadow = !isGhost;
    addChromaticOutline(sideMesh, hairHex, 'hair', isGhost, 0.72);
    head.add(sideMesh);

    // Secondary soft inner cheek wisp
    const innerSide = [
      new THREE.Vector3(side * 0.118, 0.205, 0.052),
      new THREE.Vector3(side * 0.132, 0.115, 0.092),
      new THREE.Vector3(side * 0.102, 0.025, 0.098),
    ];
    const innerGeo = createRibbonHairGeometry(
      innerSide,
      (t) => 0.02 * (1.0 - t * 0.9),
      (t) => 0.011 * (1.0 - t * 0.7),
      12,
      8,
    );
    head.add(new THREE.Mesh(innerGeo, hairMat));
  }

  // Signature bouncy curved ahoge hair strand at crown!
  const ahoge = new THREE.Group();
  ahoge.position.set(0.012, 0.295, 0.02);
  const ahogePts = [
    new THREE.Vector3(0, -0.01, 0),
    new THREE.Vector3(0.018, 0.055, -0.01),
    new THREE.Vector3(0.068, 0.072, -0.035),
    new THREE.Vector3(0.105, 0.038, -0.052),
  ];
  const ahogeMesh = new THREE.Mesh(
    createRibbonHairGeometry(
      ahogePts,
      (t) => 0.019 * (1 - t * 0.85),
      (t) => 0.009 * (1 - t * 0.75),
      12,
      8,
    ),
    hairMat,
  );
  addChromaticOutline(ahogeMesh, hairHex, 'hair', isGhost, 0.65);
  ahoge.add(ahogeMesh);
  head.add(ahoge);

  // Cute gold racing tiara or side hair clip accessory
  if (archetype.hasTiara) {
    const tiara = new THREE.Mesh(
      new THREE.TorusGeometry(0.142, 0.012, 8, 22, Math.PI * 0.72),
      goldMat,
    );
    tiara.position.set(0, 0.228, 0.032);
    tiara.rotation.set(0.55, 0, Math.PI * 0.14);
    head.add(tiara);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.02, 0), accentMat);
    gem.position.set(0, 0.264, 0.132);
    head.add(gem);
  } else {
    // Crisp twin diagonal racing hairpins on left side
    for (let k = 0; k < 2; k++) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.008, 0.008), k === 0 ? goldMat : accentMat);
      pin.position.set(-0.095, 0.198 + k * 0.015, 0.12);
      pin.rotation.set(0, -0.55, 0.28);
      head.add(pin);
    }
  }

  return ahoge;
};

/**
 * Builds seamless, voluminous, flowing anime hairstyles per archetype
 * using continuous tapered curved hair ribbons (ZERO bead/sausage seams!).
 */
const buildArchetypeBackHair = (
  head: THREE.Group,
  hairMat: THREE.Material,
  accentMat: THREE.Material,
  goldMat: THREE.Material,
  hairHex: number,
  archetype: CharacterArchetype,
  isGhost: boolean,
): FlowingHairPivot[] => {
  const pivots: FlowingHairPivot[] = [];

  const makeRibbonLock = (
    parent: THREE.Group,
    pts: readonly THREE.Vector3[],
    wPeak: number,
    thPeak: number,
  ): THREE.Mesh => {
    const geo = createRibbonHairGeometry(
      pts,
      (t) => {
        const swell = Math.sin(Math.pow(t, 0.72) * Math.PI);
        return Math.max(0.004, wPeak * (0.48 * (1 - t) + 0.85 * swell));
      },
      (t) => {
        const swell = Math.sin(Math.pow(t, 0.75) * Math.PI);
        return Math.max(0.003, thPeak * (0.42 * (1 - t) + 0.82 * swell));
      },
      26,
      10,
    );
    const mesh = new THREE.Mesh(geo, hairMat);
    mesh.castShadow = !isGhost;
    addChromaticOutline(mesh, hairHex, 'hair', isGhost, 0.76);
    parent.add(mesh);
    return mesh;
  };

  if (archetype.id === 'ponytail') {
    const pony = new THREE.Group();
    pony.position.set(0, 0.215, -0.142);

    // Big glossy satin ponytail bow tie
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.017, 10, 18), accentMat);
    tie.rotation.x = 0.24;
    addChromaticOutline(tie, 0xffffff, 'cloth', isGhost, 0.65);
    pony.add(tie);
    const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), goldMat);
    clasp.position.set(0, 0.028, -0.04);
    pony.add(clasp);

    // Lush unified sweeping ponytail mane (zero sky gap from BOTH rear and 90° side profile!)
    makeRibbonLock(
      pony,
      [
        new THREE.Vector3(0, 0.015, 0),
        new THREE.Vector3(0, -0.04, -0.17),
        new THREE.Vector3(0, -0.17, -0.35),
        new THREE.Vector3(0, -0.37, -0.5),
        new THREE.Vector3(0, -0.58, -0.57),
      ],
      0.126,
      0.092,
    );
    for (const s of [-1, 1] as const) {
      makeRibbonLock(
        pony,
        [
          new THREE.Vector3(s * 0.012, 0.01, -0.005),
          new THREE.Vector3(s * 0.036, -0.04, -0.165),
          new THREE.Vector3(s * 0.046, -0.17, -0.345),
          new THREE.Vector3(s * 0.034, -0.36, -0.495),
          new THREE.Vector3(s * 0.016, -0.56, -0.555),
        ],
        0.072,
        0.056,
      );
    }

    head.add(pony);
    pivots.push({ pivot: pony, basePitch: 0.08, baseYaw: 0, baseRoll: 0, flutterPhase: 0, mult: 1.0 });
  } else if (archetype.id === 'twintails') {
    for (const s of [-1, 1] as const) {
      const twin = new THREE.Group();
      twin.position.set(s * 0.135, 0.215, -0.082);

      const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), goldMat);
      twin.add(bowKnot);
      for (const b of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.072, 8), accentMat);
        wing.position.set(b * 0.032, 0.01, -0.01);
        wing.rotation.z = b * Math.PI * 0.5;
        wing.scale.set(1, 1, 0.42);
        twin.add(wing);
      }

      makeRibbonLock(
        twin,
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(s * 0.09, -0.07, -0.11),
          new THREE.Vector3(s * 0.14, -0.23, -0.24),
          new THREE.Vector3(s * 0.16, -0.44, -0.34),
          new THREE.Vector3(s * 0.1, -0.62, -0.4),
        ],
        0.068,
        0.044,
      );
      makeRibbonLock(
        twin,
        [
          new THREE.Vector3(0, -0.02, -0.02),
          new THREE.Vector3(s * 0.04, -0.14, -0.16),
          new THREE.Vector3(s * 0.06, -0.32, -0.28),
          new THREE.Vector3(s * 0.02, -0.5, -0.34),
        ],
        0.042,
        0.028,
      );

      head.add(twin);
      pivots.push({
        pivot: twin,
        basePitch: 0.06,
        baseYaw: s * -0.1,
        baseRoll: s * 0.12,
        flutterPhase: s > 0 ? 1.1 : 0.0,
        mult: 1.05,
      });
    }
  } else if (archetype.id === 'long_wave') {
    const curtain = new THREE.Group();
    curtain.position.set(0, 0.16, -0.13);
    for (let i = -2; i <= 2; i++) {
      const fx = i * 0.048;
      const sway = i * 0.018;
      makeRibbonLock(
        curtain,
        [
          new THREE.Vector3(fx * 0.8, 0.04, 0.02),
          new THREE.Vector3(fx * 1.1, -0.12, -0.08),
          new THREE.Vector3(fx * 1.35 + sway, -0.3, -0.19),
          new THREE.Vector3(fx * 1.25 - sway, -0.48, -0.26),
          new THREE.Vector3(fx * 1.05, -0.62, -0.32),
        ],
        i === 0 ? 0.072 : 0.056,
        0.036,
      );
    }
    head.add(curtain);
    pivots.push({ pivot: curtain, basePitch: 0.08, baseYaw: 0, baseRoll: 0, flutterPhase: 0.5, mult: 0.92 });
  } else {
    // bob_sidetail: energetic layered bob + sporty side ponytail!
    const bob = new THREE.Group();
    bob.position.set(0, 0.13, -0.125);
    for (let i = -1; i <= 1; i++) {
      makeRibbonLock(
        bob,
        [
          new THREE.Vector3(i * 0.055, 0.04, 0.02),
          new THREE.Vector3(i * 0.07, -0.06, -0.04),
          new THREE.Vector3(i * 0.065, -0.16, -0.09),
        ],
        0.052,
        0.03,
      );
    }
    head.add(bob);
    pivots.push({ pivot: bob, basePitch: 0.05, baseYaw: 0, baseRoll: 0, flutterPhase: 0.2, mult: 0.65 });

    const sideTail = new THREE.Group();
    sideTail.position.set(0.118, 0.185, -0.098);
    const clip = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.014, 8, 14), accentMat);
    sideTail.add(clip);
    makeRibbonLock(
      sideTail,
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.07, -0.06, -0.12),
        new THREE.Vector3(0.12, -0.18, -0.25),
        new THREE.Vector3(0.08, -0.34, -0.34),
      ],
      0.06,
      0.038,
    );
    head.add(sideTail);
    pivots.push({ pivot: sideTail, basePitch: 0.1, baseYaw: -0.12, baseRoll: 0.16, flutterPhase: 0.8, mult: 1.1 });
  }

  return pivots;
};

/**
 * Builds a lush 3-lock swept continuous horse tail (ZERO segmented bulb ridges!).
 */
const buildSweepingHorseTail = (
  tailRoot: THREE.Group,
  hairMat: THREE.Material,
  hairHex: number,
  isGhost: boolean,
): THREE.Group[] => {
  const wisps: THREE.Group[] = [];
  const specs: readonly { xOff: number; spread: number; wPeak: number; len: number }[] = [
    { xOff: 0, spread: 0, wPeak: 0.116, len: 0.68 },
    { xOff: -0.016, spread: -0.055, wPeak: 0.068, len: 0.58 },
    { xOff: 0.016, spread: 0.055, wPeak: 0.068, len: 0.58 },
  ];
  for (const sp of specs) {
    const g = new THREE.Group();
    const pts = [
      new THREE.Vector3(sp.xOff, 0.02, 0.02),
      new THREE.Vector3(sp.xOff + sp.spread * 0.45, -0.02, -0.18),
      new THREE.Vector3(sp.xOff + sp.spread, -0.18, -sp.len * 0.62),
      new THREE.Vector3(sp.xOff + sp.spread * 0.85, -0.4, -sp.len * 0.9),
      new THREE.Vector3(sp.xOff + sp.spread * 0.5, -0.58, -sp.len),
    ];
    const geo = createRibbonHairGeometry(
      pts,
      (t) => {
        const swell = Math.sin(Math.pow(t, 0.68) * Math.PI);
        return Math.max(0.004, sp.wPeak * (0.4 * (1 - t) + 0.9 * swell));
      },
      (t) => {
        const swell = Math.sin(Math.pow(t, 0.72) * Math.PI);
        return Math.max(0.004, sp.wPeak * 0.64 * (0.38 * (1 - t) + 0.86 * swell));
      },
      26,
      10,
    );
    const mesh = new THREE.Mesh(geo, hairMat);
    mesh.castShadow = !isGhost;
    addChromaticOutline(mesh, hairHex, 'hair', isGhost, 0.78);
    g.add(mesh);
    tailRoot.add(g);
    wisps.push(g);
  }
  return wisps;
};

/**
 * Exact 3D thigh-capsule-to-vertex skirt deformation (0% clipping, 0% gaps, 0% boxy cards!).
 * Transforms both thigh centerline segments (hip -> knee in hips-local space) and pushes
 * every skirt vertex smoothly outside the thigh radius + aerodynamic clearance margin.
 */
const deformContinuousSkirt = (
  data: ContinuousSkirtMeshData,
  thighEndL: THREE.Vector3,
  thighEndR: THREE.Vector3,
  speedNorm: number,
  flutterTime: number,
  radiusExtra = 0,
  isInnerLayer = false,
): number => {
  const posAttr = data.geometry.attributes.position as THREE.BufferAttribute;
  const rest = data.restPositions;
  const angles = data.radialAngles;
  const heights = data.normalizedHeights;
  const count = angles.length;
  let maxDeflRad = 0;

  // Thigh hip origins in hips-local space
  const hipLX = -0.088;
  const hipRX = 0.088;
  const hipY = -0.015;
  const capRadius = isInnerLayer ? 0.118 : 0.146;

  const pushOutsideSegment = (
    px: number,
    py: number,
    pz: number,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
  ): number => {
    const abx = bx - ax;
    const aby = by - ay;
    const abz = bz - az;
    const apx = px - ax;
    const apy = py - ay;
    const apz = pz - az;
    const abLenSq = abx * abx + aby * aby + abz * abz || 1;
    const t = Math.max(0.1, Math.min(1.15, (apx * abx + apy * aby + apz * abz) / abLenSq));
    const cx = ax + abx * t;
    const cy = ay + aby * t;
    const cz = az + abz * t;
    const dx = px - cx;
    const dy = py - cy;
    const dz = pz - cz;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < capRadius) {
      return capRadius - dist;
    }
    return 0;
  };

  for (let i = 0; i < count; i++) {
    const v = heights[i]!;
    if (v <= 0.001) continue;
    const ang = angles[i]!;
    const dirX = Math.sin(ang);
    const dirZ = Math.cos(ang);

    const rx = rest[i * 3]!;
    const ry = rest[i * 3 + 1]!;
    const rz = rest[i * 3 + 2]!;

    const pushL = pushOutsideSegment(
      rx, ry, rz, hipLX, hipY, 0, hipLX + thighEndL.x, hipY + thighEndL.y, thighEndL.z,
    );
    const pushR = pushOutsideSegment(
      rx, ry, rz, hipRX, hipY, 0, hipRX + thighEndR.x, hipY + thighEndR.y, thighEndR.z,
    );
    const capsulePush = Math.max(pushL, pushR);

    // Compute exact forward Z envelope so front skirt hem ALWAYS clears raised high knees!
    // Inner petticoat stays strictly recessed inside the outer pleated skirt!
    let extraZ = 0;
    const zClear = isInnerLayer ? 0.056 : 0.094;
    if (dirZ > 0.15) {
      if (thighEndL.z > 0.08 && Math.abs(rx - hipLX) < 0.16) {
        const kneeRatio = Math.min(1, (-ry) / Math.max(0.08, -thighEndL.y));
        const thighZAtY = thighEndL.z * kneeRatio + zClear;
        extraZ = Math.max(extraZ, thighZAtY - rz);
      }
      if (thighEndR.z > 0.08 && Math.abs(rx - hipRX) < 0.16) {
        const kneeRatio = Math.min(1, (-ry) / Math.max(0.08, -thighEndR.y));
        const thighZAtY = thighEndR.z * kneeRatio + zClear;
        extraZ = Math.max(extraZ, thighZAtY - rz);
      }
    }

    const forwardLift =
      Math.max(0, dirZ) * Math.max(0, Math.max(thighEndL.z, thighEndR.z)) * (isInnerLayer ? 0.36 : 0.44);
    const backMask = Math.max(0, -dirZ);
    const flutter = Math.sin(flutterTime * 11 + ang * 4) * (isInnerLayer ? 0.004 : 0.01) * speedNorm * v;
    const radialPush =
      capsulePush * (isInnerLayer ? 0.96 : 1.24) +
      (forwardLift + backMask * speedNorm * (isInnerLayer ? 0.068 : 0.095) + flutter) * v +
      radiusExtra * v;

    if (radialPush * 3.4 > maxDeflRad) maxDeflRad = radialPush * 3.4;
    posAttr.setXYZ(
      i,
      rx + dirX * radialPush,
      ry + Math.abs(radialPush) * (isInnerLayer ? 0.2 : 0.28) + extraZ * (isInnerLayer ? 0.24 : 0.35),
      rz + dirZ * radialPush + extraZ * Math.max(0.32, v),
    );
  }
  posAttr.needsUpdate = true;
  data.geometry.computeVertexNormals();
  return maxDeflRad * RAD2DEG;
};

const buildArticulatedRig = (
  colorHex: number,
  accentHex: number,
  bibNumber: number,
  archetypeIndex: number,
  isGhost = false,
): ArticulatedRig => {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const archetype = CHARACTER_ARCHETYPES[archetypeIndex % CHARACTER_ARCHETYPES.length]!;
  const ownedTextures: THREE.Texture[] = [];
  const opacity = isGhost ? 0.34 : 1.0;
  const transparent = isGhost;
  const metalMc = getSharedMetalMatCap();
  const hairMc = getSharedHairMatCap();

  const baseColor = new THREE.Color(colorHex);
  const hairHex = HAIR_PALETTES[archetypeIndex % HAIR_PALETTES.length]!;
  const sockHex = bibNumber === 5 || bibNumber === 7 ? 0xe3edfa : 0x202742;
  const goldHex = 0xfbbf24;

  // High-resolution procedural atlases
  const faceTex = createAnimeFaceAtlas1024(colorHex);
  const hairTex = createHairStrandAtlas1024(hairHex);
  const outfitTex = createOutfitAtlas2048(colorHex, accentHex);
  const bibTex = createCrispBibTexture(bibNumber, accentHex, colorHex);
  ownedTextures.push(faceTex, hairTex, outfitTex, bibTex);

  const primaryMat = createAnimeMToonMaterial(colorHex, 'cloth', { transparent, opacity });
  const skirtMat = createAnimeMToonMaterial(0xffffff, 'cloth', {
    map: outfitTex,
    transparent,
    opacity,
    side: THREE.DoubleSide,
  });
  const accentMat = createAnimeMToonMaterial(accentHex, 'cloth', { transparent, opacity });
  const whiteMat = createAnimeMToonMaterial(0xfdfeff, 'cloth', {
    transparent,
    opacity,
    side: THREE.DoubleSide,
  });
  const goldMat = createAnimeMToonMaterial(goldHex, 'metal', {
    matcap: metalMc,
    transparent,
    opacity,
  });
  const skinMat = createAnimeMToonMaterial(0xffe9db, 'skin', { transparent, opacity });
  const innerEarMat = createAnimeMToonMaterial(0xffb5c8, 'skin', { transparent, opacity });
  const sockMat = createAnimeMToonMaterial(sockHex, 'cloth', { transparent, opacity });
  const hairMat = createAnimeMToonMaterial(0xffffff, 'hair', {
    map: hairTex,
    shadeColor: new THREE.Color(hairHex).multiplyScalar(1.65),
    matcap: hairMc,
    angelRingColor: new THREE.Color(hairHex).lerp(new THREE.Color(0xffffff), 0.72),
    transparent,
    opacity,
    side: THREE.DoubleSide,
  });
  const faceExpr = new THREE.Vector4();
  const faceMat = createAnimeMToonMaterial(0xffffff, 'face', {
    map: faceTex,
    expression: faceExpr,
    faceNormalMix: 0.84,
    faceCenterLocal: new THREE.Vector3(0, 0.132, 0.0),
    transparent,
    opacity,
  });
  const bibMat = createAnimeMToonMaterial(0xffffff, 'cloth', {
    map: bibTex,
    transparent,
    opacity,
  });

  // Soft radial ground-normal-aligned Contact Shadow
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 1.24),
    new THREE.MeshBasicMaterial({
      map: getSharedShadowTex(),
      transparent: true,
      opacity: isGhost ? 0 : 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.024;
  root.add(contactShadow);

  // Hips / Waist group (5.8-head athletic ratio, inseam ~0.82m = 51% height!)
  const hips = new THREE.Group();
  hips.position.y = BASE_HIP_Y;
  bodyPivot.add(hips);

  const pelvisGeo = makeSculptedLathe(
    [
      [0.102, 0.11],
      [0.122, 0.05],
      [0.142, -0.02],
      [0.128, -0.09],
      [0.092, -0.12],
    ],
    16,
    1.08,
    0.88,
  );
  hips.add(new THREE.Mesh(pelvisGeo, sockMat));

  // Continuous seamless pleated racing skirt + recessed inner white lace petticoat!
  const petticoatData = createContinuousPleatedSkirtGeometry(
    20,
    0.122,
    0.102,
    0.268,
    0.242,
    archetype.skirtLength + 0.02,
  );
  const petticoatMesh = new THREE.Mesh(petticoatData.geometry, whiteMat);
  petticoatMesh.position.y = -0.008;
  hips.add(petticoatMesh);

  const skirtData = createContinuousPleatedSkirtGeometry(
    16,
    0.136,
    0.114,
    0.308,
    0.278,
    archetype.skirtLength,
  );
  const skirtMesh = new THREE.Mesh(skirtData.geometry, skirtMat);
  skirtMesh.castShadow = !isGhost;
  addChromaticOutline(skirtMesh, colorHex, 'cloth', isGhost, 0.72);
  hips.add(skirtMesh);

  // Slim tailored racing sash belt (replaces thick floating black donut!)
  const sashGeo = makeSculptedLathe(
    [
      [0.14, 0.032],
      [0.136, 0.055],
      [0.128, 0.088],
      [0.116, 0.112],
    ],
    20,
    1.09,
    0.88,
  );
  const waistSash = new THREE.Mesh(sashGeo, accentMat);
  addChromaticOutline(waistSash, accentHex, 'cloth', isGhost, 0.65);
  hips.add(waistSash);

  const beltTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.134, 0.007, 6, 22),
    goldMat,
  );
  beltTrim.rotation.x = Math.PI / 2;
  beltTrim.scale.set(1.09, 0.88, 1);
  beltTrim.position.y = 0.068;
  hips.add(beltTrim);

  const beltBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), goldMat);
  beltBuckle.position.set(0, 0.068, 0.124);
  beltBuckle.scale.set(1.15, 0.9, 0.45);
  hips.add(beltBuckle);

  // Sculpted butterfly back sash bow anchoring sweeping horse tail
  const backBow = new THREE.Group();
  backBow.position.set(0, 0.048, -0.132);
  const backKnot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), goldMat);
  backBow.add(backKnot);
  for (const s of [-1, 1]) {
    const bw = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.088, 8), accentMat);
    bw.position.set(s * 0.048, 0.006, -0.01);
    bw.rotation.z = s * Math.PI * 0.52;
    bw.scale.set(1, 1, 0.36);
    addChromaticOutline(bw, accentHex, 'cloth', isGhost, 0.72);
    backBow.add(bw);
  }
  hips.add(backBow);

  // Smooth continuous sweeping 3-lock horse tail!
  const tailRoot = new THREE.Group();
  tailRoot.position.set(0, 0.036, -0.148);
  const tailWisps = buildSweepingHorseTail(tailRoot, hairMat, hairHex, isGhost);
  hips.add(tailRoot);

  // Upper Torso / Tailored Racing Silks Jacket
  const chest = new THREE.Group();
  chest.position.y = 0.085;
  hips.add(chest);

  const torsoGeo = makeSculptedLathe(
    [
      [0.104, 0.0],
      [0.118, 0.09],
      [0.146, 0.2],
      [0.155, 0.29],
      [0.138, 0.355],
      [0.052, 0.378],
    ],
    18,
    1.08,
    0.84,
  );
  const torso = new THREE.Mesh(torsoGeo, primaryMat);
  torso.castShadow = !isGhost;
  addChromaticOutline(torso, colorHex, 'cloth', isGhost, 0.85);
  chest.add(torso);

  // Gold center racing stripe & double buttons down front jacket
  const frontPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.24, 0.014), whiteMat);
  frontPlacket.position.set(0, 0.16, 0.126);
  chest.add(frontPlacket);

  // Tapered white sailor collar & shoulder capelet + gold braid epaulettes!
  const collarGeo = makeSculptedLathe(
    [
      [0.184, 0.275],
      [0.17, 0.32],
      [0.14, 0.368],
      [0.066, 0.375],
    ],
    22,
    1.12,
    0.9,
  );
  const sailorCollar = new THREE.Mesh(collarGeo, whiteMat);
  addChromaticOutline(sailorCollar, 0xffffff, 'cloth', isGhost, 0.72);
  chest.add(sailorCollar);

  const collarTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.176, 0.01, 8, 24),
    goldMat,
  );
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.scale.set(1.12, 0.9, 1);
  collarTrim.position.y = 0.282;
  chest.add(collarTrim);

  // Butterfly front racing bow + sparkling gem brooch
  const frontRibbon = new THREE.Group();
  frontRibbon.position.set(0, 0.288, 0.152);
  const bowKnot = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), goldMat);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.084, 8), accentMat);
    wing.rotation.z = s * Math.PI * 0.5;
    wing.position.x = s * 0.042;
    wing.scale.set(1, 1, 0.4);
    frontRibbon.add(wing);
  }
  const dropGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), primaryMat);
  dropGem.position.set(0, -0.022, 0.014);
  frontRibbon.add(bowKnot, dropGem);
  chest.add(frontRibbon);

  // Gold epaulettes framing both shoulders
  for (const s of [-1, 1]) {
    const epaulette = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.016, 0.065), goldMat);
    epaulette.position.set(s * 0.158, 0.342, 0);
    epaulette.rotation.z = s * -0.22;
    chest.add(epaulette);
  }

  // Crisp 512x512 back racing bib plate
  const bibMesh = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.155, 0.012), bibMat);
  bibMesh.position.set(0, 0.175, -0.132);
  chest.add(bibMesh);

  // Flowing smooth continuous twin back ribbons!
  const ribbonKnot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), accentMat);
  ribbonKnot.position.set(0, 0.318, -0.148);
  chest.add(ribbonKnot);

  const makeStreamRibbon = (side: -1 | 1, mat: THREE.Material, hex: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(side * 0.024, 0.31, -0.152);
    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.065, -0.06, -0.15),
      new THREE.Vector3(side * 0.11, -0.14, -0.34),
      new THREE.Vector3(side * 0.08, -0.22, -0.52),
    ];
    const rGeo = createRibbonHairGeometry(
      pts,
      (t) => 0.028 * (0.85 + Math.sin(t * Math.PI) * 0.45),
      () => 0.005,
      16,
      6,
    );
    const mesh = new THREE.Mesh(rGeo, mat);
    mesh.castShadow = !isGhost;
    addChromaticOutline(mesh, hex, 'cloth', isGhost, 0.6);
    g.add(mesh);
    chest.add(g);
    return g;
  };
  const ribbonLeft = makeStreamRibbon(-1, accentMat, accentHex);
  const ribbonRight = makeStreamRibbon(1, primaryMat, colorHex);

  // Graceful slim neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.092, 12), skinMat);
  neck.position.y = 0.398;
  addChromaticOutline(neck, 0xffe9db, 'skin', isGhost, 0.65);
  chest.add(neck);

  // Sculpted face with planar UVs for the animated eyes and lips.
  const head = new THREE.Group();
  head.position.y = 0.432;
  chest.add(head);

  const headTarget = new THREE.Object3D();
  headTarget.position.set(0, 0.31, 0);
  head.add(headTarget);

  const headMesh = new THREE.Mesh(getSharedHeadGeo(), faceMat);
  headMesh.castShadow = !isGhost;
  addChromaticOutline(headMesh, 0xffe9db, 'face', isGhost, 0.85);
  head.add(headMesh);

  // Lush layered bangs, sidelocks, ahoge, and archetype-specific flowing back hair!
  const ahoge = addLayeredFrontAndCrownHair(head, hairMat, hairHex, archetype, goldMat, accentMat, isGhost);
  const hairPivots = buildArchetypeBackHair(
    head,
    hairMat,
    accentMat,
    goldMat,
    hairHex,
    archetype,
    isGhost,
  );

  // Sculpted Horse Ears
  const earLeft = makeSculptedEar(-1, hairMat, innerEarMat, accentMat, goldMat, hairHex, archetype, isGhost);
  const earRight = makeSculptedEar(1, hairMat, innerEarMat, accentMat, goldMat, hairHex, archetype, isGhost);
  head.add(earLeft, earRight);

  // Sculpted Arms (puff sleeve + bare tapered arm + cuff + expressive gloved hand with fingers!)
  const makeArm = (side: -1 | 1): { upper: THREE.Group; lower: THREE.Group } => {
    const upper = new THREE.Group();
    upper.position.set(side * 0.18, 0.305, 0);

    const shoulderPuff = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), primaryMat);
    addChromaticOutline(shoulderPuff, colorHex, 'cloth', isGhost, 0.78);
    upper.add(shoulderPuff);

    const upperArmGeo = makeSculptedLathe(
      [
        [0.036, 0.0],
        [0.038, -0.09],
        [0.032, -0.18],
        [0.029, -0.235],
      ],
      12,
    );
    const upperArm = new THREE.Mesh(upperArmGeo, skinMat);
    addChromaticOutline(upperArm, 0xffe9db, 'skin', isGhost, 0.75);
    upper.add(upperArm);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.045, 0.108, 14),
      primaryMat,
    );
    sleeve.position.y = -0.044;
    addChromaticOutline(sleeve, colorHex, 'cloth', isGhost, 0.76);
    upper.add(sleeve);

    const sleeveTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.046, 0.0085, 8, 16),
      whiteMat,
    );
    sleeveTrim.rotation.x = Math.PI / 2;
    sleeveTrim.position.y = -0.096;
    upper.add(sleeveTrim);

    const lower = new THREE.Group();
    lower.position.y = -0.235;
    lower.add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), skinMat));

    const foreGeo = makeSculptedLathe(
      [
        [0.03, 0.0],
        [0.034, -0.06],
        [0.025, -0.16],
        [0.021, -0.205],
      ],
      12,
    );
    const foreMesh = new THREE.Mesh(foreGeo, skinMat);
    addChromaticOutline(foreMesh, 0xffe9db, 'skin', isGhost, 0.75);
    lower.add(foreMesh);

    const wristCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.032, 0.046, 12),
      accentMat,
    );
    wristCuff.position.y = -0.176;
    lower.add(wristCuff);
    const goldWrist = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.005, 6, 14), goldMat);
    goldWrist.rotation.x = Math.PI / 2;
    goldWrist.position.y = -0.156;
    lower.add(goldWrist);

    const hand = createExpressiveHandGroup(side, whiteMat, 0xffffff, addChromaticOutline, isGhost);
    hand.position.y = -0.198;
    lower.add(hand);

    upper.add(lower);
    chest.add(upper);
    return { upper, lower };
  };
  const armLPair = makeArm(1);
  const armRPair = makeArm(-1);

  // Sculpted Athletic Legs + Sleek Running Sneaker with Metallic Forefoot Spikes!
  const makeLeg = (
    side: -1 | 1,
  ): { thigh: THREE.Group; shin: THREE.Group; foot: THREE.Group; toe: THREE.Object3D } => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.088, -0.015, 0);

    const thighGeo = makeSculptedLathe(
      [
        [0.072, 0.0],
        [0.077, -0.09],
        [0.066, -0.22],
        [0.052, -0.34],
        [0.045, -LEG_THIGH_LEN],
      ],
      16,
      0.96,
      1.06,
    );
    const thighMesh = new THREE.Mesh(thighGeo, skinMat);
    thighMesh.castShadow = !isGhost;
    addChromaticOutline(thighMesh, 0xffe9db, 'skin', isGhost, 0.85);
    thigh.add(thighMesh);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), skinMat);
    kneeCap.position.y = -LEG_THIGH_LEN;
    thigh.add(kneeCap);

    const shin = new THREE.Group();
    shin.position.y = -LEG_THIGH_LEN;

    const upperCalfGeo = makeSculptedLathe(
      [
        [0.046, 0.0],
        [0.05, -0.06],
        [0.048, -0.096],
      ],
      14,
    );
    const upperCalf = new THREE.Mesh(upperCalfGeo, skinMat);
    addChromaticOutline(upperCalf, 0xffe9db, 'skin', isGhost, 0.72);
    shin.add(upperCalf);

    const sockGeo = makeSculptedLathe(
      [
        [0.049, -0.088],
        [0.054, -0.145],
        [0.048, -0.24],
        [0.036, -0.34],
        [0.033, -LEG_SHIN_LEN],
      ],
      16,
      0.96,
      1.06,
    );
    const sock = new THREE.Mesh(sockGeo, sockMat);
    sock.castShadow = !isGhost;
    addChromaticOutline(sock, sockHex, 'cloth', isGhost, 0.82);
    shin.add(sock);

    const sockBand1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.049, 0.0085, 8, 18),
      accentMat,
    );
    sockBand1.rotation.x = Math.PI / 2;
    sockBand1.position.y = -0.094;
    shin.add(sockBand1);

    const sockBand2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.051, 0.0065, 8, 18),
      whiteMat,
    );
    sockBand2.rotation.x = Math.PI / 2;
    sockBand2.position.y = -0.12;
    shin.add(sockBand2);

    // Sculpted athletic sprint sneaker (zero flat boxes!)
    const foot = new THREE.Group();
    foot.position.y = -LEG_SHIN_LEN;

    const toe = new THREE.Object3D();
    toe.position.set(0, -FOOT_SOLE_HEIGHT, 0.14);
    foot.add(toe);

    shin.add(foot);
    thigh.add(shin);
    hips.add(thigh);
    return { thigh, shin, foot, toe };
  };
  const legLPair = makeLeg(1);
  const legRPair = makeLeg(-1);
  let equip: ReturnType<typeof shoeRack>;
  {
    // All competitors share the running rig, including the shoe contact points.
    for (const part of [earLeft, earRight, tailRoot, backBow, frontRibbon, skirtMesh, petticoatMesh,
      beltBuckle, beltTrim, frontPlacket, collarTrim, ribbonLeft, ribbonRight, ribbonKnot]) {
      part.visible = false;
    }
    for (const lock of hairPivots) {
      lock.pivot.position.y += 0.055;
      lock.pivot.scale.set(0.72, 0.54, 0.76);
    }
    const tie = hairPivots[0]?.pivot;
    if (bibNumber === 3) {
      tie?.scale.set(0.85, 0.55, 0.44);
      if (tie) tie.position.y -= 0.06;
    } else if (bibNumber === 5 || bibNumber === 6) {
      // Single high knot or paired low knots.
      for (const lock of hairPivots) {
        lock.pivot.visible = false;
        const knot = new THREE.Mesh(new THREE.SphereGeometry(bibNumber === 5 ? 0.108 : 0.082, 16, 12), hairMat);
        knot.position.set(lock.pivot.position.x, bibNumber === 5 ? 0.323 : 0.16, -0.105);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.013, 6, 16), primaryMat);
        band.position.z = 0.04;
        knot.add(band);
        head.add(knot);
      }
    } else if (bibNumber === 7) {
      if (tie) tie.visible = false;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.171, 0.175, 0.055, 24, 1, true), primaryMat);
      band.position.y = 0.192;
      band.scale.set(1.05, 1, 1.12);
      head.add(band);
    } else if (bibNumber === 8 && hairPivots[1]) {
      const tail = hairPivots[1].pivot;
      tail.position.x *= -1;
      tail.scale.set(-1.14, 1.04, 1.22);
    }
    if (tie && bibNumber === 1) {
      for (const strip of [ribbonLeft, ribbonRight]) {
        strip.visible = true;
        strip.scale.set(0.7, 0.68, 0.49);
        strip.position.set(strip === ribbonLeft ? -0.052 : 0.052, -0.012, -0.009);
        tie.add(strip);
      }
    }
    bibMesh.scale.set(1.22, 1.19, 1);
    bibMesh.position.y = 0.183;
    const frontBib = bibMesh.clone();
    frontBib.position.z = 0.132;
    chest.add(frontBib);
    for (const leg of [legLPair, legRPair]) {
      const shorts = makeSculptedLathe([[0.081,0.024],[0.086,-0.072],[0.078,-0.186]],20,1,1.1);
      leg.thigh.add(new THREE.Mesh(shorts, sockMat));
      const hem = new THREE.Mesh(new THREE.TorusGeometry(0.078,0.006,6,20),accentMat);
      hem.position.y = -0.177;
      hem.rotation.x = Math.PI / 2;
      hem.scale.y = 1.1;
      leg.thigh.add(hem);
    }
    const left = shoeRack(legLPair.foot, getSharedShoeGeo());
    const right = shoeRack(legRPair.foot, getSharedShoeGeo());
    equip = (id) => { left(id); right(id); };
  }

  // Curved dynamic wind-ribbon speed trails for Zone / Last Spurt!
  const auraGroup = new THREE.Group();
  auraGroup.position.set(0, 0.92, -0.1);
  root.add(auraGroup);

  const auraStreaks: THREE.Mesh[] = [];
  const windGeo = getSharedWindRibbonGeo();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x38bdf8 : 0xfef08a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const streak = new THREE.Mesh(windGeo, mat);
    streak.position.set(Math.cos(ang) * 0.62, Math.sin(ang) * 0.56, -0.1 - (i % 3) * 0.25);
    streak.rotation.z = ang;
    auraGroup.add(streak);
    auraStreaks.push(streak);
  }

  // Prevent unused warning on baseColor
  void baseColor;

  return {
    root,
    bodyPivot,
    equip,
    ...(bibNumber === 1 && hairPivots[0] ? { flexHair: bindPonytail(hairPivots[0].pivot) } : {}),
    hips,
    chest,
    head,
    headTarget,
    faceExpr,
    earLeft,
    earRight,
    ahoge,
    hairPivots,
    tailRoot,
    tailWisps,
    ribbonLeft,
    ribbonRight,
    skirtData,
    skirtMesh,
    petticoatData,
    petticoatMesh,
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
    contactShadow,
    hairSpringAngle: 0,
    hairSpringVel: 0,
    tailSpringYaw: 0,
    tailSpringYawVel: 0,
    skirtMaxDeflectionDeg: 0,
    vrm: null,
    vrmHandle: null,
    vrmLoadStarted: false,
    archetypeIndex,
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
      contactShadowOpacity: 0.62,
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
    cameraPos?: Vec3 | null,
    reducedMotion?: boolean,
    focus?: RunnerSnapshot,
    frustum?: THREE.Frustum,
    preparing?: boolean,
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
  loadCustomMotion(url: string): Promise<boolean>;
  readonly loadedVrmCount: number;
  dispose(): void;
}

export const createRunnerViewPool = (
  scene: THREE.Scene,
  course: () => CompiledTrack,
  onVrmLoaded?: (loadedCount: number) => void,
  prepare?: (rig: THREE.Object3D) => void,
  cast: string | null = null,
  performers: Cast | null = null,
): RunnerViewPool => {
  const rigs = new Map<string, ArticulatedRig>();
  const ghostRig = buildArticulatedRig(0xe0f2fe, 0x38bdf8, 0, 0, true);
  ghostRig.equip(asShoeId('tempo_hybrid'));
  // No live team materials, bib numbers, or competing contact shadows on a PB.
  const ghostBody = new THREE.MeshBasicMaterial({
    color: 0x91f3ff, depthWrite: false, transparent: true, opacity: 0.19,
  });
  ghostRig.bodyPivot.traverse((part) => {
    if (part instanceof THREE.Mesh) {
      part.material = ghostBody;
      part.castShadow = false;
    }
  });
  const ghostLabel = createGhostLabel();
  ghostRig.root.add(ghostLabel);
  ghostRig.root.visible = false;
  scene.add(ghostRig.root);
  let loadedVrmCount = 0;

  const previewVrm = cast === 'vrm';
  const attachBundledVrm = (rig: ArticulatedRig): void => {
    if (rig.vrmLoadStarted || rig.root === ghostRig.root) return;
    rig.vrmLoadStarted = true;
    const spec = BUNDLED_VRM_CAST[rig.archetypeIndex % BUNDLED_VRM_CAST.length]!;
    void loadBundledVrmInstance(spec, getSharedHairMatCap(), getSharedMetalMatCap()).then(
      (handle) => {
        if (!handle || rig.vrmHandle) return;
        rig.vrmHandle = handle;
        rig.vrm = handle.vrm;
        rig.bodyPivot.visible = false;
        rig.bodyPivot.removeFromParent();
        rig.root.add(handle.host);
        handle.host.traverse((part) => part.layers.enable(WATER_LAYER));
        prepare?.(handle.host);
        loadedVrmCount += 1;
        onVrmLoaded?.(loadedVrmCount);
      },
    );
  };

  // Pre-allocated scratch vectors & quaternions
  const actorBounds = new THREE.Sphere(new THREE.Vector3(), 1.63);
  const scratchToeL = new THREE.Vector3();
  const scratchToeR = new THREE.Vector3();
  const scratchGroundUp = new THREE.Vector3();
  const scratchWorldUp = new THREE.Vector3(0, 1, 0);
  const scratchBlendedUp = new THREE.Vector3(0, 1, 0);
  const scratchRootYawQuat = new THREE.Quaternion();
  const scratchRootTiltQuat = new THREE.Quaternion();
  const scratchShadowQuat = new THREE.Quaternion();
  const scratchFlatRot = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(1, 0, 0),
    -Math.PI / 2,
  );
  const scratchThighDirL = new THREE.Vector3();
  const scratchThighDirR = new THREE.Vector3();

  const getOrCreate = (r: RunnerSnapshot, index: number): ArticulatedRig => {
    const existing = rigs.get(r.id);
    if (existing) return existing;
    const bib = r.isPlayer ? 1 : index + 1;
    const archetypeIdx = r.isPlayer ? 0 : index;
    const rig = buildArticulatedRig(r.colorHex, r.accentHex, bib, archetypeIdx, false);
    scene.add(rig.root);
    rig.bodyPivot.traverse((part) => part.layers.enable(WATER_LAYER));
    rigs.set(r.id, rig);
    const athlete = performers?.get(r.id);
    if (athlete) {
      rig.root.add(athlete.root);
      rig.bodyPivot.visible = false;
      prepare?.(athlete.root);
    }
    if (previewVrm && bib > 2) attachBundledVrm(rig);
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
    fwdX: number,
    fwdZ: number,
    dt: number,
    elapsedSec: number,
    runnerOffset: number,
    snapPhysics: boolean,
    runner?: PresentedRunner,
    reducedMotion = false,
    preparing = false,
  ): void => {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const pose = rig.pose;
    const expr = rig.expr;
    const wind = rig.wind;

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
      runner?.style,
      runner?.lastContact?.stance,
    );

    if (preparing || runner?.lastContact?.pushOff === 'start') {
      const t = elapsedSec + 0.1 * Math.sin(runnerOffset);
      const glance = THREE.MathUtils.smoothstep(t, 0.9, 1.34) *
        (1 - THREE.MathUtils.smoothstep(t, 1.65, 2.23));
      const inhale = Math.sin(Math.PI * clamp((t - 0.87) / 1.62, 0, 1));
      const brace = preparing
        ? THREE.MathUtils.smoothstep(t, 3.32, 4.87)
        : 1 - THREE.MathUtils.smoothstep(speed, 0, 3.3);
      pose.headYaw = glance * 0.34;
      pose.shoulderHeave += inhale * 0.035;
      pose.chestPitch += 0.07 * brace - 0.084 * inhale;
      pose.bodyForwardPitch += 0.19 * brace;
      pose.headPitch += 0.07 * inhale - 0.22 * brace;
      pose.armLPitch += 0.42 * brace;
      pose.armRPitch -= 0.38 * brace;
    }
    const isIdle = speed < 0.45;
    const isBonk = modeTag === 'bonk';
    const isZone = modeTag === 'zone';
    const isSpurt = modeTag === 'last_spurt' || isZone;

    const stride = runner?.style === 'pitch' ? -1 : runner?.style === 'stride' ? 1 : 0;
    if (runner && !rig.vrmHandle && !isIdle) {
      const drive = Math.max(0, 1 - elapsedSec / 2.1);
      pose.bodyForwardPitch += drive * 0.21;
      pose.armLPitch *= 1 + drive * 0.14 + stride * 0.07;
      pose.armRPitch *= 1 + drive * 0.14 + stride * 0.07;
      // Smooth compression through support and a single arc between toe-off and landing.
      const support = runner.lastContact?.stance ?? 0.16;
      const step = phase01 % 0.5;
      const arc = Math.sin(Math.PI * Math.max(0, step - support) / (0.5 - support));
      const load = Math.sin(Math.PI * Math.min(1, step / support));
      const rise = isBonk ? 0.048 : 0.132 + stride * 0.024;
      const height = 0.79 - 0.028 * load + rise * arc - drive * 0.038;
      pose.hipHeight = THREE.MathUtils.lerp(pose.hipHeight, height, clamp(speed / 5, 0, 1));
    }
    const breath = (runner?.breathCount ?? elapsedSec * 0.6) % 1;
    const exhale = Math.max(0, Math.sin(Math.min(1, breath / 0.48) * Math.PI));
    const recovery = runner?.recovery ?? 0;
    const fatigue = clamp((0.34 - staminaRatio) / 0.34, 0, 1);
    if (!isIdle && !isFinished) {
      const sag = isBonk ? 1 : recovery;
      pose.chestPitch += sag * 0.18 + exhale * 0.043;
      pose.shoulderHeave = (0.5 - exhale) * (0.018 + fatigue * 0.036 + sag * 0.032);
      pose.hipHeight -= sag * 0.036;
      const downcast = 0.31 + 0.06 * exhale - pose.bodyForwardPitch - pose.chestPitch;
      pose.headPitch = THREE.MathUtils.lerp(pose.headPitch, downcast, sag);
      pose.armLPitch *= 1 - recovery * 0.5;
      pose.armRPitch *= 1 - recovery * 0.5;
      pose.foreArmLPitch += recovery * 0.58;
      pose.foreArmRPitch += recovery * 0.58;
    }
    const beat = zoneMotion(runner, elapsedSec);
    if (!isFinished) applyEffort(pose, beat, modeTag === 'last_spurt', phase01);
    const wake = runner?.aero;
    if (wake?.tag === 'drafting') {
      const depth = wake.charge;
      pose.hipHeight -= 0.052 * depth;
      pose.bodyForwardPitch += 0.15 * depth;
      pose.headPitch -= 0.13 * depth;
      pose.armLRoll *= 1 - 0.62 * depth;
      pose.armRRoll *= 1 - 0.62 * depth;
      pose.chestTwistY *= 1 - 0.4 * depth;
    } else if (wake?.tag === 'slingshot_burst') {
      const age = SLINGSHOT_TICKS - wake.remainingTicks;
      const drive = Math.max(0, 1 - age / 25);
      const reach = Math.sin(Math.PI * Math.min(1, age / 32));
      pose.hipHeight -= 0.052 * drive;
      pose.bodyForwardPitch += 0.15 * drive;
      pose.headPitch -= 0.13 * drive;
      pose.bodyRoll += wake.side * 0.105 * reach;
      pose.headYaw -= wake.side * 0.18 * reach;
      pose.chestTwistY -= wake.side * 0.21 * reach;
      pose.armLPitch *= 1 + 0.27 * reach;
      pose.armRPitch *= 1 + 0.27 * reach;
    }
    const bank = clamp(leanAngle, -0.46, 0.46);
    const exit = (runner?.cornerExitBoostTicks ?? 0) / 55;
    const push = Math.sin(Math.PI * Math.min(1, (1 - exit) * 1.9));
    if (exit > 0) {
      pose.hipHeight -= 0.054 * push;
      pose.bodyForwardPitch += 0.19 * push;
      pose.headPitch -= 0.12 * push;
      pose.chestPitch += 0.055 * push;
      pose.armLPitch *= 1 + 0.29 * exit;
      pose.armRPitch *= 1 + 0.29 * exit;
    }
    const after = runner?.afterLineSec ?? (runner?.finishTick != null ? Math.max(0, elapsedSec - runner.finishTick * SIM_DT) : 0);
    const reaction = THREE.MathUtils.smoothstep(after, 0.25, 1.35);
    const winner = runner?.rank === 1;
    const dip = runner ? THREE.MathUtils.smoothstep(runner.progress01, 0.9965, 1)
      * (1 - THREE.MathUtils.smoothstep(after, 0.04, 0.5)) : 0;
    pose.bodyForwardPitch += 0.21 * dip;
    pose.chestPitch += 0.16 * dip;
    pose.headPitch -= 0.23 * dip;
    pose.armLPitch = THREE.MathUtils.lerp(pose.armLPitch, 0.77, dip);
    pose.armRPitch = THREE.MathUtils.lerp(pose.armRPitch, 0.77, dip);
    if (reaction > 0) {
      const blend = (a: number, b: number) => THREE.MathUtils.lerp(a, b, reaction);
      pose.bodyForwardPitch = blend(pose.bodyForwardPitch, winner ? 0.035 : 0.28);
      pose.headPitch = blend(pose.headPitch, winner ? -0.15 : 0.21 + exhale * 0.1);
      pose.chestPitch = blend(pose.chestPitch, winner ? -0.09 : 0.15);
      pose.shoulderHeave += (winner ? 0.025 : -0.037 + exhale * 0.046) * reaction;
      pose.armLPitch = blend(pose.armLPitch, winner ? -2.73 : 0.24);
      pose.armLRoll = blend(pose.armLRoll, winner ? 0.38 : 0.1);
      pose.foreArmLPitch = blend(pose.foreArmLPitch, winner ? -0.32 : -0.65);
      pose.armRPitch *= 1 - reaction * 0.56;
      pose.foreArmRPitch = blend(pose.foreArmRPitch, winner ? -1.31 : -0.56);
    }
    rig.bodyPivot.position.set(-bank * 0.19, pose.hipHeight - bank * bank * 0.12, 0);
    rig.bodyPivot.rotation.set(pose.bodyForwardPitch, 0, pose.bodyRoll);

    rig.hips.position.y = 0;
    rig.hips.rotation.set(0, pose.hipsTwistY, 0);

    rig.chest.position.y = 0.085 + pose.shoulderHeave;
    rig.chest.rotation.set(pose.chestPitch, pose.chestTwistY, 0);

    rig.head.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);

    // Counter-rotate procedural legs by bodyForwardPitch/Roll so world angles match gait-solver 1:1
    rig.legL.rotation.set(
      pose.legLPitch - pose.bodyForwardPitch,
      0,
      pose.legLRoll - pose.bodyRoll,
    );
    rig.legR.rotation.set(
      pose.legRPitch - pose.bodyForwardPitch,
      0,
      pose.legRRoll - pose.bodyRoll,
    );
    rig.shinL.rotation.set(pose.shinLPitch, 0, 0);
    rig.shinR.rotation.set(pose.shinRPitch, 0, 0);
    rig.footL.rotation.set(pose.footLPitch, 0, 0);
    rig.footR.rotation.set(pose.footRPitch, 0, 0);

    rig.armL.rotation.set(pose.armLPitch, 0, pose.armLRoll);
    rig.armR.rotation.set(pose.armRPitch, 0, pose.armRRoll);
    rig.foreArmL.rotation.set(pose.foreArmLPitch, 0, 0);
    rig.foreArmR.rotation.set(pose.foreArmRPitch, 0, 0);

    const speedNorm = clamp(speed / 22, 0, 1);
    if (rig.bodyPivot.visible && rig.skirtMesh.visible) {
      // Real-time continuous skirt exact thigh-capsule push-out (ZERO clipping!)
      scratchThighDirL.set(
        Math.sin(pose.legLRoll) * LEG_THIGH_LEN,
        -Math.cos(pose.legLPitch) * LEG_THIGH_LEN,
        -Math.sin(pose.legLPitch) * LEG_THIGH_LEN,
      );
      scratchThighDirR.set(
        Math.sin(pose.legRRoll) * LEG_THIGH_LEN,
        -Math.cos(pose.legRPitch) * LEG_THIGH_LEN,
        -Math.sin(pose.legRPitch) * LEG_THIGH_LEN,
      );
      const deflOuter = deformContinuousSkirt(
        rig.skirtData,
        scratchThighDirL,
        scratchThighDirR,
        speedNorm,
        elapsedSec + runnerOffset,
        0,
      );
      deformContinuousSkirt(
        rig.petticoatData,
        scratchThighDirL,
        scratchThighDirR,
        speedNorm,
        elapsedSec + runnerOffset + 0.35,
        -0.024,
        true,
      );
      rig.skirtMaxDeflectionDeg = deflOuter;
    }

    // Dynamic SpringBone Wind + Turbulence
    // NOTE: right-handed +X rotation swings our -45° back-and-down ribbons toward HORIZONTAL (-Z)!
    // Keep lift in [0.0..0.46] so ponytail/tail/ribbons flow gracefully straight behind instead of flipping UP!
    computeSpringWind(speed, elapsedSec, runnerOffset, wind);
    const targetLift = isIdle
      ? -0.08
      : clamp(0.06 + (wind.windStrength / 5.0) * 0.4 + (isSpurt ? 0.06 : 0), -0.08, 0.5);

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

    const flutterAmp = isIdle ? 0.015 : 0.04 + (wind.windStrength / 5.0) * 0.065;
    const worldHorizComp = -(pose.bodyForwardPitch + pose.headPitch) * 0.45;

    for (const hp of rig.hairPivots) {
      const lift = clamp(
        (hp.basePitch + rig.hairSpringAngle + worldHorizComp) * hp.mult +
          Math.sin(elapsedSec * 9.5 + hp.flutterPhase + runnerOffset) * flutterAmp * 0.5,
        -0.18,
        rig.flexHair ? 0.32 : 0.54,
      );
      hp.pivot.rotation.set(
        lift,
        hp.baseYaw + wind.turbulenceX * 0.07 * hp.mult + rig.tailSpringYaw * 0.83,
        hp.baseRoll + wind.turbulenceY * 0.04 * hp.mult,
      );
    }

    rig.flexHair?.(rig.tailSpringYawVel, rig.hairSpringAngle, elapsedSec);

    // Playful ahoge sway
    rig.ahoge.rotation.set(
      wind.turbulenceY * (isIdle ? 0.04 : 0.14) - speedNorm * 0.22,
      wind.turbulenceX * 0.08,
      Math.sin(elapsedSec * 4.5 + runnerOffset) * 0.05,
    );

    const tailLift = clamp(
      -0.06 + rig.hairSpringAngle * 0.72 - pose.bodyForwardPitch * 0.42,
      -0.28,
      0.32,
    );
    rig.tailRoot.rotation.set(
      tailLift,
      rig.tailSpringYaw + wind.turbulenceX * 0.08,
      0,
    );
    for (let i = 0; i < rig.tailWisps.length; i++) {
      rig.tailWisps[i]!.rotation.x =
        Math.sin(elapsedSec * 11.2 + i * 1.3 + runnerOffset) * flutterAmp * 0.65;
    }

    // Keep neck ribbons streaming gracefully slightly BELOW horizontal (never antennae!)
    rig.ribbonLeft.rotation.set(
      clamp(-0.08 + rig.hairSpringAngle * 0.68 - pose.bodyForwardPitch * 0.55, -0.35, 0.24) +
        wind.turbulenceY * flutterAmp * 0.45,
      wind.turbulenceX * 0.09,
      -0.06,
    );
    rig.ribbonRight.rotation.set(
      clamp(-0.06 + rig.hairSpringAngle * 0.72 - pose.bodyForwardPitch * 0.55, -0.35, 0.26) -
        wind.turbulenceY * flutterAmp * 0.4,
      -wind.turbulenceX * 0.09,
      0.06,
    );

    if (rig.flexHair) {
      rig.ribbonLeft.rotation.y += 0.18 + rig.tailSpringYaw * 0.44;
      rig.ribbonRight.rotation.y += -0.18 + rig.tailSpringYaw * 0.44;
    }

    // Expressive Horse Ears
    const earPitch = isBonk
      ? 0.56
      : isSpurt
        ? -0.61
        : isIdle
          ? -0.1
          : -0.22 - speedNorm * 0.2;
    const earSplay = isBonk ? 0.55 : 0.2;
    rig.earLeft.rotation.set(earPitch + wind.turbulenceY * 0.03, 0.18, earSplay);
    rig.earRight.rotation.set(earPitch - wind.turbulenceX * 0.03, -0.18, -earSplay);

    // Facial Expression BlendShapes + Natural Blink
    solveExpressionState(
      modeTag,
      aeroTag,
      isFinished,
      phase01 * Math.PI * 2,
      elapsedSec,
      runnerOffset,
      expr,
    );
    if (!isFinished && !isIdle) {
      const strain = isBonk ? 1 : Math.max(recovery, fatigue * 0.63);
      const open = isBonk ? 0.39 : isSpurt ? 0.24 : 0.03;
      expr.mouthOpen = open + exhale * (0.28 + strain * 0.16) + strain * 0.1;
      if (beat?.shout) expr.mouthOpen = 0.82;
      if (modeTag === 'last_spurt') expr.browAngle += 0.13;
      expr.aa = expr.mouthOpen * 0.75;
      expr.mouthSmile -= 0.44 * strain;
      expr.blink = Math.max(expr.blink, strain * 0.29);
      expr.browAngle -= recovery * 0.23;
    }
    if (reaction > 0) {
      expr.mouthSmile = (winner ? 0.94 : -0.54) * reaction;
      expr.browAngle = winner ? 0.18 : -0.55;
      expr.mouthOpen = winner ? 0.42 : 0.22 + exhale * 0.48;
    }
    rig.faceExpr.set(expr.blink, expr.browAngle, expr.mouthOpen, expr.mouthSmile);

    // Ground-normal-aligned soft Contact Shadow reacting to hipHeight
    const shadowHeightOffset = Math.max(0, pose.hipHeight - (BASE_HIP_Y - 0.06));
    const shadowScale = clamp(1.0 - shadowHeightOffset * 1.35, 0.68, 1.05);
    const shadowOpacity =
      rig.root === ghostRig.root
        ? 0
        : clamp(0.64 - shadowHeightOffset * 1.45, 0.24, 0.66);
    rig.contactShadow.scale.set(shadowScale, shadowScale, 1);
    (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = shadowOpacity;
    scratchGroundUp.set(upX, upY, upZ).normalize();
    scratchShadowQuat.setFromUnitVectors(scratchWorldUp, scratchGroundUp);
    rig.contactShadow.quaternion.copy(rig.root.quaternion).invert().multiply(scratchShadowQuat).multiply(scratchFlatRot);
    rig.contactShadow.position.y = runner?.surface === 'stairs'
      ? runner.groundHeight - runner.worldPos.y + 0.042 : 0.038;

    // A pair of short, alternating ribbons follows the arm drive. ZONE is a steady wake.
    const sprint = modeTag === 'last_spurt';
    const burst = aeroTag === 'slingshot_burst';
    for (const [i, streak] of rig.auraStreaks.entries()) {
      const shown = isZone ? i !== 2 && i !== 6 : sprint ? i === 0 || i === 4 : burst;
      streak.visible = shown && !isFinished;
      if (!streak.visible) continue;
      const mat = streak.material as THREE.MeshBasicMaterial;
      mat.color.setHex(isZone ? 0x33dfff : sprint ? 0xff7932 : 0xffdf76);
      const moving = !reducedMotion && !isZone;
      const arm = (i === 0 ? 1 : -1) * Math.sin(phase01 * Math.PI * 2);
      const pulse = sprint ? 0.64 + 0.35 * arm : 0.72 + 0.24 * Math.sin(elapsedSec * 9 + i);
      mat.opacity = (isZone ? 0.74 * (beat?.release ?? 1) : 0.64) * (moving ? pulse : 0.67);
      const angle = (i / 8) * Math.PI * 2;
      const y = sprint ? 0.19 : Math.sin(angle) * 0.55;
      streak.position.set(Math.cos(angle) * (sprint ? 0.36 : 0.55), y, -0.08);
      const length = isZone ? 1.05 : sprint ? 0.55 : 0.73;
      streak.scale.set(isZone ? 0.76 : 1, 1, length * (moving ? pulse : reducedMotion ? 0.64 : 1));
    }

    // World-space toe matrix update & zero ground penetration clamp
    const groundY = rig.root.position.y;
    if (rig.vrmHandle) {
      applyGaitPoseToVrm(
        rig.vrmHandle,
        pose,
        expr,
        wind,
        safeDt,
        groundY,
        speed,
        -fwdX,
        -fwdZ,
        upX,
        upY,
        upZ,
        rig.root.position.x,
        rig.root.position.z,
        elapsedSec,
      );
      if (rig.vrmHandle.toeLeftNode) {
        rig.vrmHandle.toeLeftNode.getWorldPosition(scratchToeL);
      } else {
        rig.toeL.getWorldPosition(scratchToeL);
      }
      if (rig.vrmHandle.toeRightNode) {
        rig.vrmHandle.toeRightNode.getWorldPosition(scratchToeR);
      } else {
        rig.toeR.getWorldPosition(scratchToeR);
      }
    } else {
      const planted = !!runner && plantShoe(rig, runner, phase01);
      if (runner) clearSwing(rig, runner, planted);
      rig.root.updateMatrixWorld(true);
      rig.toeL.getWorldPosition(scratchToeL);
      rig.toeR.getWorldPosition(scratchToeR);
      const minToeRelY = Math.min(scratchToeL.y - groundY, scratchToeR.y - groundY);
      if (planted && runner?.lastContact) {
        const foot = runner.lastContact.foot === 'left' ? scratchToeL : scratchToeR;
        const target = runner.lastContact.contact;
        const delta = scratchThighDirL.copy(foot).sub(target);
        const normal = scratchGroundUp.copy(runner.lastContact.up);
        pose.footSlideErrorCm = delta.addScaledVector(normal, -delta.dot(normal)).length() * 100;
        pose.isFlight = false;
      } else if (!runner && minToeRelY < 0.03) {
        rig.bodyPivot.position.y += 0.03 - minToeRelY;
        rig.root.updateMatrixWorld(true);
        rig.toeL.getWorldPosition(scratchToeL);
        rig.toeR.getWorldPosition(scratchToeR);
      }
    }

    rig.metrics.torsoPitchDeg = pose.bodyForwardPitch * RAD2DEG;
    rig.metrics.cornerRollDeg = -pose.bodyRoll * RAD2DEG;
    rig.metrics.headPitchDeg = pose.headPitch * RAD2DEG;
    rig.metrics.headRollDeg = pose.headRoll * RAD2DEG;
    rig.metrics.headYawDeg = pose.headYaw * RAD2DEG;
    rig.metrics.hipHeightM = rig.bodyPivot.position.y;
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

    if (!rig.vrmHandle && rig.vrm) {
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
    updateAll(runners, dt, elapsedSec, poseOverride = null, cameraPos = null, reducedMotion = false, focus, frustum, preparing) {
      const soloShot = poseOverride?.soloShot === true;
      for (let i = 0; i < runners.length; i++) {
        const r = runners[i]!;
        const rig = getOrCreate(r, i);
        rig.equip(r.shoeId);
        let tooCloseToLens = false;
        if (r !== focus && cameraPos && focus) {
          const dx = r.worldPos.x - cameraPos.x;
          const dy = r.worldPos.y + 1.0 - cameraPos.y;
          const dz = r.worldPos.z - cameraPos.z;
          // Keep a passing runner at the side of the frame even inside 1.9 m.
          // Only clear the narrow corridor from the lens to the subject's chest.
          const fx = focus.worldPos.x - cameraPos.x;
          const fy = focus.worldPos.y + 1 - cameraPos.y;
          const fz = focus.worldPos.z - cameraPos.z;
          const range = Math.max(0.001, Math.hypot(fx, fz));
          const distance = (dx * fx + dz * fz) / range;
          const clearance = Math.abs(dx * fz - dz * fx) / range;
          const radius = 0.61 - 0.135 * Math.min(1, Math.abs(distance / range));
          tooCloseToLens = distance > -0.27 && distance < range - 0.09 &&
            clearance < radius && Math.abs(dy - fy * distance / range) < 0.86;
        }
        rig.root.visible = !(soloShot && !r.isPlayer) && !tooCloseToLens;
        rig.root.position.copy(r.worldPos);
        if (r !== focus && frustum) {
          actorBounds.center.copy(r.worldPos);
          actorBounds.center.y += 0.95;
          if (!frustum.intersectsSphere(actorBounds)) rig.root.visible = false;
        }
        if (!rig.root.visible && !r.isPlayer) {
          // Three still propagates matrices through invisible subtrees.
          rig.root.removeFromParent();
          continue;
        }
        if (!rig.root.parent) scene.add(rig.root);

        // Align runner root gently with track slope & bank (75% ground tilt keeps feet planted while body stays athletic!)
        scratchGroundUp.set(r.up.x, r.up.y, r.up.z).normalize();
        scratchBlendedUp.copy(scratchWorldUp).lerp(scratchGroundUp, 0.72).normalize();
        scratchRootTiltQuat.setFromUnitVectors(scratchWorldUp, scratchBlendedUp);
        scratchRootYawQuat.setFromAxisAngle(scratchWorldUp, r.headingYaw as number);
        rig.root.quaternion.copy(scratchRootTiltQuat).multiply(scratchRootYawQuat);

        const isOverridden = r.isPlayer && poseOverride !== null;
        const speed =
          isOverridden && poseOverride.speedMps !== undefined
            ? poseOverride.speedMps
            : (r.speed as number);
        const phase01 =
          isOverridden && poseOverride.phase01 !== undefined
            ? poseOverride.phase01
            : (((r.stridePhase as number) / (Math.PI * 2)) % 1 + 1) % 1;
        const modeTag =
          isOverridden && poseOverride.mode !== undefined
            ? poseOverride.mode
            : r.locomotion.tag;
        const aeroTag =
          isOverridden && poseOverride.aero !== undefined
            ? poseOverride.aero
            : r.aero.tag;
        const cornerSide: -1 | 1 =
          isOverridden && poseOverride.cornerSide !== undefined
            ? poseOverride.cornerSide
            : r.locomotion.tag === 'corner_lean'
              ? r.locomotion.side
              : (r.leanAngle as number) >= 0
                ? 1
                : -1;
        const leanAngle =
          isOverridden && poseOverride.leanAngle !== undefined
            ? poseOverride.leanAngle
            : (r.leanAngle as number);
        const slope =
          isOverridden && poseOverride.slope !== undefined ? poseOverride.slope : r.slope;
        const staminaRatio =
          isOverridden && poseOverride.staminaRatio !== undefined
            ? poseOverride.staminaRatio
            : (r.stamina as number) / Math.max(1, r.staminaMax as number);
        const isFinished =
          isOverridden && poseOverride.isFinished !== undefined
            ? poseOverride.isFinished
            : r.finishTick !== null;
        const effElapsed =
          isOverridden && poseOverride.elapsedSec !== undefined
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
          r.forward.x,
          r.forward.z,
          dt,
          effElapsed,
          i * 1.13,
          isOverridden,
          isOverridden && poseOverride.phase01 !== undefined ? undefined : r,
          reducedMotion,
          preparing,
        );
        const athlete = performers?.get(r.id);
        if (athlete) {
          const launching = !isOverridden && r.stridePhase < 0.84 * Math.PI * 2 && effElapsed < 2;
          const cue = (isOverridden ? poseOverride.cue : undefined) ?? (preparing ? 'grid' :
            launching ? 'launch' : speed < 0.25 ? 'idle' : 'run');
          athlete.pose({
            runner: isOverridden && poseOverride.phase01 !== undefined ? { ...r, lastContact: undefined } : r,
            track: course(), field: runners, cue, phase: phase01, speed, time: effElapsed, dt,
            lean: leanAngle, mode: modeTag, reduced: reducedMotion,
          });
        }
      }
    },

    updateGhost(pos, headingYaw, stridePhase) {
      if (!pos) {
        ghostRig.root.removeFromParent();
        return;
      }
      if (!ghostRig.root.parent) scene.add(ghostRig.root);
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
        Math.sin(headingYaw),
        Math.cos(headingYaw),
        0.016,
        0,
        0,
        false,
      );
    },

    getFootWorldPos(runnerId, foot, out) {
      const rig = rigs.get(runnerId);
      if (!rig) return false;
      const athlete = performers?.get(runnerId);
      if (athlete && rig.root.visible) {
        athlete.probe.foot(foot, out);
        return true;
      }
      if (rig.vrmHandle) {
        const node = foot === 'left' ? rig.vrmHandle.toeLeftNode : rig.vrmHandle.toeRightNode;
        if (node) {
          node.getWorldPosition(out);
          return true;
        }
      }
      const node = foot === 'left' ? rig.toeL : rig.toeR;
      node.getWorldPosition(out);
      return true;
    },

    getRunnerBounds(runnerId, footOut, headOut) {
      const rig = rigs.get(runnerId);
      if (!rig) return false;
      const athlete = performers?.get(runnerId);
      if (athlete && rig.root.visible) {
        athlete.probe.bounds(footOut, headOut);
        return true;
      }
      footOut.copy(rig.root.position);
      if (rig.vrmHandle?.headTopNode) {
        rig.vrmHandle.headTopNode.getWorldPosition(headOut);
        headOut.y += 0.24;
      } else {
        rig.headTarget.getWorldPosition(headOut);
      }
      return true;
    },

    getPlayerVisualMetrics(runnerId) {
      const rig = rigs.get(runnerId);
      if (!rig) return null;
      const athlete = performers?.get(runnerId);
      if (athlete && rig.root.visible) {
        return {
          ...athlete.probe.read(),
          contactShadowScale: rig.metrics.contactShadowScale,
          contactShadowOpacity: rig.metrics.contactShadowOpacity,
          expressionState: rig.expr.name,
        };
      }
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

    get loadedVrmCount() {
      return loadedVrmCount;
    },

    async loadCustomVrm(url: string): Promise<boolean> {
      try {
        const res = await fetch(url);
        if (!res.ok) return false;
        const buf = await res.arrayBuffer();
        const handle = await createVrmInstanceFromBuffer(
          buf,
          getSharedHairMatCap(),
          getSharedMetalMatCap(),
        );
        if (!handle) return false;
        const playerRig = rigs.get('player');
        if (playerRig) {
          if (playerRig.vrmHandle) {
            playerRig.root.remove(playerRig.vrmHandle.host);
            VRMUtils.deepDispose(playerRig.vrmHandle.vrm.scene);
          } else {
            loadedVrmCount += 1;
          }
          performers?.remove('player');
          playerRig.vrmLoadStarted = true;
          playerRig.vrmHandle = handle;
          playerRig.vrm = handle.vrm;
          playerRig.bodyPivot.visible = false;
          playerRig.bodyPivot.removeFromParent();
          playerRig.root.add(handle.host);
          handle.host.traverse((part) => part.layers.enable(WATER_LAYER));
          prepare?.(handle.host);
          onVrmLoaded?.(loadedVrmCount);
        }
        return true;
      } catch {
        return false;
      }
    },

    async loadCustomMotion(url: string): Promise<boolean> {
      const playerRig = rigs.get('player');
      if (!playerRig?.vrmHandle) return false;
      const ok = await loadMixamoClipIntoVrm(url, playerRig.vrmHandle);
      if (ok) onVrmLoaded?.(loadedVrmCount);
      return ok;
    },

    dispose() {
      performers?.dispose();
      for (const rig of rigs.values()) {
        for (const tex of rig.ownedTextures) tex.dispose();
        rig.skirtData.geometry.dispose();
        rig.petticoatData.geometry.dispose();
        scene.remove(rig.root);
      }
      rigs.clear();
      for (const tex of ghostRig.ownedTextures) tex.dispose();
      ghostRig.skirtData.geometry.dispose();
      ghostRig.petticoatData.geometry.dispose();
      ghostBody.dispose();
      ghostLabel.material.map?.dispose();
      ghostLabel.material.dispose();
      scene.remove(ghostRig.root);
    },
  };
};
