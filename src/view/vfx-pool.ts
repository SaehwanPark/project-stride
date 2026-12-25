import * as THREE from 'three';
import type { DomainEvent, SurfaceTable, WorldSnapshot } from '@shared/index';

const MAX_PARTICLES = 240;

const SURFACE_PARTICLE_COLORS: SurfaceTable<number> = {
  asphalt: 0xcbd5e1,
  dirt: 0xb47b49,
  turf: 0x4ade80,
  shallow_water: 0x7dd3fc,
  stairs: 0xd6c3a5,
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
  consume(snapshot: WorldSnapshot, events: readonly DomainEvent[], dt: number): void;
  dispose(): void;
}

/**
 * Zero-allocation instanced particle pool driven strictly by DomainEvents.
 * Uses pre-allocated scratch matrix/color/vector instances to avoid GC stuttering.
 */
export const createVfxPool = (scene: THREE.Scene): VfxPool => {
  const geo = new THREE.OctahedronGeometry(0.14, 0);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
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

  const scratchPos = new THREE.Vector3();
  const scratchQuat = new THREE.Quaternion();
  const scratchScale = new THREE.Vector3();
  const scratchMatrix = new THREE.Matrix4();
  const scratchColor = new THREE.Color();

  // Initialize hidden matrices once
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

  return {
    consume(snapshot, events, dt) {
      const safeDt = Math.min(0.05, Math.max(0.001, dt));

      for (const ev of events) {
        if (ev.tag === 'footstep') {
          const r = snapshot.runners.find((item) => item.id === ev.runnerId);
          if (!r) continue;
          const count = ev.surface === 'shallow_water' ? 6 : ev.surface === 'dirt' ? 4 : 2;
          const colorHex = SURFACE_PARTICLE_COLORS[ev.surface];
          for (let i = 0; i < count; i++) {
            const spreadX = (pseudoRand() - 0.5) * 2.2;
            const spreadZ = (pseudoRand() - 0.5) * 2.2;
            const lift =
              ev.surface === 'shallow_water'
                ? 2.2 + pseudoRand() * 2.4
                : 0.7 + pseudoRand() * 1.4;
            spawn(
              r.worldPos.x - r.forward.x * 0.25 + spreadX * 0.18,
              r.worldPos.y + 0.08,
              r.worldPos.z - r.forward.z * 0.25 + spreadZ * 0.18,
              spreadX - r.forward.x * 1.6,
              lift,
              spreadZ - r.forward.z * 1.6,
              0.38 + pseudoRand() * 0.28,
              ev.surface === 'shallow_water' ? 0.9 : 0.72 + pseudoRand() * 0.4,
              colorHex,
            );
          }
        } else if (ev.tag === 'zone_activated' || ev.tag === 'slingshot_triggered') {
          const r = snapshot.runners.find((item) => item.id === ev.runnerId);
          if (!r) continue;
          const colorHex = ev.tag === 'zone_activated' ? 0x38bdf8 : 0xfef08a;
          for (let i = 0; i < 16; i++) {
            const ang = (i / 16) * Math.PI * 2;
            spawn(
              r.worldPos.x,
              r.worldPos.y + 0.9,
              r.worldPos.z,
              Math.cos(ang) * 4.2,
              1.6 + pseudoRand() * 2.6,
              Math.sin(ang) * 4.2,
              0.55 + pseudoRand() * 0.25,
              1.15,
              colorHex,
            );
          }
        }
      }

      const colorDirty = events.length > 0;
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
        p.vy -= 5.8 * safeDt;
        p.px += p.vx * safeDt;
        p.py += p.vy * safeDt;
        p.pz += p.vz * safeDt;
        const lifeRatio = 1 - p.age / p.life;
        const s = p.scale * lifeRatio;
        scratchPos.set(p.px, p.py, p.pz);
        scratchScale.set(s, s, s);
        scratchMatrix.compose(scratchPos, scratchQuat, scratchScale);
        mesh.setMatrixAt(i, scratchMatrix);
      }

      mesh.instanceMatrix.needsUpdate = true;
      if (colorDirty && mesh.instanceColor) {
        mesh.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
};
