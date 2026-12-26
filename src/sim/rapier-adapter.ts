import RAPIER from '@dimforge/rapier3d-compat';
import { asMeters, type Meters } from '@shared/branded';
import type { SurfaceType, Vec3 } from '@shared/types';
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
  private readonly surfaces = new Map<number, SurfaceType>();
  private readonly runnerBodies = new Map<string, RAPIER.RigidBody>();

  public constructor(track: CompiledTrack) {
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.integrationParameters.dt = SIM_DT;

    for (const strip of track.decks) {
      const collider = this.world.createCollider(
        RAPIER.ColliderDesc.trimesh(
          new Float32Array(strip.vertices),
          new Uint32Array(strip.indices),
        ),
      );
      this.surfaces.set(collider.handle, strip.surface);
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

  public queryGround(pos: Vec3): { height: Meters; surface: SurfaceType } | null {
    const ray = new RAPIER.Ray({ x: pos.x, y: pos.y + 4.0, z: pos.z }, { x: 0, y: -1, z: 0 });
    const hit = this.world.castRay(ray, 12.0, true, RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC);
    if (!hit) return null;
    const surface = this.surfaces.get(hit.collider.handle);
    return surface ? { height: asMeters(pos.y + 4 - hit.timeOfImpact), surface } : null;
  }

  public queryGroundHeight(pos: Vec3, fallbackY: number): Meters {
    return this.queryGround(pos)?.height ?? asMeters(fallbackY);
  }

  public dispose(): void {
    this.world.free();
    this.runnerBodies.clear();
  }
}
