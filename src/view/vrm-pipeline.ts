import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  type VRM,
  type VRMHumanBoneName,
  MToonMaterial,
  VRMLoaderPlugin,
  VRMUtils,
} from '@pixiv/three-vrm';
import type { ComputedGaitPose } from './gait-solver';
import {
  applyCc0LocomotionToVrm,
  ensureCc0MotionBundle,
  getCachedCc0MotionBundle,
} from './cc0-motion';
import {
  applyExpressionToVrm,
  applyWindToVrmSpringBones,
  tuneLoadedVrmSpringBones,
  type ExpressionState,
  type SpringWindResult,
} from './spring-expression';

export interface VrmCharacterSpec {
  readonly id: string;
  readonly file: string;
  readonly displayName: string;
  readonly license: string;
  readonly archetypeIndex: number;
}

export const BUNDLED_VRM_CAST: readonly VrmCharacterSpec[] = [
  {
    id: 'shino',
    file: '/assets/characters/Sendagaya_Shino.vrm',
    displayName: 'Sendagaya Shino',
    license: 'CC0-1.0',
    archetypeIndex: 0,
  },
  {
    id: 'victoria',
    file: '/assets/characters/Victoria_Rubin.vrm',
    displayName: 'Victoria Rubin',
    license: 'CC0-1.0',
    archetypeIndex: 1,
  },
  {
    id: 'vita',
    file: '/assets/characters/Vita.vrm',
    displayName: 'Vita',
    license: 'CC0-1.0',
    archetypeIndex: 2,
  },
  {
    id: 'vivi',
    file: '/assets/characters/Vivi.vrm',
    displayName: 'Vivi',
    license: 'CC0-1.0',
    archetypeIndex: 3,
  },
];

export interface VrmInstanceHandle {
  readonly vrm: VRM;
  readonly host: THREE.Group;
  readonly baseHipY: number;
  readonly heightScale: number;
  readonly shoeSoleOffset: number;
  readonly toeLeftNode: THREE.Object3D | null;
  readonly toeRightNode: THREE.Object3D | null;
  readonly headTopNode: THREE.Object3D | null;
  readonly mixer: THREE.AnimationMixer;
  customAction: THREE.AnimationAction | null;
}

/**
 * Official Mixamo bone name -> VRM 1.0 Normalized Humanoid Bone Name mapping.
 */
const MIXAMO_VRM_RIG_MAP: Readonly<Record<string, VRMHumanBoneName>> = {
  mixamorigHips: 'hips',
  mixamorigSpine: 'spine',
  mixamorigSpine1: 'chest',
  mixamorigSpine2: 'upperChest',
  mixamorigNeck: 'neck',
  mixamorigHead: 'head',
  mixamorigLeftShoulder: 'leftShoulder',
  mixamorigLeftArm: 'leftUpperArm',
  mixamorigLeftForeArm: 'leftLowerArm',
  mixamorigLeftHand: 'leftHand',
  mixamorigRightShoulder: 'rightShoulder',
  mixamorigRightArm: 'rightUpperArm',
  mixamorigRightForeArm: 'rightLowerArm',
  mixamorigRightHand: 'rightHand',
  mixamorigLeftUpLeg: 'leftUpperLeg',
  mixamorigLeftLeg: 'leftLowerLeg',
  mixamorigLeftFoot: 'leftFoot',
  mixamorigLeftToeBase: 'leftToes',
  mixamorigRightUpLeg: 'rightUpperLeg',
  mixamorigRightLeg: 'rightLowerLeg',
  mixamorigRightFoot: 'rightFoot',
  mixamorigRightToeBase: 'rightToes',
};

const bufferCache = new Map<string, Promise<ArrayBuffer>>();

const fetchCachedArrayBuffer = (url: string): Promise<ArrayBuffer> => {
  const existing = bufferCache.get(url);
  if (existing) return existing;
  const promise = fetch(url).then((res) => {
    if (!res.ok) throw new Error(`Failed to fetch VRM ${url}: ${res.status}`);
    return res.arrayBuffer();
  });
  bufferCache.set(url, promise);
  return promise;
};

/**
 * Gently polishes artist-authored VRoid MToon materials for vibrant anime outdoor contrast
 * while preserving original textures, cutouts, eyes, blush, and hair highlights!
 */
const polishVrmMToonMaterials = (
  vrm: VRM,
  hairMatcap: THREE.Texture,
  metalMatcap: THREE.Texture,
): void => {
  vrm.scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.castShadow = true;
    obj.receiveShadow = false;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!(mat instanceof MToonMaterial)) continue;
      const n = (mat.name || obj.name).toLowerCase();
      const isFace =
        n.includes('face') || n.includes('eye') || n.includes('mouth') || n.includes('brow');
      const isSkin = !isFace && (n.includes('skin') || n.includes('body'));
      const isHair = n.includes('hair');

      if (isFace) {
        mat.shadingToonyFactor = 0.8;
        mat.shadingShiftFactor = -0.14;
        mat.giEqualizationFactor = 0.72;
        mat.parametricRimLiftFactor = 0;
        mat.parametricRimColorFactor.setRGB(0.026, 0.02, 0.018);
        // Never leave pure pitch-black outlines on anime face
        if (mat.outlineColorFactor.getHex() === 0x000000) {
          mat.outlineColorFactor.setHex(0x6e4238);
        }
      } else if (isSkin) {
        mat.shadingToonyFactor = 0.82;
        mat.shadingShiftFactor = -0.08;
        mat.giEqualizationFactor = 0.62;
        mat.parametricRimLiftFactor = 0.012;
        mat.parametricRimColorFactor.setHex(0x553c35);
        mat.shadeColorFactor.lerp(new THREE.Color(0xe6a194), 0.35);
        if (mat.outlineColorFactor.getHex() === 0x000000) {
          mat.outlineColorFactor.setHex(0x6e4238);
        }
      } else if (isHair) {
        mat.shadingToonyFactor = 0.9;
        mat.giEqualizationFactor = 0.56;
        mat.parametricRimLiftFactor = 0.026;
        mat.parametricRimFresnelPowerFactor = 3.2;
        mat.parametricRimColorFactor.setHex(0x526586);
        if (!mat.matcapTexture) {
          mat.matcapTexture = hairMatcap;
          mat.matcapFactor.set(0.085, 0.09, 0.105);
        }
        if (mat.outlineColorFactor.getHex() === 0x000000) {
          mat.outlineColorFactor.setHex(0x2d223e);
        }
      } else {
        mat.shadingToonyFactor = 0.88;
        mat.giEqualizationFactor = 0.54;
        mat.parametricRimLiftFactor = 0.008;
        mat.parametricRimFresnelPowerFactor = 3.0;
        mat.parametricRimColorFactor.setHex(0x334157);
        if (n.includes('metal') && !mat.matcapTexture) {
          mat.matcapTexture = metalMatcap;
          mat.matcapFactor.set(0.6, 0.6, 0.6);
        }
        if (mat.outlineColorFactor.getHex() === 0x000000) {
          mat.outlineColorFactor.setHex(0x2d3258);
        }
      }
      mat.needsUpdate = true;
    }
  });
};

/**
 * Parses a VRM from an ArrayBuffer into a fully normalized, independently simulated VRM instance.
 */
export const createVrmInstanceFromBuffer = async (
  buffer: ArrayBuffer,
  hairMatcap: THREE.Texture,
  metalMatcap: THREE.Texture,
  targetHeightMeters = 1.62,
): Promise<VrmInstanceHandle | null> => {
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const gltf = await loader.parseAsync(buffer.slice(0), '');
  const vrm = gltf.userData.vrm as VRM | undefined;
  if (!vrm) return null;

  VRMUtils.removeUnnecessaryVertices(gltf.scene);
  if (typeof VRMUtils.combineSkeletons === 'function') {
    VRMUtils.combineSkeletons(gltf.scene);
  }
  // Crucial for VRM 0.x models: rotates vrm.scene by 180° Y so normalized bones face +Z forward!
  VRMUtils.rotateVRM0(vrm);

  polishVrmMToonMaterials(vrm, hairMatcap, metalMatcap);
  tuneLoadedVrmSpringBones(vrm);

  // Wrap inside host group so we never overwrite rotateVRM0's scene orientation
  const host = new THREE.Group();
  host.add(vrm.scene);

  // Disable frustum culling on skinned meshes so high-speed sprint limbs never vanish mid-frame
  vrm.scene.traverse((obj) => {
    if (obj instanceof THREE.SkinnedMesh || obj instanceof THREE.Mesh) {
      obj.frustumCulled = false;
    }
  });

  // Measure real standing height & normalize cleanly to athletic ~1.62m
  host.updateMatrixWorld(true);
  const bbox = new THREE.Box3().setFromObject(vrm.scene);
  const rawHeight = Math.max(0.5, bbox.max.y - bbox.min.y);
  const heightScale = targetHeightMeters / rawHeight;
  vrm.scene.scale.setScalar(heightScale);
  // Seat lowest shoe sole cleanly at y = 0 in rest pose
  host.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(vrm.scene);
  vrm.scene.position.y -= scaledBox.min.y;
  host.updateMatrixWorld(true);

  const hipsNode = vrm.humanoid.getNormalizedBoneNode('hips');
  const baseHipY = hipsNode ? hipsNode.position.y : 0.88;

  const toeLeftNode =
    vrm.humanoid.getNormalizedBoneNode('leftToes') ??
    vrm.humanoid.getNormalizedBoneNode('leftFoot');
  const toeRightNode =
    vrm.humanoid.getNormalizedBoneNode('rightToes') ??
    vrm.humanoid.getNormalizedBoneNode('rightFoot');
  const headTopNode = vrm.humanoid.getNormalizedBoneNode('head');

  // Measure real distance from toe/foot bone origin down to shoe outsole (rest pose seated at y=0)
  const restToeL = toeLeftNode ? toeLeftNode.getWorldPosition(new THREE.Vector3()).y : 0.04;
  const restToeR = toeRightNode ? toeRightNode.getWorldPosition(new THREE.Vector3()).y : 0.04;
  const shoeSoleOffset = Math.max(0.015, Math.min(0.11, (restToeL + restToeR) * 0.5));

  const mixer = new THREE.AnimationMixer(vrm.scene);

  return {
    vrm,
    host,
    baseHipY,
    heightScale,
    shoeSoleOffset,
    toeLeftNode,
    toeRightNode,
    headTopNode,
    mixer,
    customAction: null,
  };
};

export const loadBundledVrmInstance = async (
  spec: VrmCharacterSpec,
  hairMatcap: THREE.Texture,
  metalMatcap: THREE.Texture,
): Promise<VrmInstanceHandle | null> => {
  try {
    // Load the shared 59KB CC0 locomotion mocap bundle in parallel with the first VRM
    const [buf] = await Promise.all([
      fetchCachedArrayBuffer(spec.file),
      ensureCc0MotionBundle(),
    ]);
    return await createVrmInstanceFromBuffer(buf, hairMatcap, metalMatcap);
  } catch {
    return null;
  }
};

// Pre-allocated scratch math objects (ZERO per-frame heap allocations!)
const axisX = new THREE.Vector3(1, 0, 0);
const axisY = new THREE.Vector3(0, 1, 0);
const axisZ = new THREE.Vector3(0, 0, 1);
const qA = new THREE.Quaternion();
const qB = new THREE.Quaternion();
const qC = new THREE.Quaternion();
const vToeL = new THREE.Vector3();
const vToeR = new THREE.Vector3();

const setFingerCurl = (
  vrm: VRM,
  side: 'left' | 'right',
  curlRad: number,
  isVrm0: boolean,
): void => {
  // VRM0 normalized bones face -Z (left arm extends -X -> curl down toward -Y is +Z!)
  // VRM1 normalized bones face +Z (left arm extends +X -> curl down toward -Y is -Z!)
  const sgn = (side === 'left' ? -1 : 1) * (isVrm0 ? -1 : 1);
  const bones: readonly VRMHumanBoneName[] = [
    `${side}IndexProximal`,
    `${side}IndexIntermediate`,
    `${side}MiddleProximal`,
    `${side}MiddleIntermediate`,
    `${side}RingProximal`,
    `${side}RingIntermediate`,
    `${side}LittleProximal`,
    `${side}LittleIntermediate`,
  ];
  for (const b of bones) {
    const node = vrm.humanoid.getNormalizedBoneNode(b);
    if (node) node.quaternion.setFromAxisAngle(axisZ, sgn * curlRad);
  }
  const thumb = vrm.humanoid.getNormalizedBoneNode(`${side}ThumbProximal`);
  if (thumb) {
    thumb.quaternion.setFromAxisAngle(axisY, sgn * -curlRad * 0.45);
  }
};

/**
 * Full-body quaternion-based VRM 0.x / 1.0 normalized humanoid retargeting.
 * Handles VRMUtils.rotateVRM0(vrm) automatically:
 * - For VRM 0.x (`metaVersion === '0'`), normalized local space faces -Z (+X = right, -X = left).
 * - For VRM 1.0, normalized local space faces +Z (+X = left, -X = right).
 */
const planeGroundY = (
  px: number,
  pz: number,
  originX: number,
  originY: number,
  originZ: number,
  upX: number,
  upY: number,
  upZ: number,
): number => {
  const safeUpY = Math.max(0.25, upY);
  return originY - ((px - originX) * upX + (pz - originZ) * upZ) / safeUpY;
};

export const applyGaitPoseToVrm = (
  handle: VrmInstanceHandle,
  pose: ComputedGaitPose,
  expr: ExpressionState,
  wind: SpringWindResult,
  dt: number,
  groundY: number,
  speedMps: number,
  backDirX = 0,
  backDirZ = -1,
  upX = 0,
  upY = 1,
  upZ = 0,
  rootOriginX = 0,
  rootOriginZ = 0,
  elapsedSec = 0,
): void => {
  const vrm = handle.vrm;
  const hum = vrm.humanoid;
  const isVrm0 = vrm.meta?.metaVersion === '0';
  const s = isVrm0 ? -1 : 1; // flips X & Z rotation polarity cleanly between VRM0 (-Z) and VRM1 (+Z)!

  if (handle.customAction) {
    handle.customAction.timeScale = Math.max(0.2, Math.min(2.2, pose.clips.playbackRate || 1));
    handle.mixer.update(dt);
    applyWindToVrmSpringBones(vrm, backDirX, 0.08, backDirZ, wind);
    applyExpressionToVrm(vrm, expr);
    vrm.update(dt);
    // Keep custom animation shoes grounded cleanly onto surface plane (slope + bank!)
    handle.host.position.y = 0;
    handle.host.updateMatrixWorld(true);
    const lPos = handle.toeLeftNode ? handle.toeLeftNode.getWorldPosition(vToeL) : null;
    const rPos = handle.toeRightNode ? handle.toeRightNode.getWorldPosition(vToeR) : null;
    const lRel = lPos
      ? lPos.y - handle.shoeSoleOffset - planeGroundY(lPos.x, lPos.z, rootOriginX, groundY, rootOriginZ, upX, upY, upZ)
      : 0.05;
    const rRel = rPos
      ? rPos.y - handle.shoeSoleOffset - planeGroundY(rPos.x, rPos.z, rootOriginX, groundY, rootOriginZ, upX, upY, upZ)
      : 0.05;
    const low = Math.min(lRel, rRel);
    if (low < 0) {
      handle.host.position.y = -low;
      handle.host.updateMatrixWorld(true);
    }
    return;
  }

  const isIdle = speedMps < 0.45;
  const isBonk = expr.name === 'bonk';
  const cc0Bundle = getCachedCc0MotionBundle();

  if (cc0Bundle) {
    applyCc0LocomotionToVrm(
      cc0Bundle,
      vrm,
      handle.baseHipY,
      handle.heightScale,
      pose,
      expr,
      wind,
      dt,
      speedMps,
      elapsedSec,
      backDirX,
      backDirZ,
    );
    // Exact outsole plane clamping on slope + bank!
    handle.host.position.y = 0;
    handle.host.updateMatrixWorld(true);
    const lPos = handle.toeLeftNode ? handle.toeLeftNode.getWorldPosition(vToeL) : null;
    const rPos = handle.toeRightNode ? handle.toeRightNode.getWorldPosition(vToeR) : null;
    const lGround = lPos
      ? planeGroundY(lPos.x, lPos.z, rootOriginX, groundY, rootOriginZ, upX, upY, upZ)
      : groundY;
    const rGround = rPos
      ? planeGroundY(rPos.x, rPos.z, rootOriginX, groundY, rootOriginZ, upX, upY, upZ)
      : groundY;
    const lRel = lPos ? lPos.y - handle.shoeSoleOffset - lGround : 0.05;
    const rRel = rPos ? rPos.y - handle.shoeSoleOffset - rGround : 0.05;
    const lowest = Math.min(lRel, rRel);
    if (isIdle || isBonk || lowest < 0.004) {
      handle.host.position.y = isIdle ? -lowest : Math.max(0, 0.004 - lowest);
      handle.host.updateMatrixWorld(true);
    }
    return;
  }

  const hips = hum.getNormalizedBoneNode('hips');
  if (hips) {
    // Convert world-meter hip delta cleanly into scaled vrm.scene local space!
    const hipOffsetY = ((pose.hipHeight - 0.868) * 0.92) / Math.max(0.5, handle.heightScale);
    hips.position.y = handle.baseHipY + hipOffsetY;
    qA.setFromAxisAngle(axisX, s * pose.bodyForwardPitch * 0.55);
    qB.setFromAxisAngle(axisY, pose.hipsTwistY);
    qC.setFromAxisAngle(axisZ, s * pose.bodyRoll * 0.72);
    hips.quaternion.copy(qC).multiply(qB).multiply(qA);
  }

  const spine = hum.getNormalizedBoneNode('spine');
  if (spine) {
    qA.setFromAxisAngle(axisX, s * (pose.bodyForwardPitch * 0.35 + pose.chestPitch * 0.5));
    qB.setFromAxisAngle(axisY, pose.chestTwistY * 0.55);
    qC.setFromAxisAngle(axisZ, s * pose.bodyRoll * 0.25);
    spine.quaternion.copy(qC).multiply(qB).multiply(qA);
  }

  const chest = hum.getNormalizedBoneNode('chest');
  if (chest) {
    qA.setFromAxisAngle(axisX, s * (pose.bodyForwardPitch * 0.14 + pose.chestPitch * 0.5));
    qB.setFromAxisAngle(axisY, pose.chestTwistY * 0.45);
    chest.quaternion.copy(qB).multiply(qA);
  }

  const neck = hum.getNormalizedBoneNode('neck');
  if (neck) {
    qA.setFromAxisAngle(axisX, s * pose.headPitch * 0.42);
    qB.setFromAxisAngle(axisY, pose.headYaw * 0.45);
    qC.setFromAxisAngle(axisZ, s * pose.headRoll * 0.45);
    neck.quaternion.copy(qC).multiply(qB).multiply(qA);
  }

  const head = hum.getNormalizedBoneNode('head');
  if (head) {
    qA.setFromAxisAngle(axisX, s * pose.headPitch * 0.58);
    qB.setFromAxisAngle(axisY, pose.headYaw * 0.55);
    qC.setFromAxisAngle(axisZ, s * pose.headRoll * 0.55);
    head.quaternion.copy(qC).multiply(qB).multiply(qA);
  }

  // Arms: drop down from T-pose using qSwingX * qDropZ!
  // VRM0: left arm (-X) drops via +Z (+1.28), right arm (+X) drops via -Z (-1.28)
  const lArm = hum.getNormalizedBoneNode('leftUpperArm');
  if (lArm) {
    const dropZ = s * (isIdle ? -1.32 : -1.24 + pose.armLRoll * 0.3);
    const swingX = isIdle ? s * 0.08 : s * pose.armLPitch;
    qA.setFromAxisAngle(axisX, swingX);
    qB.setFromAxisAngle(axisZ, dropZ);
    lArm.quaternion.copy(qA).multiply(qB);
  }
  const rArm = hum.getNormalizedBoneNode('rightUpperArm');
  if (rArm) {
    const dropZ = s * (isIdle ? 1.32 : 1.24 + pose.armRRoll * 0.3);
    const swingX = isIdle ? s * -0.06 : s * pose.armRPitch;
    qA.setFromAxisAngle(axisX, swingX);
    qB.setFromAxisAngle(axisZ, dropZ);
    rArm.quaternion.copy(qA).multiply(qB);
  }

  // Elbows: bend forearm FORWARD toward the face/chest!
  // VRM0 (-Z forward): left (-X -> -Z) is -Y; right (+X -> -Z) is +Y
  // VRM1 (+Z forward): left (+X -> +Z) is -Y; right (-X -> +Z) is +Y  -> SAME sign!
  const lFore = hum.getNormalizedBoneNode('leftLowerArm');
  if (lFore) {
    const bend = isIdle ? 0.24 : Math.max(0.28, Math.abs(pose.foreArmLPitch));
    lFore.quaternion.setFromAxisAngle(axisY, -bend);
  }
  const rFore = hum.getNormalizedBoneNode('rightLowerArm');
  if (rFore) {
    const bend = isIdle ? 0.28 : Math.max(0.28, Math.abs(pose.foreArmRPitch));
    rFore.quaternion.setFromAxisAngle(axisY, bend);
  }

  const fingerCurl = isIdle ? 0.22 : isBonk ? 0.16 : 0.72;
  setFingerCurl(vrm, 'left', fingerCurl, isVrm0);
  setFingerCurl(vrm, 'right', fingerCurl, isVrm0);

  // Legs: counter-rotate by hips pitch/roll so world thigh angle matches gait-solver exactly!
  const lLeg = hum.getNormalizedBoneNode('leftUpperLeg');
  if (lLeg) {
    qA.setFromAxisAngle(axisX, s * (pose.legLPitch - pose.bodyForwardPitch * 0.55));
    qB.setFromAxisAngle(axisZ, s * (pose.legLRoll - pose.bodyRoll * 0.72));
    lLeg.quaternion.copy(qA).multiply(qB);
  }
  const rLeg = hum.getNormalizedBoneNode('rightUpperLeg');
  if (rLeg) {
    qA.setFromAxisAngle(axisX, s * (pose.legRPitch - pose.bodyForwardPitch * 0.55));
    qB.setFromAxisAngle(axisZ, s * (pose.legRRoll - pose.bodyRoll * 0.72));
    rLeg.quaternion.copy(qA).multiply(qB);
  }

  const lShin = hum.getNormalizedBoneNode('leftLowerLeg');
  if (lShin) {
    lShin.quaternion.setFromAxisAngle(axisX, s * Math.max(0, pose.shinLPitch));
  }
  const rShin = hum.getNormalizedBoneNode('rightLowerLeg');
  if (rShin) {
    rShin.quaternion.setFromAxisAngle(axisX, s * Math.max(0, pose.shinRPitch));
  }

  const lFoot = hum.getNormalizedBoneNode('leftFoot');
  if (lFoot) {
    lFoot.quaternion.setFromAxisAngle(axisX, s * pose.footLPitch);
  }
  const rFoot = hum.getNormalizedBoneNode('rightFoot');
  if (rFoot) {
    rFoot.quaternion.setFromAxisAngle(axisX, s * pose.footRPitch);
  }

  const lSh = hum.getNormalizedBoneNode('leftShoulder');
  const rSh = hum.getNormalizedBoneNode('rightShoulder');
  if (lSh) lSh.quaternion.setFromAxisAngle(axisZ, s * pose.shoulderHeave * 2.0);
  if (rSh) rSh.quaternion.setFromAxisAngle(axisZ, s * -pose.shoulderHeave * 2.0);

  // Inject dynamic high-speed SpringBone wind along the runner's true world-space BACK vector!
  applyWindToVrmSpringBones(vrm, backDirX, 0.14, backDirZ, wind);
  applyExpressionToVrm(vrm, expr);
  vrm.update(dt);

  // True outsole ground-contact clamping on track normal plane (slope + bank!)
  handle.host.position.y = 0;
  handle.host.updateMatrixWorld(true);
  const toeLPos = handle.toeLeftNode ? handle.toeLeftNode.getWorldPosition(vToeL) : null;
  const toeRPos = handle.toeRightNode ? handle.toeRightNode.getWorldPosition(vToeR) : null;
  const soleGroundL = toeLPos
    ? planeGroundY(toeLPos.x, toeLPos.z, rootOriginX, groundY, rootOriginZ, upX, upY, upZ)
    : groundY;
  const soleGroundR = toeRPos
    ? planeGroundY(toeRPos.x, toeRPos.z, rootOriginX, groundY, rootOriginZ, upX, upY, upZ)
    : groundY;
  const soleRelL = toeLPos ? toeLPos.y - handle.shoeSoleOffset - soleGroundL : 0.05;
  const soleRelR = toeRPos ? toeRPos.y - handle.shoeSoleOffset - soleGroundR : 0.05;
  const lowestRel = Math.min(soleRelL, soleRelR);

  if (pose.stanceSide !== 0 || isIdle) {
    // Lock stance/idle outsole strictly flush onto the track surface plane
    const targetRel = isIdle ? lowestRel : pose.stanceSide === -1 ? soleRelL : soleRelR;
    handle.host.position.y = -targetRel;
    handle.host.updateMatrixWorld(true);
  } else if (lowestRel < 0.005) {
    handle.host.position.y = 0.005 - lowestRel;
    handle.host.updateMatrixWorld(true);
  }
};

/**
 * Retargets any Mixamo glTF/GLB AnimationClip onto a loaded VRM 1.0 instance
 * using rest-pose delta quaternions (official @pixiv/three-vrm retargeting formula).
 */
export const loadMixamoClipIntoVrm = async (
  url: string,
  handle: VrmInstanceHandle,
): Promise<boolean> => {
  try {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(url);
    const clip =
      THREE.AnimationClip.findByName(gltf.animations, 'mixamo.com') ??
      gltf.animations[0];
    if (!clip) return false;

    const tracks: THREE.KeyframeTrack[] = [];
    const restRotInv = new THREE.Quaternion();
    const parentRestWorld = new THREE.Quaternion();
    const q = new THREE.Quaternion();

    for (const track of clip.tracks) {
      const [mixamoName, property] = track.name.split('.');
      if (!mixamoName || !property) continue;
      const vrmBoneName = MIXAMO_VRM_RIG_MAP[mixamoName];
      if (!vrmBoneName) continue;
      const vrmNode = handle.vrm.humanoid.getNormalizedBoneNode(vrmBoneName);
      if (!vrmNode) continue;
      const mixamoNode = gltf.scene.getObjectByName(mixamoName);
      if (!mixamoNode || !(track instanceof THREE.QuaternionKeyframeTrack)) continue;

      mixamoNode.getWorldQuaternion(restRotInv).invert();
      if (mixamoNode.parent) {
        mixamoNode.parent.getWorldQuaternion(parentRestWorld);
      } else {
        parentRestWorld.identity();
      }

      const values = new Float32Array(track.values.length);
      for (let i = 0; i < track.values.length; i += 4) {
        q.set(
          track.values[i]!,
          track.values[i + 1]!,
          track.values[i + 2]!,
          track.values[i + 3]!,
        );
        q.premultiply(parentRestWorld).multiply(restRotInv);
        values[i] = q.x;
        values[i + 1] = q.y;
        values[i + 2] = q.z;
        values[i + 3] = q.w;
      }
      tracks.push(
        new THREE.QuaternionKeyframeTrack(
          `${vrmNode.name}.${property}`,
          track.times,
          values,
        ),
      );
    }

    if (tracks.length === 0) return false;
    const retargeted = new THREE.AnimationClip(clip.name || 'custom_run', clip.duration, tracks);
    handle.mixer.stopAllAction();
    const action = handle.mixer.clipAction(retargeted);
    action.play();
    handle.customAction = action;
    return true;
  } catch {
    return false;
  }
};
