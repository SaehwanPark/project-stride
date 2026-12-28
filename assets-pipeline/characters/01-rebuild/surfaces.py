"""Carry the native paint, lip seams, split normals and reversed outline faces."""
from collections import defaultdict

import numpy as np

from equipment import colourway, shoe_skin
from packet import VERTEX, ELEMENT
from takes import AXIS

EYES = {'sclera', 'iris', 'catchlights', 'upper-lids', 'lower-lids', 'eyeliner', 'lashes', 'brows'}
MOUTH = {'lips', 'corners', 'cavity', 'teeth', 'tongue', 'cheeks', 'sweat'}
BOW = {'knot', 'bow-left', 'bow-right', 'ribbon-left', 'ribbon-right', 'pin-high', 'pin-low'}
HIPS = {'pelvis', 'thighs', 'sprinters', 'sprint-flashes', 'sprint-seams', 'sprint-hems'}


def section(part, family):
  if part in EYES:
    return 'Gaze'
  if part in MOUTH:
    return 'Expression'
  if part in BOW:
    return 'Gold'
  if part in HIPS:
    return 'Stride'
  if part in ('upper-arms', 'sleeves'):
    return 'Shoulders'
  if part.startswith('wrap-'):
    return 'Wrap'
  if part.startswith(('vest-', 'hood')) or part == 'race-vest':
    return 'Jacket'
  if part in ('neck', 'ears', 'nose'):
    return 'Profile'
  return {'Face': 'Portrait', 'Hair': 'Indigo', 'Body': 'Athlete',
          'Top': 'Number', 'Kit': 'Insignia', 'Shoes': 'DefaultPair'}[family]


def groups(scene, assembly):
  families = {part: k.split(' ')[0] for k, parts in assembly['groups'].items() for part in parts}
  families['sweat'] = 'Face'
  out = defaultdict(list)
  for obj in scene.objects:
    if obj.type != 'MESH':
      continue
    part = obj['Source01']
    out[section(part, families[part])].append((obj, part, None))
  return out


def column(collection, attribute, width, dtype='f'):
  values = np.empty((len(collection), width), dtype)
  collection.foreach_get(attribute, values.ravel())
  return values


def skin(obj, joints):
  count = len(obj.data.vertices)
  ids = np.zeros((count, 4), 'H')
  weights = np.zeros((count, 4), 'f')
  table = [joints[vg.name] for vg in obj.vertex_groups]
  for i, v in enumerate(obj.data.vertices):
    for j, group in enumerate(v.groups):
      ids[i, j] = table[group.group]
      weights[i, j] = group.weight
  total = weights.sum(axis=1, keepdims=True)
  if np.min(total) <= 0.:
    raise ValueError('Unbound vertex in ' + obj.name)
  # Blender divides by total influence. In particular the 80 waistband
  # points shared by Yoke and Pelvis must retain their half-and-half blend.
  return ids, weights / total


def paint(obj, brush, material, palette):
  nodes = material.node_tree.nodes
  emission = next(n for n in nodes if n.type == 'EMISSION')
  gain = emission.inputs['Strength'].default_value
  diffuse = next((n for n in nodes if n.type == 'VECT_MATH' and n.operation == 'SCALE'), None)
  scale = diffuse.inputs['Scale'].default_value if diffuse else 0.
  if brush is None or not emission.inputs['Color'].is_linked:
    colour = emission.inputs['Color'].default_value[:3]
    brush = np.broadcast_to(colour, (len(obj.data.vertices), 3))
  elif palette:
    brush = colourway(brush, palette)
  # UVs describe the narrow diffuse lobe on top of the painted colour.
  # Rubber keeps the established (0.5, 1) surface tag for the foot probes.
  if obj.get('01 Tread'):
    tag = [.5, 1.]
  elif material.use_backface_culling:
    tag = [0., 0.]
  else:
    tag = [scale, .5]
  return brush * gain, tag


def triangles(mesh, material_index):
  faces = mesh.loop_triangles
  spans = column(faces, 'vertices', 3, 'i')
  include = slice(None)
  if len(mesh.materials) > 1:
    include = column(faces, 'material_index', 1, 'i').ravel() == material_index
  vi = spans[include].ravel()
  if not mesh.has_custom_normals:
    ids, indices = np.unique(vi, return_inverse=True)
    return ids, indices.ravel(), column(mesh.vertices, 'normal', 3)[ids]
  # Only split a point at a genuine normal boundary. Morph displacements
  # and skin weights must follow the point on both sides of that seam.
  loops = column(faces, 'loops', 3, 'i')[include].ravel()
  normals = column(mesh.corner_normals, 'vector', 3)[loops]
  _, first, indices = np.unique(np.column_stack((vi, normals)), axis=0,
                                return_index=True, return_inverse=True)
  return vi[first], indices.ravel(), normals[first]


def controls(objects):
  linked = {}
  for obj, _, _ in objects:
    keys = obj.data.shape_keys
    if not keys:
      continue
    for key in list(keys.key_blocks)[1:]:
      path = key.path_from_id('value')
      driver = keys.animation_data.drivers.find(path).driver
      target = driver.variables[0].targets[0]
      leader = linked.setdefault(key.name, target.bone_target)
      if target.transform_type != 'LOC_X' or leader != target.bone_target:
        raise ValueError('Mismatched corrective driver ' + path)
  return linked


def geometry(objects, joints, leaders, shoe):
  attributes = defaultdict(list)
  targets = defaultdict(list)
  elements, count = [], 0
  for obj, part, palette in objects:
    mesh = obj.data
    pos = column(mesh.vertices, 'co', 3) @ AXIS.T
    joint, weight = (shoe_skin(pos, joints) if shoe and 'Source01' not in obj
                     else skin(obj, joints))
    brush = mesh.color_attributes.get('Brush')
    inks = column(brush.data, 'color', 4)[:, :3] if brush else None
    for idx, material in enumerate(mesh.materials):
      take, faces, normals = triangles(mesh, idx)
      if not len(take):
        continue
      colours, uv = paint(obj, inks, material, palette)
      colours = np.clip(colours[take], 0., 1.)
      rgba = np.column_stack((colours, np.ones(len(take))))
      attributes['COLOR_0'].append(np.rint(rgba * 65535.).astype('H'))
      attributes['TEXCOORD_0'].append(np.tile(np.array(uv, 'f'), (len(take), 1)))
      attributes['POSITION'].append(pos[take].astype('f'))
      normal = normals @ AXIS.T
      lengths = np.linalg.norm(normal, axis=1)
      normal[lengths < 1.e-6] = (0., 1., 0.)
      normal /= np.linalg.norm(normal, axis=1)[:, None]
      attributes['NORMAL'].append(normal.astype('f'))
      attributes['JOINTS_0'].append(joint[take])
      attributes['WEIGHTS_0'].append(weight[take])
      for name in leaders:
        key = mesh.shape_keys.key_blocks.get(name) if mesh.shape_keys else None
        delta = (column(key.data, 'co', 3)[take] @ AXIS.T - pos[take]
                 if key else np.zeros((len(take), 3)))
        targets[name].append(delta.astype('f'))
      elements.append((faces + count).astype('I'))
      count += len(take)
  return attributes, targets, np.concatenate(elements)


def surface(packet, rig, name, objects, markers=None):
  leaders = controls(objects)
  arrays, targets, indices = geometry(objects, rig.joints, leaders, markers is not None)
  attrs = {key: packet.array(np.concatenate(parts), target=VERTEX,
                             unit=key == 'COLOR_0', bounds=key == 'POSITION')
           for key, parts in arrays.items()}
  material = packet.push('materials', {
    'name': name + 'Paint', 'doubleSided': True,
    'pbrMetallicRoughness': {'metallicFactor': 0., 'roughnessFactor': 1.},
  })
  primitive = {'attributes': attrs, 'material': material,
               'indices': packet.array(indices, target=ELEMENT)}
  mesh = {'name': name, 'primitives': [primitive]}
  extra = {'parts': sorted(set(part for _, part, _ in objects))}
  if markers:
    extra.update(markers)
  if targets:
    mesh['extras'] = {'targetNames': list(leaders)}
    mesh['weights'] = [0.] * len(leaders)
    primitive['targets'] = [
      {'POSITION': packet.array(np.concatenate(parts), target=VERTEX, bounds=True)}
      for parts in targets.values()]
  node = packet.child(0, name=name, skin=0, mesh=packet.push('meshes', mesh), extras=extra)
  if leaders:
    rig.weights[node] = list(leaders.values())
