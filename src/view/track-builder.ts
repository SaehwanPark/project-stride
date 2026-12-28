import { COURSE_SCALE } from '@sim/course-scale';
import { batchScenery, disposeScenery } from './static-scenery';
import { includeInBay, SEA_LEVEL } from './bay-reflection';
import { plantGardens } from './court-gardens';
import { colonnade } from './colonnade';
import { buildHarbor } from './harbor';
import { cheering } from './arena/cheering';
import { timing, type Signal } from './arena/timing';
import { linePaint } from './arena/line-paint';
import { grandstand } from './arena/stand';
import { arenaLights } from './arena/lights';
import { createScoreboard } from './scoreboard';
import { metersLeft } from './race-calls';
import type { WorldSnapshot } from '@shared/index';
import { applyDirection } from './turn-paint';
import { guides } from './route-signs';
import { raceMarkers } from './race-markers';
import { buildRoadEdges } from './road-edges';
import { floodFilm, roadMesh } from './road-materials';
import { underTrees } from './grove/road-light';
import { FURNITURE_LAYER } from './static-shade';
import { buildIslands } from './coast/islands';
import { growWood } from './grove/wood';
import { addSupports } from './course-supports';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PropKind, SurfaceType } from '@shared/index';
import {
  sampleTrackAtNormalizedT,
  type CompiledTrack,
  type SplineSample,
} from '@sim/track-math';
import { createAnimeToonMaterial } from './toon-utils';
import { gravel } from './ground/gravel';
import { soleShade } from './ground/sole-shade';
import { steps } from './ground/steps';
import { dryCourse } from './ground/drawing';
import { createFoliageCardAssets } from './foliage-cards';

type StadiumPropKind = PropKind | 'scoreboard' | 'light_tower' | 'distance_pole';

const buildTexturedTrackRibbons = (
  track: CompiledTrack,
  materials: Record<SurfaceType, THREE.Material>,
  group: THREE.Group,
  water: THREE.Material,
): void => {
  for (const strip of track.decks) {
    const { surface } = strip;
    group.add(roadMesh(strip, materials[surface], track));
    if (surface === 'shallow_water') {
      const film = roadMesh(strip, water, track);
      film.position.y = 0.051;
      film.renderOrder = 1;
      group.add(film);
    }
  }
};

const createPropPlacementMatrix = (
  sample: SplineSample,
  lateralOffset: number,
  scale: number,
  yawOffset: number,
  sinkY = 0,
): THREE.Matrix4 => {
  const mat = new THREE.Matrix4();
  const pos = new THREE.Vector3(
    sample.position.x + sample.right.x * lateralOffset,
    sample.position.y + sample.right.y * lateralOffset + sinkY,
    sample.position.z + sample.right.z * lateralOffset,
  );
  const yaw = Math.atan2(sample.forward.x, sample.forward.z) + yawOffset;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
  const scl = new THREE.Vector3(scale, scale, scale);
  mat.compose(pos, q, scl);
  return mat;
};

export interface BuiltTrackHandle {
  readonly ready: Promise<void>;
  readonly group: THREE.Group;
  readonly loadedPropKinds: number;
  readonly shade: ReturnType<typeof soleShade>;
  readonly reflect: ReturnType<typeof floodFilm>['mirror']['draw'];
  update(race: WorldSnapshot, reducedMotion?: boolean, signal?: Signal): void;
  dispose(): void;
}

export const buildTrackWorld = (
  scene: THREE.Scene,
  track: CompiledTrack,
  onPropsLoaded?: (count: number) => void,
): BuiltTrackHandle => {
  const group = new THREE.Group();
  scene.add(group);

  const surfaceTextures = { ...dryCourse(), shallow_water: gravel(), stairs: steps() };
  let disposed = false;
  const harbor = track.biome === 'sunset_harbor';
  const water = floodFilm(harbor, track);
  const rails = buildRoadEdges(track, group);
  const surfaceMaterials: Record<SurfaceType, THREE.Material> = {
    asphalt: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.asphalt, side: THREE.DoubleSide }),
    turf: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.turf, side: THREE.DoubleSide }),
    dirt: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.dirt, side: THREE.DoubleSide }),
    shallow_water: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.shallow_water, side: THREE.DoubleSide }),
    stairs: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.stairs, side: THREE.DoubleSide }),
  };

  buildTexturedTrackRibbons(track, surfaceMaterials, group, water.material);

  const foliage = createFoliageCardAssets();
  const crowns = growWood(track, group, foliage);
  const flowers = plantGardens(track, group, foliage);
  const pattern = underTrees(track, crowns, surfaceMaterials, flowers);
  applyDirection(Object.values(surfaceMaterials));
  linePaint(track, surfaceMaterials.asphalt);
  const shade = soleShade(Object.values(surfaceMaterials));
  // Distant scenery has absolute authoring coordinates. The bridge,
  // grandstand and other roadside props use the projected spline itself.
  const horizon = new THREE.Group();
  horizon.scale.setScalar(COURSE_SCALE);
  horizon.position.y = (1 - COURSE_SCALE) * SEA_LEVEL;
  group.add(horizon);
  const wheel = harbor ? buildHarbor(group, track, horizon) : undefined;
  if (track.biome === 'coastal_shrine') {
    buildIslands(horizon);
  } else if (!harbor) {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1800, 1800),
      createAnimeToonMaterial(0x309848),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.3;
    ground.receiveShadow = true;
    group.add(ground);
  }

  const supports = addSupports(group, track);
  supports.piers(track.serviceRoad);
  let festival: ReturnType<typeof cheering> | undefined;
  guides(track, group);
  const markers = raceMarkers(track, group, rails);
  const propGroup = new THREE.Group();
  group.add(propGroup);

  const gates = timing(harbor);
  const dress = grandstand(harbor);
  const board = createScoreboard();
  let loadedPropKinds = 0;
  const loader = new GLTFLoader();
  const propKinds: readonly StadiumPropKind[] = [
    'start_gate',
    'guardrail',
    'bridge_pillar',
    'torii_gate',
    'grandstand',
    'lantern',
    'stairs_step',
    'scoreboard',
    'light_tower',
    'distance_pole',
  ];

  const loadPropModels = async (): Promise<void> => {
    const templates = new Map<StadiumPropKind, THREE.Group>();
    const templateMaxY = new Map<StadiumPropKind, number>();

    const hasSeats = track.props.some(p => p.kind === 'grandstand');
    const [fans] = await Promise.all([
      hasSeats ? loader.loadAsync('/assets/characters/supporters.glb').catch(() => undefined) : undefined,
      ...propKinds.map(async (kind) => {
        try {
          const gltf = await loader.loadAsync(`/assets/props/${kind}.glb`);
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.castShadow = !pattern;
              if (pattern) obj.layers.enable(FURNITURE_LAYER);
              obj.receiveShadow = true;
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              for (const m of mats) {
                if (m instanceof THREE.MeshStandardMaterial) {
                  m.metalness = Math.min(m.metalness, 0.25);
                  m.roughness = Math.max(m.roughness, 0.42);
                  if (kind === 'start_gate' && obj.name.includes('arena_glow')) {
                    m.emissive.setHex(0xffd18e);
                    m.emissiveIntensity = harbor ? 1.245 : 0.52;
                  } else if (kind === 'grandstand' && obj.name.includes('stand_lights')) {
                    m.emissive.setHex(0xffd583);
                    m.emissiveIntensity = harbor ? 1.34 : 0.47;
                  } else if (kind === 'lantern' && obj.name.includes('glow')) {
                    m.emissive = new THREE.Color(0xffb703);
                    m.emissiveIntensity = 1.49;
                  } else if (kind === 'scoreboard' && obj.name.includes('lamps')) {
                    m.emissive.setHex(0xffd58e);
                    m.emissiveIntensity = harbor ? 1.4 : 0.34;
                  } else if (kind === 'light_tower' && obj.name.includes('lamps')) {
                    m.emissive = new THREE.Color(0xfff8dc);
                    m.emissiveIntensity = 1.6;
                  }
                }
              }
            }
          });
          const bbox = new THREE.Box3().setFromObject(gltf.scene);
          templateMaxY.set(kind, bbox.max.y);
          templates.set(kind, gltf.scene);
          loadedPropKinds += 1;
        } catch {
          // Graceful fallback
        }
      }),
    ]);

    // A player can switch again before all GLBs arrive. Never install the stale scene.
    if (disposed) return;
    if (fans) festival = cheering(harbor, fans.scene);
    colonnade(track, propGroup, templates.get('torii_gate'), templates.get('lantern'));
    for (const anchor of track.props) {
      if (anchor.kind === 'torii_gate' || anchor.kind === 'lantern') continue;
      const tpl = templates.get(anchor.kind);
      if (!tpl) continue;
      const sample = sampleTrackAtNormalizedT(track, anchor.branchId, anchor.t);
      const clone = tpl.clone(true);

      const pillarHeight = anchor.kind === 'bridge_pillar'
        ? (templateMaxY.get('bridge_pillar') ?? 26.0) * anchor.scale
        : 0;
      const sinkY = pillarHeight > 0 ? -pillarHeight - 1.65 : 0;

      const mat = createPropPlacementMatrix(
        sample,
        anchor.lateralOffset as number,
        anchor.scale,
        anchor.yawOffset as number,
        sinkY,
      );
      clone.applyMatrix4(mat);
      if (pillarHeight > 0) {
        // Stretch down only. The crown must stay inside the deck even at low tide.
        const lift = Math.max(0, clone.position.y - SEA_LEVEL + 1.4);
        clone.position.y -= lift;
        clone.scale.y *= (pillarHeight + lift) / pillarHeight;
      }
      propGroup.add(clone);

      if (anchor.kind === 'start_gate') gates.mount(clone, anchor.t >= 0.5);

      if (anchor.kind === 'grandstand') {
        dress(clone);
        festival?.fill(clone, anchor.t * track.totalLength, Math.sign(anchor.lateralOffset));
      }
    }

    arenaLights(track, propGroup, board.texture, templates.get('scoreboard'), templates.get('light_tower'));
    markers.install(templates.get('distance_pole'));

    festival?.update(0, 0, 0);
    // The wheel drives its axle and cabin matrices directly after the course is frozen.
    batchScenery(group, foliage.clusterGeo);
    pattern?.finish();
    group.traverse((part) => {
      if (track.biome !== 'test_oval') includeInBay(part);
      part.matrixAutoUpdate = false;
      part.matrixWorldAutoUpdate = false;
    });
    onPropsLoaded?.(loadedPropKinds);
  };

  const ready = loadPropModels();

  return {
    ready,
    group,
    shade,
    reflect(renderer, stage, camera, focus) {
      pattern?.paint(renderer, stage);
      water.mirror.draw(renderer, stage, camera, focus);
    },
    get loadedPropKinds() {
      return loadedPropKinds;
    },
    update(race, reducedMotion, signal = 0) {
      const { elapsedSec } = race;
      const player = race.runners.find(r => r.isPlayer);
      board.update(race);
      gates.update(signal);
      water.update(elapsedSec);
      wheel?.(reducedMotion ? 0 : elapsedSec);
      markers.wind(elapsedSec);
      foliage.updateTime(elapsedSec);
      pattern?.update(elapsedSec);
      const left = player ? metersLeft(race, player.progress01) : Infinity;
      const distant = player && player.progress01 > 0.18 && left > 280;
      if (!distant && player && !reducedMotion) {
        festival?.update(elapsedSec, Math.max(0, 1 - left / 100), player.progress01 * track.totalLength);
      } else if (reducedMotion) {
        festival?.update(0, 0, 0);
      }
    },
    dispose() {
      disposed = true;
      scene.remove(group);
      disposeScenery(group);
      water.mirror.dispose();
      foliage.dispose();
      pattern?.dispose();
    },
  };
};
