import * as THREE from 'three';

export type CharacterArchetypeId = 'ponytail' | 'twintails' | 'long_wave' | 'bob_sidetail';

export interface CharacterArchetype {
  readonly id: CharacterArchetypeId;
  readonly hasTiara: boolean;
  readonly hasEarBow: boolean;
  readonly hasSideBraid: boolean;
  readonly earScale: number;
  readonly skirtLength: number;
}

export const CHARACTER_ARCHETYPES: readonly CharacterArchetype[] = [
  {
    id: 'ponytail',
    hasTiara: false,
    hasEarBow: true,
    hasSideBraid: false,
    earScale: 1.0,
    skirtLength: 0.295,
  },
  {
    id: 'twintails',
    hasTiara: false,
    hasEarBow: true,
    hasSideBraid: false,
    earScale: 0.96,
    skirtLength: 0.285,
  },
  {
    id: 'long_wave',
    hasTiara: true,
    hasEarBow: false,
    hasSideBraid: true,
    earScale: 1.02,
    skirtLength: 0.305,
  },
  {
    id: 'bob_sidetail',
    hasTiara: false,
    hasEarBow: true,
    hasSideBraid: false,
    earScale: 0.98,
    skirtLength: 0.28,
  },
];

/**
 * Generates a sculpted Uma Musume-style anime head mesh:
 * - Soft rounded upper cranium
 * - Flatter delicate front cheek plane (so eyes read crisply, never bulging outward!)
 * - Graceful tapered V-chin jawline
 * - Subtle cute anime nose bridge protrusion in side profile
 * - Exact frontal planar UV mapping on the face region (u=0.5, v=0.5 facing +Z)
 *   so 1024x1024 eyes/lashes/blush/mouth align pixel-perfectly with zero polar distortion!
 */
export const createAnimeHeadGeometry = (): THREE.BufferGeometry => {
  const segW = 36;
  const segH = 28;
  // Build base sphere oriented so seam is straight behind (-Z)
  const geo = new THREE.SphereGeometry(0.145, segW, segH);
  geo.rotateY(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const tmp = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    tmp.fromBufferAttribute(pos, i);
    const nx = tmp.x / 0.145;
    const ny = tmp.y / 0.145;
    const nz = tmp.z / 0.145;

    let x = tmp.x * 0.98;
    let y = tmp.y * 1.02;
    let z = tmp.z * 0.96;

    // 1. Gently taper lower half into a cute delicate anime V-jaw & chin
    if (ny < 0.08) {
      const jawT = Math.min(1, (0.08 - ny) / 1.08);
      const ease = jawT * jawT * (3 - 2 * jawT);
      x *= 1.0 - ease * 0.42;
      // Slightly pull front jaw forward into a sweet soft chin tip
      if (nz > -0.15) {
        const frontMask = Math.max(0, (nz + 0.15) / 1.15);
        z += Math.sin(jawT * Math.PI * 0.85) * 0.015 * frontMask;
      }
      // Subtle downward chin elongation
      y -= ease * 0.018 * Math.max(0, nz * 0.8 + 0.2);
    }

    // 2. Softly flatten front eye/cheek plane so jewel eyes don't look pasted onto a balloon
    if (nz > 0.25 && ny > -0.45 && ny < 0.48) {
      const flatMask = ((nz - 0.25) / 0.75) * (1 - Math.abs(ny) * 0.75);
      z -= flatMask * 0.011;
    }

    // 3. Cute subtle sculpted anime nose bridge visible in 90° side profile!
    if (nz > 0.55) {
      const noseX = Math.exp(-Math.pow(nx / 0.16, 2));
      const noseY = Math.exp(-Math.pow((ny + 0.22) / 0.15, 2));
      const nosePeak = noseX * noseY * Math.max(0, (nz - 0.55) / 0.45);
      z += nosePeak * 0.0165;
      // Tiny chin recess (philtrum/mouth hollow) right below nose tip
      const mouthHollow =
        Math.exp(-Math.pow(nx / 0.28, 2)) * Math.exp(-Math.pow((ny + 0.5) / 0.14, 2));
      z -= mouthHollow * 0.0045;
    }

    // 4. Slight cranium volume on top-back for balanced anime head silhouette
    if (ny > 0.2 && nz < 0.2) {
      z -= 0.008 * Math.max(0, ny - 0.2) * Math.max(0, -nz);
      y += 0.006 * Math.max(0, ny - 0.2);
    }

    // Shift center so chin sits cleanly around y = 0.015 above head pivot
    pos.setXYZ(i, x, y + 0.132, z);

    // Keep standard spherical UV on back, clean frontal projection on front hemisphere
    if (nz > 0.0) {
      const u = 0.5 + (x / 0.145) * 0.34;
      const v = 0.5 + ((y - 0.0) / 0.145) * 0.34;
      uv.setXY(i, u, v);
    }
  }

  geo.computeVertexNormals();
  return geo;
};

/**
 * Generates a smooth, continuous, zero-seam tapered hair ribbon lock along a 3D curve.
 * Eliminates all stacked-bulb / sausage-bead artifacts!
 * Width tapers naturally from root/mid-volume to a fine pointed anime tip.
 * Cross-section is a slightly arched diamond-lens so MToon lighting & Angel Ring read silky.
 */
export const createRibbonHairGeometry = (
  points: readonly THREE.Vector3[],
  widthProfile: (t: number) => number,
  thicknessProfile: (t: number) => number,
  lengthSegments = 24,
  radialSegments = 10,
): THREE.BufferGeometry => {
  const curve = new THREE.CatmullRomCurve3([...points], false, 'centripetal', 0.5);
  const frames = curve.computeFrenetFrames(lengthSegments, false);
  const upHint = new THREE.Vector3(0, 1, 0);
  const sideDir = new THREE.Vector3();
  const outDir = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const center = new THREE.Vector3();

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= lengthSegments; i++) {
    const t = i / lengthSegments;
    curve.getPointAt(t, center);
    curve.getTangentAt(t, tangent).normalize();

    // Stable ribbon framing avoiding Frenet twist flips
    sideDir.crossVectors(upHint, tangent);
    if (sideDir.lengthSq() < 0.001) {
      sideDir.copy(frames.normals[i]!);
    } else {
      sideDir.normalize();
    }
    outDir.crossVectors(tangent, sideDir).normalize();

    const w = Math.max(0.002, widthProfile(t));
    const th = Math.max(0.002, thicknessProfile(t));

    for (let j = 0; j <= radialSegments; j++) {
      const ang = (j / radialSegments) * Math.PI * 2;
      // Arched silky cross-section (subtle central spine ridge!)
      const cs = Math.cos(ang);
      const sn = Math.sin(ang);
      const ridge = Math.sign(sn) * Math.pow(Math.abs(sn), 0.78);
      const px = center.x + sideDir.x * cs * w + outDir.x * ridge * th;
      const py = center.y + sideDir.y * cs * w + outDir.y * ridge * th;
      const pz = center.z + sideDir.z * cs * w + outDir.z * ridge * th;
      positions.push(px, py, pz);
      uvs.push(j / radialSegments, 1.0 - t);
    }
  }

  const ring = radialSegments + 1;
  for (let i = 0; i < lengthSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ring + j;
      const b = (i + 1) * ring + j;
      const c = (i + 1) * ring + (j + 1);
      const d = i * ring + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
};

/**
 * Generates a continuous, seamless, pleated anime racing skirt geometry.
 * Stores rest positions for real-time smooth vertex thigh-clearance deflection (0% clipping, 0 gaps!).
 */
export interface ContinuousSkirtMeshData {
  readonly geometry: THREE.BufferGeometry;
  readonly restPositions: Float32Array;
  readonly radialAngles: Float32Array;
  readonly normalizedHeights: Float32Array;
}

export const createContinuousPleatedSkirtGeometry = (
  pleatCount = 16,
  topRadiusX = 0.138,
  topRadiusZ = 0.114,
  botRadiusX = 0.305,
  botRadiusZ = 0.275,
  height = 0.295,
): ContinuousSkirtMeshData => {
  const segR = pleatCount * 6; // 96 radial verts for razor-sharp knife pleats!
  const segY = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const angles: number[] = [];
  const heights: number[] = [];

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY; // 0 = waist, 1 = hem
    const flare = Math.pow(v, 0.88);
    const rx = topRadiusX + (botRadiusX - topRadiusX) * flare;
    const rz = topRadiusZ + (botRadiusZ - topRadiusZ) * flare;
    // Slight tulip arch curvature
    const y = 0.052 - v * height;

    for (let ix = 0; ix <= segR; ix++) {
      const u = ix / segR;
      const ang = u * Math.PI * 2; // 0 = +Z front
      // Crisp pleated accordion wave ramping smoothly from waist to hem
      const pleatPhase = u * pleatCount * Math.PI * 2;
      const knifeWave = Math.sin(pleatPhase) * 0.72 + Math.sin(pleatPhase * 2) * 0.2;
      const pleatAmp = 0.005 + v * 0.022;
      const rMod = 1.0 + knifeWave * (pleatAmp / Math.max(0.12, rx));

      const x = Math.sin(ang) * rx * rMod;
      const z = Math.cos(ang) * rz * rMod;
      // Subtle hem scallop dipping slightly down at pleat crests
      const yScallop = y - v * knifeWave * 0.007;

      positions.push(x, yScallop, z);
      uvs.push(u, 1.0 - v);
      angles.push(ang);
      heights.push(v);
    }
  }

  const ring = segR + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segR; ix++) {
      const a = iy * ring + ix;
      const b = (iy + 1) * ring + ix;
      const c = (iy + 1) * ring + (ix + 1);
      const d = iy * ring + (ix + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  const posArr = new Float32Array(positions);
  geometry.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return {
    geometry,
    restPositions: new Float32Array(positions),
    radialAngles: new Float32Array(angles),
    normalizedHeights: new Float32Array(heights),
  };
};

/**
 * Sleek sculpted anime athletic sprint shoe (rounded toe box, curved instep, raised heel counter).
 * Replaces boxy primitive blocks!
 */
export const createRunningShoeGeometry = (): THREE.BufferGeometry => {
  const segZ = 14;
  const segR = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // z goes from -0.056 (heel) to +0.168 (toe tip)
  for (let iz = 0; iz <= segZ; iz++) {
    const t = iz / segZ; // 0 = heel, 1 = toe
    const z = -0.056 + t * 0.224;

    // Width narrows smoothly at toe tip and heel cup
    const widthProfile =
      t < 0.2
        ? 0.036 + (t / 0.2) * 0.01
        : t < 0.72
          ? 0.046 + Math.sin(((t - 0.2) / 0.52) * Math.PI) * 0.005
          : Math.max(0.012, 0.046 * Math.cos(((t - 0.72) / 0.28) * Math.PI * 0.44));

    // Upper height drops gracefully from ankle collar/tongue down to sleek aero toe box
    const topY =
      t < 0.28
        ? 0.045 + Math.sin((t / 0.28) * Math.PI * 0.5) * 0.012
        : t < 0.55
          ? 0.057 - ((t - 0.28) / 0.27) * 0.024
          : 0.033 - ((t - 0.55) / 0.45) * 0.022;

    // Slight upturned sprint rocker curve under forefoot toe-off!
    const bottomY = -0.042 + (t > 0.74 ? Math.pow((t - 0.74) / 0.26, 2) * 0.016 : 0);

    for (let ir = 0; ir <= segR; ir++) {
      const ang = (ir / segR) * Math.PI * 2;
      const cs = Math.cos(ang);
      const sn = Math.sin(ang);
      const x = cs * widthProfile;
      // Flat bottom sole, rounded sculpted upper vamp
      const y = sn >= 0 ? bottomY + (topY - bottomY) * (0.45 + Math.pow(sn, 0.75) * 0.55) : bottomY + (topY - bottomY) * 0.45 * (1 + sn);
      positions.push(x, y, z);
      uvs.push(ir / segR, t);
    }
  }

  const ring = segR + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ir = 0; ir < segR; ir++) {
      const a = iz * ring + ir;
      const b = (iz + 1) * ring + ir;
      const c = (iz + 1) * ring + (ir + 1);
      const d = iz * ring + (ir + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
};

/**
 * Generates an expressive sculpted anime hand (tapered mitten palm + angled thumb).
 * Much livelier silhouette in close-ups and sprint profiles than plain egg spheres!
 */
export const createExpressiveHandGroup = (
  side: -1 | 1,
  handMat: THREE.Material,
  outlineColor: number,
  addOutline: (m: THREE.Mesh, hex: number, kind: 'skin' | 'cloth', skip: boolean, s?: number) => void,
  isGhost: boolean,
): THREE.Group => {
  const hand = new THREE.Group();
  // Palm tapered toward blade-like fingertips
  const palmGeo = new THREE.CapsuleGeometry(0.022, 0.04, 6, 10);
  const palm = new THREE.Mesh(palmGeo, handMat);
  palm.position.set(0, -0.024, 0.004);
  palm.scale.set(0.68, 1.05, 1.15);
  palm.rotation.x = 0.08;
  addOutline(palm, outlineColor, 'cloth', isGhost, 0.68);
  hand.add(palm);

  // Subtle curved fingers (index-to-pinky silhouette fanned slightly forward)
  const fingerOffsets = [
    [0.018, 0.046],
    [0.006, 0.052],
    [-0.006, 0.05],
    [-0.017, 0.042],
  ] as const;
  for (let i = 0; i < fingerOffsets.length; i++) {
    const [fz, flen] = fingerOffsets[i]!;
    const fGeo = new THREE.CapsuleGeometry(0.0062, flen * 0.56, 4, 6);
    const finger = new THREE.Mesh(fGeo, handMat);
    finger.position.set(side * -0.003, -0.058 - flen * 0.25, fz);
    finger.rotation.x = -0.18;
    finger.rotation.z = side * -0.08;
    hand.add(finger);
  }

  // Distinct thumb extending forward-inward
  const thumbGeo = new THREE.CapsuleGeometry(0.0075, 0.028, 4, 6);
  const thumb = new THREE.Mesh(thumbGeo, handMat);
  thumb.position.set(side * -0.01, -0.026, 0.026);
  thumb.rotation.set(-0.55, 0, side * -0.22);
  hand.add(thumb);

  return hand;
};

/**
 * Generates curved tapered wind-ribbon trail geometry for Zone / Last Spurt VFX.
 */
export const createWindRibbonGeometry = (length = 1.8): THREE.BufferGeometry => {
  const segs = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = -t * length;
    const halfW = Math.sin(t * Math.PI) * 0.048 + 0.004;
    const archY = Math.sin(t * Math.PI * 1.4) * 0.06;
    positions.push(-halfW, archY, z, halfW, archY, z);
    uvs.push(0, t, 1, t);
    if (i < segs) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
};
