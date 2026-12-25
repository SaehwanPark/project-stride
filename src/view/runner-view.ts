import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { type VRM, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import type { RunnerSnapshot } from '@shared/index';
import { addAnimeOutline, createAnimeToonMaterial } from './toon-utils';

interface ChainSegment {
  readonly pivot: THREE.Group;
  readonly basePitch: number;
}

interface ArticulatedRig {
  readonly root: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly hips: THREE.Group;
  readonly chest: THREE.Group;
  readonly head: THREE.Group;
  readonly earLeft: THREE.Group;
  readonly earRight: THREE.Group;
  readonly ponytailRoot: THREE.Group;
  readonly ponytailSegs: readonly ChainSegment[];
  readonly tailRoot: THREE.Group;
  readonly tailSegs: readonly ChainSegment[];
  readonly ribbonLeft: readonly ChainSegment[];
  readonly ribbonRight: readonly ChainSegment[];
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
  readonly auraGroup: THREE.Group;
  readonly auraRingA: THREE.Mesh;
  readonly auraRingB: THREE.Mesh;
  readonly draftRing: THREE.Mesh;
  readonly contactShadow: THREE.Mesh;
  hairSpringAngle: number;
  hairSpringVel: number;
  tailSpringYaw: number;
  tailSpringYawVel: number;
  vrm: VRM | null;
  readonly ownedTextures: THREE.Texture[];
}

const createAnimeFaceTexture = (eyeHex: number): THREE.CanvasTexture => {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Warm anime peach skin base
    ctx.fillStyle = '#ffe9da';
    ctx.fillRect(0, 0, w, h);

    // Subtle rosy forehead/cheek ambient wash (face sits around u=0.25 or u=0.5 depending on sphere mapping;
    // we rotate the head mesh so UV center u=0.5 faces +Z forward!)
    const cx = w * 0.5;
    const cy = h * 0.54;
    const eyeCol = new THREE.Color(eyeHex);
    const irisDark = eyeCol.clone().multiplyScalar(0.45).getStyle();
    const irisMid = eyeCol.clone().getStyle();
    const irisBright = eyeCol.clone().lerp(new THREE.Color(0xffffff), 0.55).getStyle();

    // Soft anime cheek blush
    for (const side of [-1, 1]) {
      const bx = cx + side * 48;
      const by = cy + 28;
      const grad = ctx.createRadialGradient(bx, by, 2, bx, by, 20);
      grad.addColorStop(0, 'rgba(255, 130, 148, 0.48)');
      grad.addColorStop(1, 'rgba(255, 130, 148, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(bx, by, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Large expressive anime eyes
    for (const side of [-1, 1]) {
      const ex = cx + side * 34;
      const ey = cy + 2;

      // Sclera (white)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 19, 23, side * -0.05, 0, Math.PI * 2);
      ctx.fill();

      // Iris gradient
      const iGrad = ctx.createLinearGradient(ex, ey - 18, ex, ey + 20);
      iGrad.addColorStop(0, irisDark);
      iGrad.addColorStop(0.55, irisMid);
      iGrad.addColorStop(1, irisBright);
      ctx.fillStyle = iGrad;
      ctx.beginPath();
      ctx.ellipse(ex, ey + 2, 13.5, 17.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pupil
      ctx.fillStyle = '#1e1633';
      ctx.beginPath();
      ctx.ellipse(ex, ey + 1, 6.2, 8.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Primary bright anime catchlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex - 5, ey - 7, 5.2, 6.2, -0.25, 0, Math.PI * 2);
      ctx.fill();
      // Secondary lower glint
      ctx.beginPath();
      ctx.arc(ex + 5, ey + 8, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Thick dark upper eyelash arch
      ctx.strokeStyle = '#241936';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(ex, ey - 3, 20, 18, side * -0.05, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();

      // Outer lash flick
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(ex + side * 18, ey - 8);
      ctx.lineTo(ex + side * 24, ey - 13);
      ctx.stroke();

      // Lower subtle lash line
      ctx.lineWidth = 2.0;
      ctx.strokeStyle = 'rgba(42, 28, 60, 0.45)';
      ctx.beginPath();
      ctx.ellipse(ex, ey + 4, 15, 17, 0, Math.PI * 0.22, Math.PI * 0.78);
      ctx.stroke();

      // Determined expressive eyebrow
      ctx.strokeStyle = '#2f2042';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(ex - side * 14, ey - 28);
      ctx.quadraticCurveTo(ex, ey - 33, ex + side * 15, ey - 26);
      ctx.stroke();
    }

    // Tiny cute nose dot
    ctx.fillStyle = '#d99a82';
    ctx.beginPath();
    ctx.arc(cx, cy + 24, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Cheerful confident anime smile
    ctx.strokeStyle = '#a85358';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy + 38);
    ctx.quadraticCurveTo(cx, cy + 46, cx + 11, cy + 38);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const createBibTexture = (bibNumber: number, accentHex: number, primaryHex: number): THREE.CanvasTexture => {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = `#${primaryHex.toString(16).padStart(6, '0')}`;
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, size - 12, size - 12);

    // Top racing accent bar
    ctx.fillStyle = `#${accentHex.toString(16).padStart(6, '0')}`;
    ctx.fillRect(10, 10, size - 20, 18);

    // Crisp bib numeral
    ctx.fillStyle = '#18181b';
    ctx.font = '900 66px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(bibNumber).padStart(2, '0'), size * 0.5, size * 0.6);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const createFlowingChain = (
  parent: THREE.Group,
  material: THREE.Material,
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
    const rBot = radii[i + 1] ?? rTop * 0.45;
    const len = lengths[i]!;
    const pivot = new THREE.Group();
    if (i > 0) {
      pivot.position.set(0, -lengths[i - 1]! * 0.88, 0);
    }
    const geo = new THREE.CylinderGeometry(rTop, rBot, len, 12);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.y = -len * 0.48;
    mesh.scale.set(scaleX, 1, scaleZ);
    mesh.castShadow = !isGhost;
    // Do NOT outline individual chain segments (prevents horizontal black carrot rings!)
    pivot.add(mesh);

    // Smooth overlapping joint sphere for seamless flowing hair/tail curve
    const cap = new THREE.Mesh(new THREE.SphereGeometry(rTop * 1.0, 10, 8), material);
    cap.scale.set(scaleX, 0.92, scaleZ);
    pivot.add(cap);

    host.add(pivot);
    segs.push({ pivot, basePitch: basePitches[i] ?? 0 });
    host = pivot;
  }
  return segs;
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
  const opacity = isGhost ? 0.34 : 1.0;
  const transparent = isGhost;

  // Harmonized vibrant anime racing palette
  const baseColor = new THREE.Color(colorHex);
  const hairHex = baseColor.clone().lerp(new THREE.Color(0x281e3b), 0.34).getHex();
  const hairHighlightHex = baseColor.clone().lerp(new THREE.Color(0xffffff), 0.25).getHex();
  const sockHex = 0x1f2538;

  const primaryMat = createAnimeToonMaterial(colorHex, { transparent, opacity });
  const accentMat = createAnimeToonMaterial(accentHex, { transparent, opacity });
  const whiteMat = createAnimeToonMaterial(0xfbfbfd, { transparent, opacity });
  const goldMat = createAnimeToonMaterial(0xfbbf24, { transparent, opacity });
  const skinMat = createAnimeToonMaterial(0xffe9da, { transparent, opacity });
  const innerEarMat = createAnimeToonMaterial(0xffb4c4, { transparent, opacity });
  const darkMat = createAnimeToonMaterial(sockHex, { transparent, opacity });
  const hairMat = createAnimeToonMaterial(hairHex, { transparent, opacity });
  const hairTipMat = createAnimeToonMaterial(hairHighlightHex, { transparent, opacity });
  const shoeMat = createAnimeToonMaterial(accentHex, {
    emissive: isGhost ? colorHex : 0x000000,
    emissiveIntensity: isGhost ? 0.35 : 0,
    transparent,
    opacity,
  });

  const faceTex = createAnimeFaceTexture(colorHex);
  const bibTex = createBibTexture(bibNumber, accentHex, colorHex);
  ownedTextures.push(faceTex, bibTex);
  const faceMat = createAnimeToonMaterial(0xffffff, {
    map: faceTex,
    transparent,
    opacity,
  });
  const bibMat = createAnimeToonMaterial(0xffffff, {
    map: bibTex,
    transparent,
    opacity,
  });

  // Grounded soft contact shadow disc (always keeps feet looking firmly planted)
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 20),
    new THREE.MeshBasicMaterial({
      color: 0x1a2638,
      transparent: true,
      opacity: isGhost ? 0 : 0.28,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  // Hips / Waist group
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  bodyPivot.add(hips);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.175, 0.16, 14), darkMat);
  pelvis.scale.set(1.06, 1, 0.88);
  hips.add(pelvis);

  // Flared pleated racing skirt + crisp white ruffle hem + belt sash
  const skirtOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.32, 0.26, 16, 1, false),
    primaryMat,
  );
  skirtOuter.position.y = -0.04;
  skirtOuter.scale.set(1.05, 1, 0.94);
  addAnimeOutline(skirtOuter, 1.055, isGhost);
  hips.add(skirtOuter);

  const skirtHem = new THREE.Mesh(
    new THREE.TorusGeometry(0.315, 0.028, 8, 22),
    whiteMat,
  );
  skirtHem.rotation.x = Math.PI / 2;
  skirtHem.scale.set(1.04, 0.94, 1);
  skirtHem.position.y = -0.165;
  addAnimeOutline(skirtHem, 1.08, isGhost);
  hips.add(skirtHem);

  const waistBelt = new THREE.Mesh(
    new THREE.TorusGeometry(0.165, 0.026, 8, 20),
    darkMat,
  );
  waistBelt.rotation.x = Math.PI / 2;
  waistBelt.scale.set(1.05, 0.9, 1);
  waistBelt.position.y = 0.085;
  hips.add(waistBelt);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.03), goldMat);
  beltBuckle.position.set(0, 0.085, 0.165);
  hips.add(beltBuckle);

  // Back sash bow where the tail emerges cleanly
  const backBow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.06), accentMat);
  backBow.position.set(0, 0.06, -0.175);
  addAnimeOutline(backBow, 1.08, isGhost);
  hips.add(backBow);

  // Connected articulated horse tail anchored directly into the back sash
  const tailRoot = new THREE.Group();
  tailRoot.position.set(0, 0.04, -0.185);
  const tailSegs = createFlowingChain(
    tailRoot,
    hairMat,
    [0.062, 0.088, 0.082, 0.056, 0.012],
    [0.14, 0.19, 0.2, 0.17],
    [0.18, 0.08, -0.04, -0.08],
    isGhost,
    0.92,
    1.15,
  );
  hips.add(tailRoot);

  // Upper Torso / Tailored Racing Silks Jacket
  const chest = new THREE.Group();
  chest.position.y = 0.09;
  hips.add(chest);

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.168, 0.135, 0.39, 14),
    primaryMat,
  );
  torso.position.y = 0.195;
  torso.scale.set(1.06, 1, 0.84);
  addAnimeOutline(torso, 1.055, isGhost);
  chest.add(torso);

  // Crisp tapered white sailor racing collar wrapping upper chest & shoulders
  const sailorCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.188, 0.09, 16),
    whiteMat,
  );
  sailorCollar.position.y = 0.345;
  sailorCollar.scale.set(1.1, 1, 0.88);
  addAnimeOutline(sailorCollar, 1.05, isGhost);
  chest.add(sailorCollar);

  // Gold shoulder trim ring
  const collarTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.184, 0.014, 8, 22),
    goldMat,
  );
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.scale.set(1.1, 0.88, 1);
  collarTrim.position.y = 0.305;
  chest.add(collarTrim);

  // Cute butterfly front racing bow ribbon
  const frontRibbon = new THREE.Group();
  frontRibbon.position.set(0, 0.315, 0.168);
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), goldMat);
  const bowWingL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 8), accentMat);
  bowWingL.rotation.z = -Math.PI * 0.5;
  bowWingL.position.x = -0.045;
  bowWingL.scale.set(1, 1, 0.45);
  const bowWingR = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 8), accentMat);
  bowWingR.rotation.z = Math.PI * 0.5;
  bowWingR.position.x = 0.045;
  bowWingR.scale.set(1, 1, 0.45);
  frontRibbon.add(bowKnot, bowWingL, bowWingR);
  chest.add(frontRibbon);

  // Crisp non-clipping back bib number plate
  const bibMesh = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.175, 0.018), bibMat);
  bibMesh.position.set(0, 0.19, -0.156);
  chest.add(bibMesh);

  // Flowing multi-segment twin ribbons attached flush behind the collar
  const ribbonKnot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), accentMat);
  ribbonKnot.position.set(0, 0.35, -0.168);
  chest.add(ribbonKnot);

  const ribbonRootL = new THREE.Group();
  ribbonRootL.position.set(-0.048, 0.34, -0.172);
  ribbonRootL.rotation.z = -0.16;
  const ribbonLeft = createFlowingChain(
    ribbonRootL,
    accentMat,
    [0.032, 0.03, 0.026],
    [0.16, 0.18, 0.16],
    [0.52, 0.22, 0.12],
    isGhost,
    1.15,
    0.28,
  );
  chest.add(ribbonRootL);

  const ribbonRootR = new THREE.Group();
  ribbonRootR.position.set(0.048, 0.34, -0.172);
  ribbonRootR.rotation.z = 0.16;
  const ribbonRight = createFlowingChain(
    ribbonRootR,
    primaryMat,
    [0.032, 0.03, 0.026],
    [0.18, 0.19, 0.16],
    [0.48, 0.26, 0.14],
    isGhost,
    1.15,
    0.28,
  );
  chest.add(ribbonRootR);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.11, 10), skinMat);
  neck.position.y = 0.425;
  chest.add(neck);

  // Head group (cute expressive anime proportions)
  const head = new THREE.Group();
  head.position.y = 0.47;
  chest.add(head);

  // Rotate sphere -PI/2 around Y so texture u=0.5 faces straight +Z (forward)!
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.185, 22, 18), faceMat);
  headMesh.position.y = 0.155;
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.scale.set(1.0, 0.96, 0.98);
  headMesh.castShadow = !isGhost;
  addAnimeOutline(headMesh, 1.045, isGhost);
  head.add(headMesh);

  // Full coverage back + crown anime hair shell (zero bald spots!)
  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.198, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.68),
    hairMat,
  );
  hairBack.position.set(0, 0.165, -0.015);
  hairBack.rotation.x = -0.78;
  hairBack.scale.set(1.02, 1.02, 1.06);
  addAnimeOutline(hairBack, 1.045, isGhost);
  head.add(hairBack);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.202, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
    hairMat,
  );
  hairCrown.position.set(0, 0.175, 0.0);
  addAnimeOutline(hairCrown, 1.04, isGhost);
  head.add(hairCrown);

  // Subtle glossy anime halo highlight ring across hair crown
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.016, 6, 20, Math.PI * 1.1),
    hairTipMat,
  );
  haloRing.position.set(0, 0.255, 0.045);
  haloRing.rotation.set(Math.PI * 0.36, 0, Math.PI * 0.95);
  head.add(haloRing);

  // Slightly lower upper bangs framing the sparkling anime eyes cleanly
  for (const [bx, bz, rotZ, rotX, len] of [
    [-0.088, 0.158, 0.18, -0.22, 0.165],
    [-0.03, 0.172, 0.06, -0.26, 0.145],
    [0.03, 0.172, -0.06, -0.26, 0.145],
    [0.088, 0.158, -0.18, -0.22, 0.165],
  ] as const) {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.048, len, 8), hairMat);
    bang.position.set(bx, 0.228, bz);
    bang.rotation.set(Math.PI + rotX, 0, rotZ);
    bang.scale.set(1.1, 1, 0.46);
    head.add(bang);
  }
  for (const side of [-1, 1]) {
    const sideLock = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.28, 8), hairMat);
    sideLock.position.set(side * 0.165, 0.10, 0.06);
    sideLock.rotation.set(Math.PI - 0.12, 0, side * -0.14);
    sideLock.scale.set(0.85, 1, 0.65);
    addAnimeOutline(sideLock, 1.07, isGhost);
    head.add(sideLock);
  }

  // Iconic Expressive Horse Ears (layered outer fur + soft pink inner ear!)
  const makeEar = (side: -1 | 1): THREE.Group => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.108, 0.315, 0.015);
    ear.rotation.set(-0.14, side * -0.16, side * -0.22);

    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.21, 10), hairMat);
    outer.position.y = 0.095;
    outer.scale.set(0.88, 1, 0.62);
    addAnimeOutline(outer, 1.075, isGhost);
    ear.add(outer);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.145, 8), innerEarMat);
    inner.position.set(0, 0.088, 0.022);
    inner.scale.set(0.8, 1, 0.35);
    ear.add(inner);

      // Subtle decorative ear band ribbon sitting snugly on the right ear base
    if (side === 1) {
      const earRibbon = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 6, 12), accentMat);
      earRibbon.rotation.x = Math.PI * 0.5;
      earRibbon.position.y = 0.06;
      ear.add(earRibbon);
    }

    head.add(ear);
    return ear;
  };
  const earLeft = makeEar(-1);
  const earRight = makeEar(1);

  // Connected articulated ponytail anchored cleanly at the back of the head!
  const ponytailRoot = new THREE.Group();
  ponytailRoot.position.set(0, 0.215, -0.175);
  const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.022, 8, 14), accentMat);
  hairTie.rotation.x = Math.PI * 0.15;
  addAnimeOutline(hairTie, 1.08, isGhost);
  ponytailRoot.add(hairTie);

  const ponytailSegs = createFlowingChain(
    ponytailRoot,
    hairMat,
    [0.064, 0.088, 0.078, 0.048, 0.012],
    [0.14, 0.19, 0.2, 0.16],
    [0.16, 0.08, -0.04, -0.08],
    isGhost,
    0.96,
    1.1,
  );
  head.add(ponytailRoot);

  // Sculpted Arms
  const makeArm = (side: -1 | 1): { upper: THREE.Group; lower: THREE.Group } => {
    const upper = new THREE.Group();
    upper.position.set(side * 0.21, 0.33, 0);

    const shoulderPuff = new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 10), primaryMat);
    addAnimeOutline(shoulderPuff, 1.06, isGhost);
    upper.add(shoulderPuff);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.2, 6, 10), skinMat);
    upperArm.position.y = -0.135;
    addAnimeOutline(upperArm, 1.065, isGhost);
    upper.add(upperArm);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.125, 10), primaryMat);
    sleeve.position.y = -0.055;
    addAnimeOutline(sleeve, 1.065, isGhost);
    upper.add(sleeve);

    const sleeveTrim = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.01, 6, 12), whiteMat);
    sleeveTrim.rotation.x = Math.PI / 2;
    sleeveTrim.position.y = -0.115;
    upper.add(sleeveTrim);

    const lower = new THREE.Group();
    lower.position.y = -0.255;

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
    lower.add(elbow);

    const foreMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.185, 6, 10), skinMat);
    foreMesh.position.y = -0.11;
    addAnimeOutline(foreMesh, 1.065, isGhost);
    lower.add(foreMesh);

    const wristBand = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.042, 0.05, 10), accentMat);
    wristBand.position.y = -0.19;
    lower.add(wristBand);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.047, 10, 8), whiteMat);
    glove.position.y = -0.235;
    glove.scale.set(0.95, 1.05, 0.85);
    addAnimeOutline(glove, 1.07, isGhost);
    lower.add(glove);

    upper.add(lower);
    chest.add(upper);
    return { upper, lower };
  };
  const armLPair = makeArm(-1);
  const armRPair = makeArm(1);

  // Sculpted Athletic Legs + High Racing Socks + Detailed Sneakers
  const makeLeg = (
    side: -1 | 1,
  ): { thigh: THREE.Group; shin: THREE.Group; foot: THREE.Group } => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.095, -0.04, 0);

    const thighMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.058, 0.4, 12),
      skinMat,
    );
    thighMesh.position.y = -0.2;
    thighMesh.castShadow = !isGhost;
    addAnimeOutline(thighMesh, 1.06, isGhost);
    thigh.add(thighMesh);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), skinMat);
    kneeCap.position.y = -0.4;
    thigh.add(kneeCap);

    const shin = new THREE.Group();
    shin.position.y = -0.4;

    // Upper calf skin strip peeking above racing sock
    const upperCalf = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.054, 0.1, 10), skinMat);
    upperCalf.position.y = -0.04;
    shin.add(upperCalf);

    // High-top striped racing sock
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.043, 0.34, 12), darkMat);
    sock.position.y = -0.245;
    sock.castShadow = !isGhost;
    addAnimeOutline(sock, 1.065, isGhost);
    shin.add(sock);

    const sockBand1 = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 6, 14), accentMat);
    sockBand1.rotation.x = Math.PI / 2;
    sockBand1.position.y = -0.095;
    shin.add(sockBand1);

    const sockBand2 = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.008, 6, 14), whiteMat);
    sockBand2.rotation.x = Math.PI / 2;
    sockBand2.position.y = -0.125;
    shin.add(sockBand2);

    // Multi-part athletic running shoe
    const foot = new THREE.Group();
    foot.position.y = -0.43;

    const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.135, 6, 10), shoeMat);
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.position.set(0, -0.015, 0.055);
    shoeUpper.scale.set(1.0, 1.0, 0.78);
    shoeUpper.castShadow = !isGhost;
    addAnimeOutline(shoeUpper, 1.065, isGhost);
    foot.add(shoeUpper);

    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.036, 0.245), whiteMat);
    shoeSole.position.set(0, -0.048, 0.055);
    foot.add(shoeSole);

    const shoeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.024, 0.1), primaryMat);
    shoeStripe.position.set(0, -0.018, 0.06);
    foot.add(shoeStripe);

    shin.add(foot);
    thigh.add(shin);
    hips.add(thigh);
    return { thigh, shin, foot };
  };
  const legLPair = makeLeg(-1);
  const legRPair = makeLeg(1);

  // Sleek swirling anime Zone/Slingshot energy rings (replaces the ugly giant white cone!)
  const auraGroup = new THREE.Group();
  auraGroup.position.y = 0.9;
  root.add(auraGroup);

  const auraMatA = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const auraRingA = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.028, 6, 32, Math.PI * 1.45), auraMatA);
  auraRingA.rotation.x = Math.PI * 0.42;
  auraGroup.add(auraRingA);

  const auraMatB = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const auraRingB = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.022, 6, 28, Math.PI * 1.3), auraMatB);
  auraRingB.rotation.set(Math.PI * 0.35, 0, Math.PI * 0.7);
  auraGroup.add(auraRingB);

  // Subtle slipstream / corner-lean ground indicator ring
  const draftRing = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.62, 32),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  draftRing.rotation.x = -Math.PI / 2;
  draftRing.position.y = 0.05;
  root.add(draftRing);

  return {
    root,
    bodyPivot,
    hips,
    chest,
    head,
    earLeft,
    earRight,
    ponytailRoot,
    ponytailSegs,
    tailRoot,
    tailSegs,
    ribbonLeft,
    ribbonRight,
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
    auraGroup,
    auraRingA,
    auraRingB,
    draftRing,
    contactShadow,
    hairSpringAngle: 0,
    hairSpringVel: 0,
    tailSpringYaw: 0,
    tailSpringYawVel: 0,
    vrm: null,
    ownedTextures,
  };
};

export interface RunnerViewPool {
  updateAll(runners: readonly RunnerSnapshot[], dt: number, elapsedSec: number): void;
  updateGhost(pos: { x: number; y: number; z: number } | null, headingYaw: number, stridePhase: number): void;
  loadCustomVrm(url: string): Promise<boolean>;
  dispose(): void;
}

export const createRunnerViewPool = (scene: THREE.Scene): RunnerViewPool => {
  const rigs = new Map<string, ArticulatedRig>();
  const ghostRig = buildArticulatedRig(0xe0f2fe, 0x38bdf8, 0, true);
  ghostRig.root.visible = false;
  scene.add(ghostRig.root);

  const getOrCreate = (r: RunnerSnapshot, index: number): ArticulatedRig => {
    const existing = rigs.get(r.id);
    if (existing) return existing;
    const bib = r.isPlayer ? 1 : index + 1;
    const rig = buildArticulatedRig(r.colorHex, r.accentHex, bib, false);
    scene.add(rig.root);
    rigs.set(r.id, rig);
    return rig;
  };

  const applyPose = (
    rig: ArticulatedRig,
    speed: number,
    stridePhase: number,
    leanAngle: number,
    staminaRatio: number,
    modeTag: RunnerSnapshot['locomotion']['tag'],
    aeroTag: RunnerSnapshot['aero']['tag'],
    dt: number,
    elapsedSec: number,
    runnerOffset: number,
  ): void => {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const speedNorm = Math.min(1.25, speed / 20.5);
    const isIdle = speed < 0.45;
    const isSpurt = modeTag === 'last_spurt' || modeTag === 'zone';
    const isBonk = modeTag === 'bonk';

    if (isIdle) {
      // Energetic starting-grid athletic ready stance (breathing + gentle sway)
      const breath = Math.sin(elapsedSec * 2.6 + runnerOffset);
      rig.bodyPivot.position.y = -0.05 + breath * 0.008;
      rig.bodyPivot.rotation.set(0.14, 0, 0);
      rig.hips.position.y = 0.94;
      rig.chest.rotation.set(0.08 + breath * 0.02, 0.06, 0);
      rig.head.rotation.set(-0.16, -0.06, 0);

      // Staggered sprinter ready legs (left slightly forward, knees soft)
      rig.legL.rotation.set(-0.26, 0, 0);
      rig.shinL.rotation.set(0.32, 0, 0);
      rig.footL.rotation.set(-0.06, 0, 0);
      rig.legR.rotation.set(0.18, 0, 0);
      rig.shinR.rotation.set(0.28, 0, 0);
      rig.footR.rotation.set(-0.26, 0, 0);

      // Poised bent arms
      rig.armL.rotation.set(0.26, 0, 0.14);
      rig.foreArmL.rotation.set(-0.85, 0, 0);
      rig.armR.rotation.set(-0.28, 0, -0.14);
      rig.foreArmR.rotation.set(-0.92, 0, 0);
    } else {
      const swingAmp = Math.min(1.18, 0.22 + speedNorm * 0.9);
      const bob = Math.abs(Math.sin(stridePhase)) * (0.04 + speedNorm * 0.11);
      rig.bodyPivot.position.y = bob;

      const forwardPitch = isBonk
        ? 0.36 + Math.sin(elapsedSec * 9) * 0.05
        : isSpurt
          ? 0.32
          : 0.1 + speedNorm * 0.18;
      rig.bodyPivot.rotation.set(forwardPitch, 0, -leanAngle);

      const fatigue = Math.max(0, 1 - staminaRatio);
      const breathAmp = 0.012 + fatigue * 0.032 + (isBonk ? 0.04 : 0);
      rig.chest.position.y = 0.09 + Math.sin(elapsedSec * (4.5 + fatigue * 7.5)) * breathAmp;
      rig.chest.rotation.set(0, Math.sin(stridePhase) * (0.08 + speedNorm * 0.13), 0);
      rig.head.rotation.set(-forwardPitch * 0.72, -rig.chest.rotation.y * 0.55, leanAngle * 0.3);

      const sinP = Math.sin(stridePhase);
      const cosP = Math.cos(stridePhase);
      rig.legL.rotation.set(-sinP * swingAmp, 0, 0);
      rig.legR.rotation.set(sinP * swingAmp, 0, 0);
      rig.shinL.rotation.set(Math.max(0.14, (cosP * 0.5 + 0.5) * swingAmp * 1.18), 0, 0);
      rig.shinR.rotation.set(Math.max(0.14, (-cosP * 0.5 + 0.5) * swingAmp * 1.18), 0, 0);
      rig.footL.rotation.set(sinP * 0.28, 0, 0);
      rig.footR.rotation.set(-sinP * 0.28, 0, 0);

      rig.armL.rotation.set(sinP * swingAmp * 0.9, 0, 0.08);
      rig.armR.rotation.set(-sinP * swingAmp * 0.9, 0, -0.08);
      rig.foreArmL.rotation.set(-(0.95 + speedNorm * 0.5), 0, 0);
      rig.foreArmR.rotation.set(-(0.95 + speedNorm * 0.5), 0, 0);
    }

    // Spring-damper wind physics flowing along connected multi-segment ponytail, tail, & ribbons
    const targetLift = isIdle ? 0.1 : Math.min(0.95, speedNorm * 0.72 + (isSpurt ? 0.22 : 0));
    const hairForce = (targetLift - rig.hairSpringAngle) * 38 - rig.hairSpringVel * 6.4;
    rig.hairSpringVel += hairForce * safeDt;
    rig.hairSpringAngle += rig.hairSpringVel * safeDt;

    const flutter = Math.sin(elapsedSec * (isIdle ? 2.4 : 10 + speedNorm * 14) + runnerOffset) *
      (isIdle ? 0.035 : 0.075 + speedNorm * 0.1);

    // POSITIVE X rotation sweeps a -Y downward child chain strictly BACKWARD (-Z) — zero clipping into chest!
    const liftAngle = +(0.26 + rig.hairSpringAngle * 0.85);
    rig.ponytailRoot.rotation.set(liftAngle, Math.sin(elapsedSec * 4 + runnerOffset) * 0.06, 0);
    rig.ponytailSegs.forEach((seg, i) => {
      seg.pivot.rotation.x =
        seg.basePitch * (1 - Math.min(0.75, speedNorm * 0.6)) +
        flutter * (0.45 + i * 0.3) +
        speedNorm * 0.04;
    });

    const targetTailYaw = Math.max(-0.45, Math.min(0.45, -leanAngle * 1.1));
    const tailForce = (targetTailYaw - rig.tailSpringYaw) * 28 - rig.tailSpringYawVel * 5.0;
    rig.tailSpringYawVel += tailForce * safeDt;
    rig.tailSpringYaw += rig.tailSpringYawVel * safeDt;

    rig.tailRoot.rotation.set(
      +(0.32 + rig.hairSpringAngle * 0.72),
      rig.tailSpringYaw + Math.sin(elapsedSec * 3.1 + runnerOffset) * 0.08,
      0,
    );
    rig.tailSegs.forEach((seg, i) => {
      seg.pivot.rotation.x =
        seg.basePitch * (1 - Math.min(0.7, speedNorm * 0.55)) +
        flutter * (0.4 + i * 0.28);
    });

    // Twin collar ribbons stream strictly BACKWARD behind the shoulders
    rig.ribbonLeft.forEach((seg, i) => {
      seg.pivot.rotation.x =
        i === 0
          ? +(0.22 + rig.hairSpringAngle * 0.92) + flutter * 0.45
          : flutter * (0.55 + i * 0.35) + speedNorm * 0.05;
    });
    rig.ribbonRight.forEach((seg, i) => {
      seg.pivot.rotation.x =
        i === 0
          ? +(0.24 + rig.hairSpringAngle * 0.96) - flutter * 0.4
          : -flutter * (0.55 + i * 0.35) + speedNorm * 0.05;
    });

    // Ears expressively perked when fast, drooped slightly when tired/bonked
    const earPitch = isBonk ? 0.48 : isIdle ? -0.1 : -0.22 - speedNorm * 0.15;
    rig.earLeft.rotation.x = earPitch + Math.sin(elapsedSec * 5 + runnerOffset) * 0.04;
    rig.earRight.rotation.x = earPitch - Math.sin(elapsedSec * 5.7 + runnerOffset) * 0.04;

    // Ground contact shadow softens as feet lift mid-stride
    const shadowMat = rig.contactShadow.material as THREE.MeshBasicMaterial;
    if (shadowMat.opacity > 0) {
      shadowMat.opacity = isIdle ? 0.32 : Math.max(0.16, 0.3 - rig.bodyPivot.position.y * 0.6);
    }

    // Sleek swirling anime Zone / Slingshot / Spurt aura rings
    const matA = rig.auraRingA.material as THREE.MeshBasicMaterial;
    const matB = rig.auraRingB.material as THREE.MeshBasicMaterial;
    if (modeTag === 'zone') {
      matA.color.setHex(0x38bdf8);
      matB.color.setHex(0xfef08a);
      matA.opacity = 0.72 + Math.sin(elapsedSec * 18) * 0.16;
      matB.opacity = 0.62;
      rig.auraRingA.rotation.z += safeDt * 7.5;
      rig.auraRingB.rotation.z -= safeDt * 9.0;
      rig.auraGroup.position.y = 0.75 + Math.sin(elapsedSec * 10) * 0.25;
    } else if (aeroTag === 'slingshot_burst') {
      matA.color.setHex(0xfef08a);
      matB.color.setHex(0x38bdf8);
      matA.opacity = 0.65;
      matB.opacity = 0.45;
      rig.auraRingA.rotation.z += safeDt * 10;
      rig.auraRingB.rotation.z -= safeDt * 8;
      rig.auraGroup.position.y = 0.85;
    } else if (modeTag === 'last_spurt') {
      matA.color.setHex(0xf97316);
      matB.color.setHex(0xfde047);
      matA.opacity = 0.48 + Math.sin(elapsedSec * 16) * 0.12;
      matB.opacity = 0.32;
      rig.auraRingA.rotation.z += safeDt * 6;
      rig.auraRingB.rotation.z -= safeDt * 5;
      rig.auraGroup.position.y = 0.7;
    } else {
      matA.opacity = 0;
      matB.opacity = 0;
    }

    // Subtle ground ring for drafting / corner lean
    const ringMat = rig.draftRing.material as THREE.MeshBasicMaterial;
    if (aeroTag === 'drafting') {
      ringMat.color.setHex(0x38bdf8);
      ringMat.opacity = 0.6 + Math.sin(elapsedSec * 12) * 0.16;
    } else if (modeTag === 'corner_lean') {
      ringMat.color.setHex(0xfacc15);
      ringMat.opacity = 0.55;
    } else {
      ringMat.opacity = 0;
    }

    // Optional real VRM bone & SpringBone update hook
    if (rig.vrm) {
      const humanoid = rig.vrm.humanoid;
      const spine = humanoid.getNormalizedBoneNode('spine');
      if (spine) spine.rotation.x = isIdle ? 0.1 : 0.25;
      const lUpperLeg = humanoid.getNormalizedBoneNode('leftUpperLeg');
      const rUpperLeg = humanoid.getNormalizedBoneNode('rightUpperLeg');
      const sinP = Math.sin(stridePhase);
      if (lUpperLeg) lUpperLeg.rotation.x = -sinP * 0.85;
      if (rUpperLeg) rUpperLeg.rotation.x = sinP * 0.85;
      if (rig.vrm.springBoneManager) {
        rig.vrm.update(safeDt);
      }
    }
  };

  return {
    updateAll(runners, dt, elapsedSec) {
      for (let i = 0; i < runners.length; i++) {
        const r = runners[i]!;
        const rig = getOrCreate(r, i);
        rig.root.position.set(r.worldPos.x, r.worldPos.y, r.worldPos.z);
        rig.root.rotation.set(0, r.headingYaw as number, 0);
        const staminaRatio = (r.stamina as number) / Math.max(1, r.staminaMax as number);
        applyPose(
          rig,
          r.speed as number,
          r.stridePhase as number,
          r.leanAngle as number,
          staminaRatio,
          r.locomotion.tag,
          r.aero.tag,
          dt,
          elapsedSec,
          i * 1.13,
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
      applyPose(ghostRig, 18, stridePhase, 0, 1, 'cruising', 'clean_air', 0.016, 0, 0);
    },

    async loadCustomVrm(url: string): Promise<boolean> {
      try {
        const loader = new GLTFLoader();
        loader.register((parser) => new VRMLoaderPlugin(parser));
        const gltf = await loader.loadAsync(url);
        const vrm = gltf.userData.vrm as VRM | undefined;
        if (!vrm) return false;
        VRMUtils.removeUnnecessaryVertices(gltf.scene);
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
