import type * as THREE from 'three';
import { joint, panel, takes, type Take } from './slot';

type Region = 'lower' | 'leftLeg' | 'rightLeg' | 'torso' | 'head' | 'loose' | 'upper';

export interface Layer {
  readonly name: Take;
  readonly seconds: number;
  readonly legs?: { leftLeg: number; rightLeg: number };
  readonly weight: number;
  readonly lower?: number;
  readonly regions?: Partial<Record<Region, number>>;
  readonly reference?: Take;
}

type Curve = { at(time: number): ArrayLike<number> };
type Samples = Partial<Record<Take, Curve>>;

// Bind once. The same mask drives the sleeve sections and their shape keys.
function region(name: string): Region {
  if (/^(Thigh|Shin|Foot|Toe)/.test(name)) return name.endsWith('L') ? 'leftLeg' : 'rightLeg';
  if (/^(Pelvis|Yoke|Fold|Edge|Loop|Slider|Feather|Pouch|Bail|Stride)/.test(name)) return 'lower';
  if (name === 'Rib') return 'torso';
  if (name === 'Head') return 'head';
  if (/^(TailKnot|Lock|Silk|Wing|Hood|Wake|Pull|Cord|Indigo)/.test(name)) return 'loose';
  return 'upper';
}

function sampleTime(layer: Layer, part: Region) {
  return layer.legs && (part === 'leftLeg' || part === 'rightLeg')
    ? layer.legs[part]
    : layer.seconds;
}

function weight(layer: Layer, part: Region) {
  const lower = part === 'lower' || part === 'leftLeg' || part === 'rightLeg';
  return layer.weight * (layer.regions?.[part] ?? (lower ? (layer.lower ?? 1) : 1));
}

function rotation(bone: THREE.Bone, curves: Samples) {
  const part = region(bone.name);
  const value = bone.quaternion;
  const from = value.clone(),
    to = value.clone(),
    change = value.clone();
  const sample = (name: Take, t: number, out: THREE.Quaternion) => {
    const curve = curves[name];
    return curve ? out.fromArray(curve.at(t)) : out.identity();
  };
  return (layers: readonly Layer[]) => {
    value.identity();
    for (const layer of layers) {
      const w = weight(layer, part);
      if (!w) continue;
      const at = sampleTime(layer, part);
      sample(layer.name, at, to);
      if (layer.reference) {
        // Both tracks have the same gait length. Use this stride instant
        // as the reference, including the actual shoulder rebound.
        sample(layer.reference, at, from);
        change.identity().slerp(from.invert().multiply(to), w);
        value.multiply(change);
      } else value.slerp(to, w);
    }
  };
}

function translation(bone: THREE.Bone, curves: Samples) {
  const part = region(bone.name);
  const value = bone.position;
  const rest = value.clone(),
    to = rest.clone(),
    from = rest.clone();
  const sample = (name: Take, t: number, out: THREE.Vector3) => {
    const curve = curves[name];
    return curve ? out.fromArray(curve.at(t)) : out.copy(rest);
  };
  return (layers: readonly Layer[]) => {
    value.copy(rest);
    for (const layer of layers) {
      const w = weight(layer, part);
      if (!w) continue;
      const at = sampleTime(layer, part);
      sample(layer.name, at, to);
      if (layer.reference) {
        sample(layer.reference, at, from);
        value.addScaledVector(to.sub(from), w);
      } else value.lerp(to, w);
    }
  };
}

function shapes(mesh: THREE.SkinnedMesh, curves: Samples) {
  const values = mesh.morphTargetInfluences;
  if (!values) throw new Error('Missing Iseol keys on ' + mesh.name);
  const part = region(mesh.name);
  return (layers: readonly Layer[]) => {
    values.fill(0);
    for (const layer of layers) {
      const w = weight(layer, part);
      if (!w) continue;
      // Faces and corrective shapes are absolute poses. Adding one mouth
      // to another would double the aperture and expose the inner seam.
      const next = curves[layer.name]?.at(layer.seconds);
      for (let i = 0; i < values.length; i++) {
        values[i] = (1 - w) * (values[i] ?? 0) + w * (next?.[i] ?? 0);
      }
    }
  };
}

export function sampler(root: THREE.Group, clips: readonly THREE.AnimationClip[]) {
  const tracks = new Map<string, Samples>();
  const duration = new Map<Take, number>();
  for (const name of takes) {
    const clip = clips.find((c) => c.name === name);
    if (!clip) throw new Error('Missing Iseol take ' + name);
    duration.set(name, clip.duration);
    for (const track of clip.tracks) {
      const curves: Samples = tracks.get(track.name) ?? {};
      const interpolant = track.createInterpolant();
      curves[name] = { at: (t) => interpolant.evaluate(t) };
      tracks.set(track.name, curves);
    }
  }
  const bindings = Array.from(tracks, ([key, curves]) => {
    const [id, field] = key.split('.');
    if (!id) throw new Error('Invalid channel ' + key);
    switch (field) {
      case 'quaternion':
        return rotation(joint(root, id), curves);
      case 'position':
        return translation(joint(root, id), curves);
      case 'morphTargetInfluences':
        return shapes(panel(root, id), curves);
      default:
        throw new Error('Unknown channel ' + key);
    }
  });
  return {
    length(name: Take) {
      const seconds = duration.get(name);
      if (!seconds) throw new Error('No duration for ' + name);
      return seconds;
    },
    pose(layers: readonly Layer[]) {
      for (const apply of bindings) apply(layers);
    },
  };
}
