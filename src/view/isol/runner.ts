import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AthleteFrame } from '../athlete-cue';
import { createProbe } from '../athlete-probe';
import { FIGURE_LAYER, type FigureLight } from '../figure-light';
import { straightTransfer } from '../straight';
import { shoeModels } from '../shoes';
import { WATER_LAYER } from '../water-reflection';
import { contacts } from './contact';
import { face } from './face';
import { paint } from './paint';
import { performance } from './performance';
import { edition, joint, panel } from './slot';
import { transfer } from './transfer';
import { wind } from './wind';

// Every copy owns its skeleton, interpolation cursors, shoes and hair.
// The player and the optional record never write the same pose.
export function dressIsol(
  { scene: root, animations }: GLTF,
  dispose: () => void,
  light?: FigureLight,
) {
  root.updateMatrixWorld(true);
  const shoes = new Map(shoeModels.map((id) => [id, panel(root, id)]));
  root.traverse((part) => {
    part.layers.enable(WATER_LAYER);
    if (!(part instanceof THREE.SkinnedMesh)) return;
    if (light && part.name !== 'Gaze' && part.name !== 'Expression')
      part.layers.enable(FIGURE_LAYER);
    part.castShadow = true;
    part.frustumCulled = false;
    const previous = part.material;
    part.material = paint(part.name, light);
    previous.dispose();
  });
  for (const pair of shoes.values()) pair.visible = false;
  const raceTransfer = straightTransfer(root, 'Race');
  const sample = performance(root, animations);
  const contact = contacts(root, shoes);
  const balance = transfer(root);
  const expression = face(root);
  const flow = wind(root, animations);
  // Crown above the head pivot in the new bind, excluding the loose ends.
  const probe = createProbe(root, shoes, 0.3073);
  const pelvis = joint(root, 'Pelvis');
  const portrait = panel(root, 'Portrait');
  let motion:
    | {
        hipBeforeContactM: number;
        stepTick?: number;
        stepSide?: string;
        support: number;
        shelter: number;
        fatigue: number;
        brake: number;
        extension: number;
        contest: number;
        load: number;
      }
    | undefined;
  const gaze = panel(root, 'Gaze');
  const activeKeys = (mesh: THREE.SkinnedMesh) => {
    const weights = mesh.morphTargetInfluences;
    return Object.fromEntries(
      Object.entries(mesh.morphTargetDictionary ?? {})
        .map(([name, id]) => [name, weights?.[id] ?? 0] as const)
        .filter(([, amount]) => amount > 0.001),
    );
  };
  let air = { springWindStrength: 0, skirtMaxDeflectionDeg: 0 };
  let worn: THREE.SkinnedMesh | undefined;
  return {
    root,
    dispose,
    probe: {
      ...probe,
      read: () => ({
        ...probe.read(),
        ...air,
        fieldModel: {
          edition,
          motion,
          shoe: worn?.name,
          face: activeKeys(portrait),
          eyes: activeKeys(gaze),
        },
      }),
    },
    pose(frame: AthleteFrame) {
      const pair = shoes.get(frame.runner.shoeId);
      if (!pair) throw new Error('Unfitted Iseol shoe');
      if (worn !== pair) {
        if (worn) worn.visible = false;
        worn = pair;
        worn.visible = true;
      }
      if (frame.track.metric.kind === 'metre' && pair.name === 'tempo_hybrid')
        frame = { ...frame, treadTransfer: raceTransfer };
      const pose = sample(frame);
      const weight = balance(frame, pose);
      const step = frame.runner.lastContact;
      motion = {
        hipBeforeContactM: pelvis.position.y,
        stepTick: step?.tick,
        stepSide: step?.foot,
        support: step?.stance ?? pose.support,
        shelter: frame.runner.strideLoad?.shelter ?? 0,
        fatigue: pose.tired,
        brake: weight.brake,
        extension: weight.push,
        contest: pose.attention.contest,
        load: weight.load,
      };
      contact(frame, pose.gait);
      expression(frame, pose);
      air = flow(frame, pose, weight);
      // Footmarks, shadows and the camera read the deformed sole before draw.
      root.updateMatrixWorld(true);
      probe.update(frame, pose.fade);
    },
  };
}
