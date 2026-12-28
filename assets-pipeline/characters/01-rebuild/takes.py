"""Rebase S68 to Y-up rest-space axes and bake shape drivers to weight tracks."""
from collections import defaultdict

import bpy
import numpy as np

# Blender (left, back, up) to race space (left, up, forward). No reflection.
AXIS = np.array([[1., 0., 0.], [0., 0., 1.], [0., -1., 0.]])


class Armature:
  def __init__(self, packet, rig):
    self.packet = packet
    self.rig = rig
    self.nodes = {}
    self.joints = {}
    self.bind = {}
    self.weights = {}
    inverses = []
    for bone in rig.data.bones:
      if bone['Role'] == 'key':
        continue
      parent = bone.parent
      point = AXIS @ bone.head_local
      local = point - AXIS @ parent.head_local if parent else point
      basis = AXIS @ np.asarray(bone.matrix_local.to_3x3())
      name = bone.name
      self.bind[name] = (local, basis)
      self.nodes[name] = packet.child(
        self.nodes[parent.name] if parent else 0,
        name=name, translation=local.tolist(), extras={'role': bone['Role']})
      self.joints[name] = len(inverses)
      inverse = np.eye(4)
      inverse[:3, 3] = -point
      inverses.append(inverse.T.flatten())
    packet.push('skins', {
      'name': 'FirstLaneSkin', 'joints': list(self.nodes.values()),
      'skeleton': self.nodes['Pelvis'],
      'inverseBindMatrices': packet.array(np.array(inverses, 'f')),
    })

  def channels(self, curves):
    # Each basis rotation is conjugated by its own rest frame. This lets
    # the contact solver turn a foot without introducing Blender bone roll.
    for name, (origin, basis) in self.bind.items():
      node = self.nodes[name]
      t, delta = samples(curves[name, 'location'])
      if np.max(np.abs(delta)) > 1.e-7:
        yield node, 'translation', t, delta @ basis.T + origin
      t, rotation = samples(curves[name, 'rotation_quaternion'])
      if np.max(np.abs(rotation[:, 1:])) <= 1.e-7:
        continue
      quat = np.column_stack((rotation[:, 1:] @ basis.T, rotation[:, 0]))
      quat /= np.linalg.norm(quat, axis=1)[:, None]
      yield node, 'rotation', t, quat

  def morphs(self, curves, scale):
    for node, names in self.weights.items():
      channels = [curves[name, 'location'][0] for name in names]
      t, delta = samples(channels)
      if np.max(np.abs(delta)) > 1.e-9:
        yield node, 'weights', t, np.clip(delta / scale, 0., 1.).ravel()

  def action(self, name, spec, rate, scale):
    take = bpy.data.actions[name]
    curves = defaultdict(list)
    for f in take.layers[0].strips[0].channelbag(take.slots[0]).fcurves:
      bone = f.data_path.split('"')[1]
      prop = f.data_path.rsplit('.', 1)[1]
      if f.array_index != len(curves[bone, prop]):
        raise ValueError('Unexpected channel order for ' + bone)
      points = np.empty((len(f.keyframe_points), 2), 'f')
      f.keyframe_points.foreach_get('co', points.ravel())
      curves[bone, prop].append(points)

    channels, samplers = [], []
    for outputs in (self.channels(curves), self.morphs(curves, scale)):
      for node, path, frames, data in outputs:
        seconds = (frames / rate).astype('f')
        if not np.all(np.diff(seconds) > 0):
          raise ValueError('Coincident keys in ' + name)
        channels.append({'sampler': len(samplers), 'target': {'node': node, 'path': path}})
        samplers.append({
          'input': self.packet.array(seconds, bounds=True),
          'output': self.packet.array(data.astype('f')), 'interpolation': 'LINEAR',
        })
    self.packet.push('animations', {
      'name': name, 'channels': channels, 'samplers': samplers, 'extras': spec,
    })


def samples(curves):
  """Combine axes with different linear breakdowns without moving their knots."""
  times = np.unique(np.concatenate([c[:, 0] for c in curves]))
  values = np.column_stack([np.interp(times, c[:, 0], c[:, 1]) for c in curves])
  return times, values
