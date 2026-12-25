import RAPIER from '@dimforge/rapier3d-compat';
import { asMeters, type Meters } from '@shared/branded';
import type { Vec3 } from '@shared/types';
import { SIM_DT } from './constants';
import type { CompiledTrack } from './track-math';

let rapierInitPromise: Promise<void> | null = null;
let rapierInitialized = false;

export const ensureRapierInit = async (): Promise<void> => {
  if (rapierInitialized) return;
  if (!rapierInitPromise) {
    rapierInitPromise = RAPIER.init().then(() => {
      rapierInitialized = true;
    });
  }
  return rapierInitPromise;
};

export const isRapierReady = (): boolean => rapierInitialized;

/**
 * Lightweight Rapier WASM grounding & boundary helper.
 * Track progression (s, d, branchId) stays pure functional in SimState,
 * while Rapier handles deterministic vertical contact / collision verification.
 */
export class TrackPhysicsWorld {
  private readonly world: RAPIER.World;
  private readonly runnerBodies = new Map<string, RAPIER.RigidBody>();

  public constructor(track: CompiledTrack) {
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.integrationParameters.dt = SIM_DT;

    // Build ground box colliders along the sampled main track for raycast/ground verification.
    const stride = 6;
    for (let i = 0; i < track.samples.length - stride; i += stride) {
      const a = track.samples[i]!;
      const b = track.samples[i + stride]!;
      const midX = (a.position.x + b.position.x) * 0.5;
      const midY = (a.position.y + b.position.y) * 0.5 - 0.5;
      const midZ = (a.position.z + b.position.z) * 0.5;
      const halfLen = Math.max(1, ((b.s as number) - (a.s as number)) * 0.55);
      const halfW = Math.max(2, ((a.width as number) + (b.width as number)) * 0.25);
      const yaw = Math.atan2(b.position.x - a.position.x, b.position.z - a.position.z);
      const q = {
        x: 0,
        y: Math.sin(yaw * 0.5),
        z: 0,
        w: Math.cos(yaw * 0.5),
      };
      const bodyDesc = RAPIER.RigidBodyDesc.fixed()
        .setTranslation(midX, midY, midZ)
        .setRotation(q);
      const body = this.world.createRigidBody(bodyDesc);
      const colliderDesc = RAPIER.ColliderDesc.cuboid(halfW, 0.5, halfLen);
      this.world.createCollider(colliderDesc, body);
    }
    // Populate Rapier's query pipeline so raycasts work before the first simulation step.
    this.world.step();
  }

  public syncRunner(id: string, pos: Vec3): void {
    let body = this.runnerBodies.get(id);
    if (!body) {
      const desc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
        pos.x,
        pos.y + 0.9,
        pos.z,
      );
      body = this.world.createRigidBody(desc);
      this.world.createCollider(RAPIER.ColliderDesc.capsule(0.45, 0.35), body);
      this.runnerBodies.set(id, body);
    } else {
      body.setNextKinematicTranslation({ x: pos.x, y: pos.y + 0.9, z: pos.z });
    }
  }

  public step(): void {
    this.world.step();
  }

  public queryGroundHeight(pos: Vec3, fallbackY: number): Meters {
    const ray = new RAPIER.Ray(
      { x: pos.x, y: pos.y + 4.0, z: pos.z },
      { x: 0, y: -1, z: 0 },
    );
    const hit = this.world.castRay(ray, 12.0, true);
    if (hit !== null) {
      return asMeters(pos.y + 4.0 - hit.timeOfImpact);
    }
    return asMeters(fallbackY);
  }

  public dispose(): void {
    this.world.free();
    this.runnerBodies.clear();
  }
}
