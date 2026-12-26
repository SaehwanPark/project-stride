import * as THREE from 'three';
import type { DomainEvent, SurfaceTable, SurfaceType, WorldSnapshot } from '@shared/index';

const MAX_PARTICLES = 260;

const SURFACE_PARTICLE_COLORS: SurfaceTable<number> = {
  asphalt: 0xe2e8f0,
  dirt: 0xc28a52,
  turf: 0x4ade80,
  shallow_water: 0xa2efff,
  stairs: 0xe2d2b8,
};

const REACTION: SurfaceTable<{ lift: number; size: number; life: number }> = {
  asphalt: { lift: 0.26, size: 0.1, life: 0.09 },
  turf: { lift: 0.88, size: 0.19, life: 0.21 },
  dirt: { lift: 1.1, size: 0.32, life: 0.29 },
  shallow_water: { lift: 2.25, size: 0.38, life: 0.34 },
  stairs: { lift: 0.38, size: 0.12, life: 0.12 },
};

interface ParticleSlot {
  active: boolean;
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  scale: number;
}

export interface VfxPool {
  consume(snapshot: WorldSnapshot, events: readonly DomainEvent[], dt: number, reducedMotion?: boolean): void;
  reset(): void;
  spawnContactBurstAt(worldPos: THREE.Vector3, surface: SurfaceType, count?: number): void;
  dispose(): void;
}

const createSoftPuffTexture = (): THREE.CanvasTexture => {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    4,
    size * 0.5,
    size * 0.5,
    size * 0.48,
  );
  grad.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.65)');
  grad.addColorStop(0.78, 'rgba(255,255,255,0.22)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

/**
 * Zero-allocation instanced soft-puff particle pool driven strictly by DomainEvents.
 * Use the sim contact plane, even when several steps precede a render.
 */
export const createVfxPool = (scene: THREE.Scene): VfxPool => {
  const geo = new THREE.SphereGeometry(0.11, 7, 6);
  const puffTex = createSoftPuffTexture();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: puffTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, MAX_PARTICLES);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  scene.add(mesh);

  const slots: ParticleSlot[] = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    slots.push({
      active: false,
      px: 0,
      py: -999,
      pz: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      life: 1,
      scale: 0,
    });
  }

  const ring = new THREE.RingGeometry(0.92, 1, 28);
  const ripples = Array.from({ length: 16 }, () => {
    const material = new THREE.MeshBasicMaterial({
      color: 0xe3fdff,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      forceSinglePass: true,
    });
    const ripple = new THREE.Mesh(ring, material);
    ripple.visible = false;
    scene.add(ripple);
    return ripple;
  });
  const normal = new THREE.Vector3(0, 0, 1);
  let nextRipple = 0;
  let writeCursor = 0;
  let spawnSeq = 1;
  const pseudoRand = (): number => {
    spawnSeq = (spawnSeq * 1664525 + 1013904223) >>> 0;
    return spawnSeq / 4294967296;
  };

  // Pre-allocated scratch math objects
  const scratchPos = new THREE.Vector3();
  const scratchQuat = new THREE.Quaternion();
  const scratchScale = new THREE.Vector3();
  const scratchMatrix = new THREE.Matrix4();
  const scratchColor = new THREE.Color();

  // Hide all instances initially
  scratchScale.set(0, 0, 0);
  scratchMatrix.compose(scratchPos.set(0, -999, 0), scratchQuat, scratchScale);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    mesh.setMatrixAt(i, scratchMatrix);
    mesh.setColorAt(i, scratchColor.setHex(0xffffff));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const spawn = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    scale: number,
    colorHex: number,
  ): void => {
    const idx = writeCursor;
    writeCursor = (writeCursor + 1) % MAX_PARTICLES;
    const p = slots[idx]!;
    p.active = true;
    p.px = x;
    p.py = y;
    p.pz = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.age = 0;
    p.life = life;
    p.scale = scale;
    scratchColor.setHex(colorHex);
    mesh.setColorAt(idx, scratchColor);
  };

  const spawnBurstInternal = (
    wx: number,
    wy: number,
    wz: number,
    fwdX: number,
    fwdZ: number,
    surface: SurfaceType,
    count: number,
  ): void => {
    const colorHex = SURFACE_PARTICLE_COLORS[surface];
    const reaction = REACTION[surface];
    for (let i = 0; i < count; i++) {
      const spreadX = (pseudoRand() - 0.5) * 1.9;
      const spreadZ = (pseudoRand() - 0.5) * 1.9;
      const lift = reaction.lift * (0.55 + pseudoRand());
      spawn(
        wx + spreadX * 0.08,
        wy + 0.006,
        wz + spreadZ * 0.08,
        spreadX - fwdX * 1.35,
        lift,
        spreadZ - fwdZ * 1.35,
        reaction.life * (0.85 + pseudoRand() * 0.3),
        reaction.size * (0.65 + pseudoRand() * 0.7),
        colorHex,
      );
    }
  };

  // A rendered stride can still be approaching an event from the latest
  // physics tick. Keep just those bursts until their foot takes the load.
  type Strike = Extract<DomainEvent, { tag: 'footstep' }>;
  let scheduled: Strike[] = [];
  let held: Strike[] = [];
  const due: Strike[] = [];
  const strikes = (snapshot: WorldSnapshot, events: readonly DomainEvent[]) => {
    due.length = 0;
    const accept = (step: Strike) => {
      const age = snapshot.tick - step.tick;
      if (age < 0) return;
      const runner = snapshot.runners.find((r) => r.id === step.runnerId);
      const threshold = step.cycle * 2 + Number(step.foot === 'right');
      if (runner && runner.finishTick === null && age <= 1 && runner.stridePhase / Math.PI < threshold) {
        scheduled.push(step);
      } else {
        due.push(step);
      }
    };
    const spare = held;
    held = scheduled;
    scheduled = spare;
    scheduled.length = 0;
    for (const step of held) accept(step);
    for (const ev of events) if (ev.tag === 'footstep') accept(ev);
    return due;
  };

  return {
    reset() {
      held.length = 0;
      scheduled.length = 0;
      due.length = 0;
      for (const ripple of ripples) ripple.visible = false;
      writeCursor = 0;
      spawnSeq = 1;
      scratchMatrix.makeScale(0, 0, 0);
      for (const [i, slot] of slots.entries()) {
        slot.active = false;
        mesh.setMatrixAt(i, scratchMatrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    consume(snapshot, events, dt, reducedMotion = false) {
      const safeDt = Math.min(0.05, Math.max(0.001, dt));
      let colorDirty = false;
      for (const ripple of ripples) {
        if (!ripple.visible) continue;
        ripple.scale.addScalar(safeDt * 1.5);
        ripple.material.opacity = Math.max(0, ripple.material.opacity - safeDt * 2);
        ripple.visible = ripple.material.opacity > 0;
      }

      for (const ev of strikes(snapshot, events)) {
        const wet = ev.surface === 'shallow_water';
        const count = wet ? (ev.surfaceBoost ? 16 : 10) : ev.surface === 'dirt' ? 5 : 4;
        const { contact, forward } = ev;
        if (ev.surface === 'shallow_water') {
          const ripple = ripples[nextRipple]!;
          nextRipple = (nextRipple + 1) % ripples.length;
          ripple.position.copy(contact);
          ripple.position.y += 0.079;
          ripple.renderOrder = 2;
          ripple.quaternion.setFromUnitVectors(normal, scratchPos.copy(ev.up));
          ripple.scale.setScalar(ev.surfaceBoost ? 0.18 : 0.095);
          ripple.material.opacity = 0.85;
          ripple.visible = true;
        }
        spawnBurstInternal(
          contact.x,
          contact.y + (wet ? 0.075 : 0.02),
          contact.z,
          forward.x,
          forward.z,
          ev.surface,
          ev.pushOff ? count * 3 : count,
        );
        if (ev.pushOff === 'zone' && !reducedMotion) {
          for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2;
            spawn(
              contact.x, contact.y + 0.04, contact.z,
              Math.cos(ang) * 2.2 - forward.x * 1.6,
              0.9 + pseudoRand() * 1.9,
              Math.sin(ang) * 2.2 - forward.z * 1.6,
              0.26 + pseudoRand() * 0.08, 0.22, 0x38bdf8,
            );
          }
        }
        colorDirty = true;
      }

      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = slots[i]!;
        if (!p.active) continue;
        p.age += safeDt;
        if (p.age >= p.life) {
          p.active = false;
          scratchScale.set(0, 0, 0);
          scratchMatrix.compose(scratchPos.set(0, -999, 0), scratchQuat, scratchScale);
          mesh.setMatrixAt(i, scratchMatrix);
          continue;
        }
        p.vy -= 5.2 * safeDt;
        p.px += p.vx * safeDt;
        p.py += p.vy * safeDt;
        p.pz += p.vz * safeDt;
        const lifeRatio = 1 - p.age / p.life;
        // Soft dust expands slightly then dissipates
        const s = p.scale * (0.65 + (1 - lifeRatio) * 0.95) * lifeRatio;
        scratchPos.set(p.px, p.py, p.pz);
        scratchScale.set(s * 1.2, s * 0.72, s * 1.2);
        scratchMatrix.compose(scratchPos, scratchQuat, scratchScale);
        mesh.setMatrixAt(i, scratchMatrix);
      }

      mesh.instanceMatrix.needsUpdate = true;
      if (colorDirty && mesh.instanceColor) {
        mesh.instanceColor.needsUpdate = true;
      }
    },
    spawnContactBurstAt(worldPos, surface, count = 6) {
      spawnBurstInternal(worldPos.x, worldPos.y, worldPos.z, 0, 1, surface, count);
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    dispose() {
      for (const ripple of ripples) {
        scene.remove(ripple);
        ripple.material.dispose();
      }
      ring.dispose();
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
      puffTex.dispose();
    },
  };
};
