import * as THREE from 'three';
import type { DomainEvent, SurfaceTable, SurfaceType, WorldSnapshot } from '@shared/index';

const MAX_PARTICLES = 260;

const SURFACE_PARTICLE_COLORS: SurfaceTable<number> = {
  asphalt: 0xe2e8f0,
  dirt: 0xc28a52,
  turf: 0x4ade80,
  shallow_water: 0x7dd3fc,
  stairs: 0xe2d2b8,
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

export interface FootWorldQuery {
  getFootWorldPos(runnerId: string, foot: 'left' | 'right', out: THREE.Vector3): boolean;
}

export interface VfxPool {
  consume(
    snapshot: WorldSnapshot,
    events: readonly DomainEvent[],
    dt: number,
    footQuery?: FootWorldQuery,
  ): void;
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
 * Anchors footstep dust/turf/water splashes to the EXACT world-space toe bone position!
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
  const scratchFootPos = new THREE.Vector3();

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
    for (let i = 0; i < count; i++) {
      const spreadX = (pseudoRand() - 0.5) * 1.9;
      const spreadZ = (pseudoRand() - 0.5) * 1.9;
      const lift =
        surface === 'shallow_water'
          ? 2.1 + pseudoRand() * 2.2
          : 0.65 + pseudoRand() * 1.25;
      spawn(
        wx + spreadX * 0.08,
        Math.max(0.04, wy + 0.02),
        wz + spreadZ * 0.08,
        spreadX - fwdX * 1.35,
        lift,
        spreadZ - fwdZ * 1.35,
        0.34 + pseudoRand() * 0.24,
        surface === 'shallow_water' ? 0.85 : 0.65 + pseudoRand() * 0.45,
        colorHex,
      );
    }
  };

  return {
    consume(snapshot, events, dt, footQuery) {
      const safeDt = Math.min(0.05, Math.max(0.001, dt));
      let colorDirty = false;

      for (const ev of events) {
        if (ev.tag === 'footstep') {
          const r = snapshot.runners.find((item) => item.id === ev.runnerId);
          if (!r) continue;
          const phase01 = (((r.stridePhase as number) / (Math.PI * 2)) % 1 + 1) % 1;
          // Phase 0.00 = left forefoot contact, phase 0.50 = right forefoot contact
          const footSide: 'left' | 'right' = phase01 < 0.25 || phase01 >= 0.75 ? 'left' : 'right';
          const count = ev.surface === 'shallow_water' ? 7 : ev.surface === 'dirt' ? 5 : 4;
          if (footQuery && footQuery.getFootWorldPos(r.id, footSide, scratchFootPos)) {
            // Anchor vertical burst height at the true track normal plane (slope + bank!)
            const safeUpY = Math.max(0.25, r.up.y);
            const footGroundY =
              r.worldPos.y -
              ((scratchFootPos.x - r.worldPos.x) * r.up.x +
                (scratchFootPos.z - r.worldPos.z) * r.up.z) /
                safeUpY;
            spawnBurstInternal(
              scratchFootPos.x,
              footGroundY + 0.02,
              scratchFootPos.z,
              r.forward.x,
              r.forward.z,
              ev.surface,
              count,
            );
          } else {
            spawnBurstInternal(
              r.worldPos.x,
              r.worldPos.y + 0.05,
              r.worldPos.z,
              r.forward.x,
              r.forward.z,
              ev.surface,
              count,
            );
          }
          colorDirty = true;
        } else if (ev.tag === 'zone_activated' || ev.tag === 'slingshot_triggered') {
          const r = snapshot.runners.find((item) => item.id === ev.runnerId);
          if (!r) continue;
          const colorHex = ev.tag === 'zone_activated' ? 0x38bdf8 : 0xfef08a;
          for (let i = 0; i < 14; i++) {
            const ang = (i / 14) * Math.PI * 2;
            spawn(
              r.worldPos.x,
              r.worldPos.y + 0.85,
              r.worldPos.z,
              Math.cos(ang) * 3.8,
              1.4 + pseudoRand() * 2.2,
              Math.sin(ang) * 3.8,
              0.48 + pseudoRand() * 0.22,
              1.05,
              colorHex,
            );
          }
          colorDirty = true;
        }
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
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
      puffTex.dispose();
    },
  };
};
