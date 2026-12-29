"""S104. Aoi's drawing coordinates, mesh grids and static print camera."""
import math
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

# Art Y runs down. The 969-unit drawing is fitted to the common race grid.
UNIT = 1.67 / 969
FACE = UNIT * 143 / 233
CHIN = (980 - 154) * UNIT
INK = '#49151f'


def paper(x, y, ahead):
  return Vector((x * UNIT, -ahead * UNIT, (980 - y) * UNIT))


def portrait(x, y, ahead):
  return Vector((x * FACE, -ahead * FACE, CHIN + (243 - y) * FACE))


def clean():
  bpy.ops.wm.read_factory_settings(use_empty=True)
  scene = bpy.context.scene
  scene.unit_settings.system = 'METRIC'
  scene['drawing'] = '02 / S32 Y / S103 master-01'
  scene['axis'] = 'Z up, -Y forward, +X athlete left'
  scene['unit'] = UNIT
  scene['chin'] = CHIN
  bpy.context.preferences.filepaths.save_version = 0


def rgb(s):
  def linear(v):
    return v / 12.92 if v < 0.04045 else ((v + 0.055) / 1.055) ** 2.4
  return tuple(linear(int(s[i:i+2], 16) / 255) for i in (1, 3, 5)) + (1,)


def swatch(name, color, shade=None, edge=False):
  slot = bpy.data.materials.get(name)
  if slot:
    return slot
  slot = bpy.data.materials.new(name)
  slot.diffuse_color = rgb(color)
  slot.use_backface_culling = True
  slot['paint'] = color
  slot['shade'] = shade or color
  slot['ink'] = edge
  return slot


def family(name):
  group = bpy.data.collections.get(name)
  if not group:
    group = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
  return group


def geometry(group, name, verts, faces, mat, *, reverse=False):
  data = bpy.data.meshes.new(name)
  data.from_pydata(verts, [], [tuple(reversed(f)) for f in faces] if reverse else faces)
  data.update()
  data.polygons.foreach_set('use_smooth', [True] * len(faces))
  obj = bpy.data.objects.new(name, data)
  family(group).objects.link(obj)
  data.materials.append(mat)
  obj['part'] = group
  return obj


def grid(group, name, rows, mat, *, wrap=False, close=False, reverse=False):
  m, n = len(rows), len(rows[0])
  assert m >= 2 and n >= 2 and all(len(row) == n for row in rows)
  corners = []
  for j in range(m - 1):
    for i in range(n if wrap else n - 1):
      a, b = j * n + i, j * n + (i + 1) % n
      corners.append((a, a+n, b+n, b))
  if close:
    assert wrap
    corners.append(tuple(range(n)))
    corners.append(tuple((m-1)*n+i for i in reversed(range(n))))
  return geometry(group, name, [v for row in rows for v in row], corners, mat, reverse=reverse)


def shell(obj, thickness, color=INK):
  data = obj.data
  verts = [v.co + v.normal * thickness for v in data.vertices]
  faces = [tuple(p.vertices) for p in data.polygons]
  mat = swatch('Edge.' + color[1:], color, edge=True)
  contour = geometry(obj['part'], obj.name + '.line', verts, faces, mat, reverse=True)
  contour['edgeOf'] = obj.name
  return contour


def spans(n):
  return [i/n for i in range(n + 1)]


def rail(keys, t):
  """Shape-preserving cubic. No overshoot between the measured sections."""
  i = next((k for k in range(len(keys)-1) if t <= keys[k+1][0]), len(keys)-2)
  a, b = keys[i:i+2]
  size = b[0] - a[0]
  u = min(1, max(0, (t - a[0]) / size))
  def slope(k, c):
    if not 0 <= k < len(keys)-1:
      return 0
    p, q = keys[k:k+2]
    return (q[c] - p[c]) / (q[0] - p[0])
  def tangent(k, c):
    l, r = slope(k-1, c), slope(k, c)
    return 0 if l * r <= 0 else 2 * l * r / (l + r)
  def value(c):
    return (a[c] + (b[c] - a[c])*u*u*(3 - 2*u)
            + size*u*(1-u)*((1-u)*tangent(i,c) - u*tangent(i+1,c)))
  return tuple(value(c) for c in range(1, len(a)))


def save(path):
  bpy.context.view_layer.update()
  bpy.ops.wm.save_as_mainfile(filepath=str(Path(path).resolve()), compress=True)


def preview_material(mat, clay):
  """Display-only shader. No postprocess or retouching of proof images."""
  mat.use_nodes = True
  graph = mat.node_tree
  graph.nodes.clear()
  node = graph.nodes.new
  link = graph.links.new
  output = node('ShaderNodeOutputMaterial')
  g = node('ShaderNodeNewGeometry')
  light = node('ShaderNodeVectorMath')
  light.operation = 'DOT_PRODUCT'
  light.inputs[1].default_value = (0.28, -0.61, 0.74)
  link(g.outputs['Normal'], light.inputs[0])
  tone = node('ShaderNodeValToRGB')
  r = tone.color_ramp
  a, b = ('#87756a', '#f8ecda') if clay else (mat['shade'], mat['paint'])
  r.elements[0].position = 0.0 if clay else 0.04
  r.elements[0].color = rgb(a)
  r.elements[1].position = 0.91 if clay else 0.21
  r.elements[1].color = rgb(b)
  link(light.outputs['Value'], tone.inputs[0])
  paint = node('ShaderNodeEmission')
  if not clay and mat.get('portrait'):
    mask = node('ShaderNodeVertexColor')
    mask.layer_name = 'FaceLight'
    floor = node('ShaderNodeMixRGB')
    link(mask.outputs['Color'], floor.inputs[0])
    link(tone.outputs[0], floor.inputs[1])
    floor.inputs[2].default_value = rgb(b)
    r.elements[0].position = 0
    r.elements[1].position = 0.46
    link(floor.outputs[0], paint.inputs[0])
  else:
    link(tone.outputs[0], paint.inputs[0])
  mix = node('ShaderNodeMixShader')
  link(g.outputs['Backfacing'], mix.inputs[0])
  link(paint.outputs[0], mix.inputs[1])
  link(node('ShaderNodeBsdfTransparent').outputs[0], mix.inputs[2])
  link(mix.outputs[0], output.inputs['Surface'])


def proof(path, focus, width, height, angles, *, cell=384, clay=False):
  """One orthographic exposure of the same actual meshes at several angles."""
  scene = bpy.context.scene
  for mat in bpy.data.materials:
    if 'paint' in mat:
      preview_material(mat, clay)
  subjects = [ob for ob in scene.objects if ob.type == 'MESH']
  for obj in subjects:
    obj.hide_render = True
  for i, yaw in enumerate(angles):
    yaw,pitch = yaw if isinstance(yaw,tuple) else (yaw,0)
    turn = (Matrix.Rotation(math.radians(pitch),4,'X') @
            Matrix.Rotation(math.radians(-yaw),4,'Z'))
    place = Matrix.Translation(((i - (len(angles)-1)/2)*width, 0, 0))
    mat = place @ turn @ Matrix.Translation(-Vector(focus))
    for ob in subjects:
      if ob.get('exposure',i)!=i:
        continue
      if clay and ob.data.materials[0]['ink']:
        continue
      duplicate = bpy.data.objects.new('print.' + ob.name, ob.data)
      scene.collection.objects.link(duplicate)
      duplicate.matrix_world = mat @ ob.matrix_world
  lens = bpy.data.cameras.new('Orthographic')
  lens.type = 'ORTHO'
  lens.ortho_scale = max(width * len(angles), height)
  camera = bpy.data.objects.new('Print camera', lens)
  scene.collection.objects.link(camera)
  camera.location = (0, -6, 0)
  camera.rotation_euler = (math.pi/2, 0, 0)
  scene.camera = camera
  scene.world = bpy.data.worlds.new('Neutral')
  scene.world.use_nodes = True
  scene.world.node_tree.nodes.get('Background').inputs[0].default_value = rgb('#eff1f5')
  scene.render.engine = 'CYCLES'
  scene.cycles.samples = 3
  scene.cycles.use_denoising = False
  scene.cycles.max_bounces = 1
  scene.cycles.transparent_max_bounces = 20
  scene.view_settings.view_transform = 'Standard'
  scene.render.resolution_x = cell * len(angles)
  scene.render.resolution_y = round(cell * height / width)
  scene.render.resolution_percentage = 100
  scene.render.image_settings.file_format = 'PNG'
  scene.render.filepath = str(Path(path).resolve())
  bpy.ops.render.render(write_still=True)


def archive(folder, stem):
  """Editable files for the individual parts, independent of the proof camera."""
  folder = Path(folder) / stem
  folder.mkdir(parents=True, exist_ok=True)
  source = folder.with_suffix('.blend')
  if bpy.data.filepath and Path(bpy.data.filepath).resolve() == source.resolve():
    clean()
  with bpy.data.libraries.load(str(source)) as (original, _):
    names = sorted(original.collections)
  for name in names:
    clean()
    with bpy.data.libraries.load(str(source)) as (_, copied):
      copied.collections = [name]
    bpy.context.scene.collection.children.link(copied.collections[0])
    save(folder / (name.replace(' ', '-') + '.blend'))
