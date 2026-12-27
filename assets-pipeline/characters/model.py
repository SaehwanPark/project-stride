"""Runner construction helpers. Author in centimetres, +Y up and +Z forward."""

from math import cos, pi, sin
from functools import lru_cache

import bpy
from mathutils import Vector

TAU = 2 * pi


def blender(point):
  x, y, z = point
  return Vector((x, -z, y)) * .01


def mix(a, b, t):
  return a + (b - a) * t


def unit(t):
  return max(0., min(1., t))


def smooth(a, b, value):
  t = unit((value - a) / (b - a))
  return t * t * (3 - 2 * t)


def weights(src, dst, factor):
  t = unit(factor)
  return {src: 1 - t, dst: t}


@lru_cache(None)
def linear(rgb):
  def channel(n):
    x = n / 255
    return x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4
  return tuple(channel(int(rgb[i:i + 2], 16)) for i in (0, 2, 4))


def tint(color, gain):
  return tuple(unit(x * gain) for x in (linear(color) if isinstance(color, str) else color))


def spline(knots, steps):
  """Cardinal spline through position, width, thickness and other authored values."""
  path = [Vector(knot) for knot in knots]
  for i in range(len(knots) - 1):
    p, q = path[i], path[i + 1]
    a = (q - path[max(0, i - 1)]) * .5
    b = (path[min(len(path) - 1, i + 2)] - p) * .5
    for j in range(steps):
      t = j / steps
      yield p + t * (a + t * (3 * (q - p) - 2 * a - b + t * (2 * (p - q) + a + b)))
  yield path[-1]


class Surface:
  def __init__(self, name):
    self.name = name
    self.points = []
    self.colors = []
    self.weights = []
    self.uv = []
    self.faces = []
    self.shapes = {}

  def vertex(self, point, color, bone, uv=(0, 0)):
    index = len(self.points)
    self.points.append(Vector(point))
    self.colors.append(linear(color) if isinstance(color, str) else color)
    self.weights.append({bone: 1} if isinstance(bone, str) else bone)
    self.uv.append(uv)
    return index

  def morph(self, key, index, delta):
    self.shapes.setdefault(key, {})[index] = Vector(delta)

  def link(self, previous, current, loop=True, flip=False):
    if previous is None:
      return
    n = len(current)
    for i in range(n if loop else n - 1):
      j = (i + 1) % n
      face = (previous[i], previous[j], current[j], current[i])
      self.faces.append(face[::-1] if flip else face)

  def loft(self, rows, palette, binding, n=24, steps=1, adjust=None, caps=True):
    """Horizontal rings from bottom to top. Each row is y, x, z, width/2, depth/2."""
    last = None
    rings = []
    for row in spline(rows, steps):
      y, x, z, width, depth = row[:5]
      current = []
      for j in range(n):
        angle = TAU * j / n
        p = Vector((x + width * sin(angle), y, z + depth * cos(angle)))
        if adjust:
          p = Vector(adjust(p, angle, row))
        c = palette(p, angle, row) if callable(palette) else palette
        w = binding(p, angle) if callable(binding) else binding
        current.append(self.vertex(p, c, w, (j / n, y / 170)))
      self.link(last, current)
      rings.append(current)
      last = current
    if caps:
      self.faces.extend([rings[0][::-1], rings[-1]])
    return rings

  def sweep(self, knots, color, bind, axis=(1, 0, 0), steps=3, n=8):
    """Closed tapered sections along a hand-drawn path with two independent radii."""
    path = list(spline(knots, steps))
    last, rings = None, []
    for i, row in enumerate(path):
      at = Vector(row[:3])
      t = i / (len(path) - 1)
      tangent = Vector((path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)])[:3]).normalized()
      across = Vector(axis(t) if callable(axis) else axis)
      if abs(tangent.dot(across.normalized())) > .997:
        across = tangent.orthogonal()
      minor = tangent.cross(across).normalized()
      major = minor.cross(tangent).normalized()
      current = []
      for j in range(n):
        a = TAU * j / n
        p = at + major * (max(.004, row[3]) * cos(a)) + minor * (max(.004, row[4]) * sin(a))
        c = color(t, a, p) if callable(color) else color
        bone = bind(t, p) if callable(bind) else bind
        current.append(self.vertex(p, c, bone, (j / n, t)))
      self.link(last, current)
      rings.append(current)
      last = current
    self.faces.extend([rings[0][::-1], rings[-1]])
    return rings

  def build(self, armature):
    data = bpy.data.meshes.new(self.name)
    data.from_pydata([blender(p) for p in self.points], [], self.faces)
    data.update()
    data.polygons.foreach_set("use_smooth", [True] * len(data.polygons))
    uv = data.uv_layers.new(name="Cut")
    uv.data.foreach_set("uv", [k for loop in data.loops for k in self.uv[loop.vertex_index]])
    paint = data.color_attributes.new(name="Pigment", type="BYTE_COLOR", domain="POINT")
    paint.data.foreach_set("color", [k for color in self.colors for k in (*color, 1.)])
    obj = bpy.data.objects.new(self.name, data)
    bpy.context.collection.objects.link(obj)
    material = bpy.data.materials.new(self.name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    base = nodes.get("Principled BSDF")
    attr = nodes.new("ShaderNodeVertexColor")
    attr.layer_name = paint.name
    attr.location.x = -450
    material.node_tree.links.new(attr.outputs[0], base.inputs["Base Color"])
    data.materials.append(material)
    if self.shapes:
      obj.shape_key_add(name="Basis")
      for key, displacements in self.shapes.items():
        # Each corrective is a delta from bind, never from previously authored keys.
        shape = obj.shape_key_add(name=key, from_mix=False)
        shape.value = 0
        for i, delta in displacements.items():
          shape.data[i].co += blender(delta)
    if armature is None:
      return obj
    groups = {}
    for i, binding in enumerate(self.weights):
      for name, weight in binding.items():
        if weight <= 1e-6:
          continue
        if name not in groups:
          if not armature.data.bones.get(name):
            raise ValueError(f"{self.name} has no bone {name}")
          groups[name] = obj.vertex_groups.new(name=name)
        groups[name].add([i], weight, "REPLACE")
    obj.parent = armature
    obj.modifiers.new("Deform", "ARMATURE").object = armature
    return obj
