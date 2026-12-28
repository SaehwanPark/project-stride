"""Re-cut the lower side plane on the neutral shell, its ink and all expression keys."""
from pathlib import Path
import sys

import bpy
import numpy as np


def ramp(x, a, b):
  u = np.clip((x - a) / (b - a), 0., 1.)
  return u * u * (3. - 2. * u)


def relief(points):
  # Metres in the bind frame. Fade out at the malar pad, centre of the
  # chin, and lip seam. The rear quadrant was almost as deep as the skull.
  x, y, z = points.T
  jaw = ramp(z, 1.319, 1.335) * ramp(z, 1.386, 1.339)
  cheek = jaw * ramp(y, -.106, -.047) * ramp(y, .052, -.008)
  return np.column_stack((-.065 * x * cheek, -.017 * cheek, np.zeros_like(z)))


def coordinates(vertices):
  data = np.empty((len(vertices), 3), 'f')
  vertices.foreach_get('co', data.ravel())
  return data.astype(float)


def adjust(mesh, offset, normals):
  custom = mesh.has_custom_normals
  if custom:
    loops = np.array([loop.vertex_index for loop in mesh.loops])
    old = np.array([n.vector[:] for n in mesh.corner_normals])
    facing = np.einsum('ijk,ik->ij', normals[loops], old)
    facing /= np.linalg.norm(facing, axis=1)[:, None]
  points = [mesh.vertices]
  if mesh.shape_keys:
    points.extend(key.data for key in mesh.shape_keys.key_blocks)
  for vertices in points:
    vertices.foreach_set('co', (coordinates(vertices) + offset).astype('f').ravel())
  mesh.update()
  if custom:
    mesh.normals_split_custom_set(facing)


def sculpt():
  objects = bpy.context.scene.objects
  neutral = objects.get('Neutral · Cranial shell') or objects['I01 · Cranial shell']
  if neutral.get('Mandible'):
    raise ValueError('Start with the original neutral shell')
  basis = coordinates(neutral.data.vertices)
  delta = relief(basis)
  # Transport the hand-painted corner normals with the local surface.
  # Every expression receives the same bind-space delta, including ink.
  h = 1.e-5
  jac = np.eye(3) + np.stack([(relief(basis + d) - relief(basis - d)) / (2 * h)
                              for d in h * np.eye(3)], axis=-1)
  if np.min(np.linalg.det(jac)) <= 0.:
    raise ValueError('Fold in lower face')
  normals = np.linalg.inv(jac).transpose(0, 2, 1)
  for obj in objects:
    if ' · Cranial shell' in obj.name:
      if len(obj.data.vertices) != len(basis) or np.max(np.abs(
          (coordinates(obj.data.vertices) - basis)[delta[:, 1] < -.0001])) > .012:
        raise ValueError('Mismatched neutral topology ' + obj.name)
      adjust(obj.data, delta, normals)
      obj['Mandible'] = 'S88'


if __name__ == '__main__':
  source = Path(bpy.data.filepath)
  if source.name not in ('head.blend', 'expressions.blend'):
    raise ValueError('Run the field pass from bake.py')
  dest = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
  sculpt()
  bpy.context.preferences.filepaths.save_version = 0
  bpy.ops.wm.save_as_mainfile(filepath=str(dest / source.name), compress=True)
