import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { type VRM, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import type { RunnerSnapshot } from '@shared/index';

interface ArticulatedRig {
  readonly root: THREE.Group;
  readonly bodyPivot: THREE.Group;
  readonly torso: THREE.Mesh;
  readonly chest: THREE.Group;
  readonly head: THREE.Group;
  readonly ponytail: THREE.Group;
  readonly scarfLeft: THREE.Group;
  readonly scarfRight: THREE.Group;
  readonly tail: THREE.Group;
  readonly earLeft: THREE.Mesh;
  readonly earRight: THREE.Mesh;
  readonly armL: THREE.Group;
  readonly armR: THREE.Group;
  readonly foreArmL: THREE.Group;
  readonly foreArmR: THREE.Group;
  readonly legL: THREE.Group;
  readonly legR: THREE.Group;
  readonly shinL: THREE.Group;
  readonly shinR: THREE.Group;
  readonly zoneAura: THREE.Mesh;
  readonly draftRing: THREE.Mesh;
  hairSpringAngle: number;
  hairSpringVel: number;
  tailSpringYaw: number;
  tailSpringYawVel: number;
  vrm: VRM | null;
}

const createToonMaterial = (
  colorHex: number,
  options?: { emissive?: number; emissiveIntensity?: number; transparent?: boolean; opacity?: number },
): THREE.MeshToonMaterial =>
  new THREE.MeshToonMaterial({
    color: colorHex,
    emissive: options?.emissive ?? 0x000000,
    emissiveIntensity: options?.emissiveIntensity ?? 0,
    transparent: options?.transparent ?? false,
    opacity: options?.opacity ?? 1,
  });

const buildArticulatedRig = (
  colorHex: number,
  accentHex: number,
  isGhost = false,
): ArticulatedRig => {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const opacity = isGhost ? 0.36 : 1.0;
  const transparent = isGhost;

  const primaryMat = createToonMaterial(colorHex, { transparent, opacity });
  const accentMat = createToonMaterial(accentHex, { transparent, opacity });
  const skinMat = createToonMaterial(0xffe7d6, { transparent, opacity });
  const darkMat = createToonMaterial(0x1f2937, { transparent, opacity });
  const hairMat = createToonMaterial(
    new THREE.Color(colorHex).lerp(new THREE.Color(0x1e293b), 0.38).getHex(),
    { transparent, opacity },
  );
  const shoeMat = createToonMaterial(accentHex, {
    emissive: isGhost ? colorHex : 0x000000,
    emissiveIntensity: isGhost ? 0.4 : 0,
    transparent,
    opacity,
  });

  // Pelvis / shorts
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.19, 12), darkMat);
  hips.position.y = 0.92;
  bodyPivot.add(hips);

  // Pleated racing skirt hem flare for distinctive silhouette
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.23, 14, 1, true), primaryMat);
  skirt.material.side = THREE.DoubleSide;
  skirt.position.y = 0.87;
  bodyPivot.add(skirt);

  // Torso jacket
  const chest = new THREE.Group();
  chest.position.y = 1.0;
  bodyPivot.add(chest);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.44, 12), primaryMat);
  torso.position.y = 0.22;
  chest.add(torso);

  // Shoulder racing stripe / collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 16), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.41;
  chest.add(collar);

  // Number bib on back (visible in 3rd-person chase camera!)
  const bib = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.03), accentMat);
  bib.position.set(0, 0.24, -0.17);
  chest.add(bib);

  // Twin racing ribbons / sash tails trailing behind back
  const scarfLeft = new THREE.Group();
  scarfLeft.position.set(-0.08, 0.4, -0.16);
  const scarfMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.025), accentMat);
  scarfMeshL.position.y = -0.21;
  scarfLeft.add(scarfMeshL);
  chest.add(scarfLeft);

  const scarfRight = new THREE.Group();
  scarfRight.position.set(0.08, 0.4, -0.16);
  const scarfMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.025), primaryMat);
  scarfMeshR.position.y = -0.23;
  scarfRight.add(scarfMeshR);
  chest.add(scarfRight);

  // Head
  const head = new THREE.Group();
  head.position.y = 0.5;
  chest.add(head);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), skinMat);
  headMesh.position.y = 0.14;
  head.add(headMesh);

  // Hair cap
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hairCap.position.y = 0.15;
  hairCap.rotation.x = -0.25;
  head.add(hairCap);

  // Expressive Kemonomimi ears (iconic silhouette)
  const earGeo = new THREE.ConeGeometry(0.055, 0.22, 8);
  const earLeft = new THREE.Mesh(earGeo, hairMat);
  earLeft.position.set(-0.12, 0.34, 0.01);
  earLeft.rotation.z = 0.22;
  head.add(earLeft);

  const earRight = new THREE.Mesh(earGeo, hairMat);
  earRight.position.set(0.12, 0.34, 0.01);
  earRight.rotation.z = -0.22;
  head.add(earRight);

  // Dynamic ponytail (SpringBone analog)
  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.22, -0.17);
  const tailHair1 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 10), hairMat);
  tailHair1.rotation.x = Math.PI * 0.85;
  tailHair1.position.set(0, -0.14, -0.12);
  const hairBand = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 6, 12), accentMat);
  ponytail.add(hairBand, tailHair1);
  head.add(ponytail);

  // Dynamic tail anchored at hips
  const tail = new THREE.Group();
  tail.position.set(0, 0.9, -0.2);
  const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.56, 10), hairMat);
  tailMesh.rotation.x = Math.PI * 0.82;
  tailMesh.position.set(0, -0.18, -0.22);
  tail.add(tailMesh);
  bodyPivot.add(tail);

  // Arms
  const makeArm = (side: -1 | 1): { upper: THREE.Group; lower: THREE.Group } => {
    const upper = new THREE.Group();
    upper.position.set(side * 0.24, 0.38, 0);
    const upperMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 4, 8), skinMat);
    upperMesh.position.y = -0.14;
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.14, 10), primaryMat);
    sleeve.position.y = -0.05;
    upper.add(upperMesh, sleeve);

    const lower = new THREE.Group();
    lower.position.y = -0.28;
    const foreMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.2, 4, 8), skinMat);
    foreMesh.position.y = -0.12;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), accentMat);
    glove.position.y = -0.25;
    lower.add(foreMesh, glove);
    upper.add(lower);
    chest.add(upper);
    return { upper, lower };
  };

  const armLPair = makeArm(-1);
  const armRPair = makeArm(1);

  // Legs
  const makeLeg = (side: -1 | 1): { thigh: THREE.Group; shin: THREE.Group } => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.11, 0.88, 0);
    const thighMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.32, 5, 10), skinMat);
    thighMesh.position.y = -0.2;
    thigh.add(thighMesh);

    const shin = new THREE.Group();
    shin.position.y = -0.4;
    const sock = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.3, 5, 10), darkMat);
    sock.position.y = -0.2;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.25), shoeMat);
    shoe.position.set(0, -0.41, 0.06);
    shin.add(sock, shoe);
    thigh.add(shin);
    bodyPivot.add(thigh);
    return { thigh, shin };
  };

  const legLPair = makeLeg(-1);
  const legRPair = makeLeg(1);

  // Zone aura shell (only visible during Zone / Slingshot)
  const zoneAura = new THREE.Mesh(
    new THREE.ConeGeometry(0.75, 2.2, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  zoneAura.position.y = 1.05;
  zoneAura.rotation.x = Math.PI;
  root.add(zoneAura);

  // Slipstream drafting indicator ring under feet
  const draftRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.62, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  draftRing.rotation.x = -Math.PI / 2;
  draftRing.position.y = 0.04;
  root.add(draftRing);

  // Enable shadow casting for non-ghost runners
  if (!isGhost) {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj !== zoneAura && obj !== draftRing) {
        obj.castShadow = true;
      }
    });
  }

  return {
    root,
    bodyPivot,
    torso,
    chest,
    head,
    ponytail,
    scarfLeft,
    scarfRight,
    tail,
    earLeft,
    earRight,
    armL: armLPair.upper,
    armR: armRPair.upper,
    foreArmL: armLPair.lower,
    foreArmR: armRPair.lower,
    legL: legLPair.thigh,
    legR: legRPair.thigh,
    shinL: legLPair.shin,
    shinR: legRPair.shin,
    zoneAura,
    draftRing,
    hairSpringAngle: 0,
    hairSpringVel: 0,
    tailSpringYaw: 0,
    tailSpringYawVel: 0,
    vrm: null,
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
  const ghostRig = buildArticulatedRig(0xe0f2fe, 0x38bdf8, true);
  ghostRig.root.visible = false;
  scene.add(ghostRig.root);

  const windVec = new THREE.Vector3();

  const getOrCreate = (r: RunnerSnapshot): ArticulatedRig => {
    const existing = rigs.get(r.id);
    if (existing) return existing;
    const rig = buildArticulatedRig(r.colorHex, r.accentHex, false);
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
  ): void => {
    const speedNorm = Math.min(1.25, speed / 20.5);
    const swingAmp = Math.min(1.18, 0.14 + speedNorm * 0.92);
    const isSpurt = modeTag === 'last_spurt' || modeTag === 'zone';
    const isBonk = modeTag === 'bonk';

    // Bounce synchronized to double the leg stride frequency
    const bob =
      speed > 0.6 ? Math.abs(Math.sin(stridePhase)) * (0.04 + speedNorm * 0.11) : 0;
    rig.bodyPivot.position.y = bob;

    // Forward pitch increases at high speed / spurt; slumped when bonked
    const forwardPitch = isBonk
      ? 0.34 + Math.sin(elapsedSec * 9) * 0.05
      : isSpurt
        ? 0.28
        : 0.08 + speedNorm * 0.16;
    rig.bodyPivot.rotation.set(forwardPitch, 0, -leanAngle);

    // Breathing shoulders when tired or bonked
    const fatigue = Math.max(0, 1 - staminaRatio);
    const breathAmp = 0.015 + fatigue * 0.045 + (isBonk ? 0.05 : 0);
    const breathFreq = 4.0 + fatigue * 7.5;
    rig.chest.position.y = 1.0 + Math.sin(elapsedSec * breathFreq) * breathAmp;

    // Slight torso twist opposing leg swing
    rig.chest.rotation.y = Math.sin(stridePhase) * (0.08 + speedNorm * 0.12);

    // Legs (counter-phase)
    const sinP = Math.sin(stridePhase);
    const cosP = Math.cos(stridePhase);
    rig.legL.rotation.x = -sinP * swingAmp;
    rig.legR.rotation.x = sinP * swingAmp;
    rig.shinL.rotation.x = Math.max(0.12, (cosP * 0.5 + 0.5) * swingAmp * 1.15);
    rig.shinR.rotation.x = Math.max(0.12, (-cosP * 0.5 + 0.5) * swingAmp * 1.15);

    // Arms (opposite to legs)
    rig.armL.rotation.x = sinP * swingAmp * 0.85;
    rig.armR.rotation.x = -sinP * swingAmp * 0.85;
    rig.foreArmL.rotation.x = -(0.85 + speedNorm * 0.55);
    rig.foreArmR.rotation.x = -(0.85 + speedNorm * 0.55);

    // Spring-damper wind physics for ponytail, ribbons, and tail
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const targetHairLift = Math.min(1.25, speedNorm * 0.92 + (isSpurt ? 0.25 : 0));
    const hairForce = (targetHairLift - rig.hairSpringAngle) * 42 - rig.hairSpringVel * 6.5;
    rig.hairSpringVel += hairForce * safeDt;
    rig.hairSpringAngle += rig.hairSpringVel * safeDt;

    const flutter = Math.sin(elapsedSec * (9 + speedNorm * 14)) * (0.06 + speedNorm * 0.12);
    rig.ponytail.rotation.x = rig.hairSpringAngle + flutter;
    rig.scarfLeft.rotation.x = rig.hairSpringAngle * 1.05 + flutter * 1.25;
    rig.scarfRight.rotation.x = rig.hairSpringAngle * 1.1 - flutter * 1.1;

    const targetTailYaw = Math.max(-0.55, Math.min(0.55, -leanAngle * 1.1));
    const tailForce = (targetTailYaw - rig.tailSpringYaw) * 30 - rig.tailSpringYawVel * 5.2;
    rig.tailSpringYawVel += tailForce * safeDt;
    rig.tailSpringYaw += rig.tailSpringYawVel * safeDt;
    rig.tail.rotation.set(rig.hairSpringAngle * 0.72 + flutter * 0.6, rig.tailSpringYaw, 0);

    // Ears perked when fast/zone, drooped slightly when bonked
    const earPitch = isBonk ? 0.55 : -0.15 - speedNorm * 0.18;
    rig.earLeft.rotation.x = earPitch + Math.sin(elapsedSec * 12) * 0.04;
    rig.earRight.rotation.x = earPitch - Math.sin(elapsedSec * 12) * 0.04;

    // Aura & drafting visual cues
    const auraMat = rig.zoneAura.material as THREE.MeshBasicMaterial;
    if (modeTag === 'zone') {
      auraMat.color.setHex(0x38bdf8);
      auraMat.opacity = 0.28 + Math.sin(elapsedSec * 20) * 0.09;
      rig.zoneAura.rotation.y += safeDt * 6;
    } else if (aeroTag === 'slingshot_burst') {
      auraMat.color.setHex(0xfef08a);
      auraMat.opacity = 0.26;
      rig.zoneAura.rotation.y += safeDt * 8;
    } else if (modeTag === 'last_spurt') {
      auraMat.color.setHex(0xf97316);
      auraMat.opacity = 0.16 + Math.sin(elapsedSec * 18) * 0.05;
    } else {
      auraMat.opacity = 0;
    }

    const ringMat = rig.draftRing.material as THREE.MeshBasicMaterial;
    if (aeroTag === 'drafting') {
      ringMat.color.setHex(0x38bdf8);
      ringMat.opacity = 0.55 + Math.sin(elapsedSec * 12) * 0.18;
    } else if (modeTag === 'corner_lean') {
      ringMat.color.setHex(0xfacc15);
      ringMat.opacity = 0.45;
    } else {
      ringMat.opacity = 0;
    }

    // Optional real VRM bone & SpringBone update hook
    if (rig.vrm) {
      const humanoid = rig.vrm.humanoid;
      const spine = humanoid.getNormalizedBoneNode('spine');
      if (spine) spine.rotation.x = forwardPitch * 0.65;
      const lUpperLeg = humanoid.getNormalizedBoneNode('leftUpperLeg');
      const rUpperLeg = humanoid.getNormalizedBoneNode('rightUpperLeg');
      if (lUpperLeg) lUpperLeg.rotation.x = -sinP * swingAmp;
      if (rUpperLeg) rUpperLeg.rotation.x = sinP * swingAmp;
      const lUpperArm = humanoid.getNormalizedBoneNode('leftUpperArm');
      const rUpperArm = humanoid.getNormalizedBoneNode('rightUpperArm');
      if (lUpperArm) lUpperArm.rotation.x = sinP * swingAmp * 0.75;
      if (rUpperArm) rUpperArm.rotation.x = -sinP * swingAmp * 0.75;
      if (rig.vrm.springBoneManager) {
        windVec.set(0, 0.2, -speed * 0.08);
        rig.vrm.update(safeDt);
      }
    }
  };

  return {
    updateAll(runners, dt, elapsedSec) {
      for (const r of runners) {
        const rig = getOrCreate(r);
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
      applyPose(ghostRig, 18, stridePhase, 0, 1, 'cruising', 'clean_air', 0.016, 0);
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
        scene.remove(rig.root);
      }
      rigs.clear();
      scene.remove(ghostRig.root);
    },
  };
};
