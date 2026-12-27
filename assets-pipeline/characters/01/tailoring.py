"""Uniform panels share the deforming surface and one printed atlas."""

from math import atan2, pi, sin
from pathlib import Path

import bpy
from model import Surface, linear, mix, smooth
from outfit import Outfit


class Body(Surface):
  def __init__(self):
    super().__init__("Figure")
    self.zones = {}

  def seam(self, lower, upper, zone, flip=False, loop=True):
    first = len(self.faces)
    self.link(lower, upper, loop, flip)
    for i in range(first, len(self.faces)):
      self.zones[i] = zone

  def finish(self, arm, plan):
    relief(self)
    flat = self.points.copy()
    plan.frame.fit(self, plan.tailor)
    outfit = Outfit(self, plan.frame)
    from bolero import jacket
    from kit_rig import cut_rig
    from trims import belt, piping, trainers
    from wrap import pleats

    cut_rig(arm)
    jacket(arm, outfit)
    piping(outfit)
    belt(arm)
    trainers(arm)
    pleats(outfit.tails)
    outfit.build(arm)
    obj = self.build(arm)
    data = obj.data
    data.materials[0].name = "Skin"
    material = bpy.data.materials.new("Suit")
    material.use_nodes = True
    tree = material.node_tree
    base = tree.nodes.get("Principled BSDF").inputs["Base Color"]
    img = tree.nodes.new("ShaderNodeTexImage")
    img.image = bpy.data.images.load(str(Path(__file__).with_name("kit.png")))
    img.image.pack()
    tree.links.new(img.outputs[0], base)
    data.materials.append(material)
    shorts = material.copy()
    shorts.name = "Shorts"
    data.materials.append(shorts)
    uv = data.uv_layers[0].data
    for poly in data.polygons:
      zone = self.zones.get(poly.index, "Skin")
      if zone == "Skin":
        continue
      poly.material_index = 2 if zone == "Lycra" else 1
      offset = 0.62 if zone == "Lycra" else 1.3 if zone in ["Grip", "Tape"] else 0
      front = 1 if sum(flat[i].z + offset for i in poly.vertices) > 0 else -1
      for k in poly.loop_indices:
        point = flat[data.loops[k].vertex_index]
        u, v = cut(zone, point, front)
        uv[k].uv = (u / 1440, 1 - v / 480)
    return obj


def branch(v, u, front):
  # Split UV loops at the inner seam. Never interpolate the outer graphic across a wrap.
  a = atan2(v, u)
  if u < 0 and abs(a) > pi * 0.68:
    return front * abs(a)
  return a


def cut(zone, p, front):
  x, y, z = p
  if zone == "Suit":
    return (240 if front > 0 else 720) + 11 * x * front, 10 * (140 - y)
  if zone == "Lycra":
    a = branch(z + 0.62, abs(x) - 8.35, front)
    return 1320 + 35 * a, 10 + 10.3 * (94.6 - y)
  if zone in ["Sleeve", "Trim"]:
    a = branch(z, abs(x) - 17.44, front)
    return 1080 + 35 * a, 8 + (136 - y) * 12
  a = branch(z + 1.3 * smooth(10, 29, y), abs(x) - 8.45, front)
  return 1200 + 71 * a, 248 + (35 - y) * 7.83


def relief(body):
  # Raised coverstitch along the original panels and a compressed fold at
  # the waist. Keep the ridges on the same vertices as the underlying fabric.
  zones = [set() for p in body.points]
  for i, face in enumerate(body.faces):
    for v in face:
      zones[v].add(body.zones.get(i, "Skin"))
  for p, fabric in zip(body.points, zones):
    x, y, z = abs(p.x), p.y, p.z
    side = 1 if p.x > 0 else -1
    if {"Sleeve", "Suit"} <= fabric:
      p.z += (0.094 if z > 0 else -0.094) * smooth(1, 3, abs(z))
    if "Trim" in fabric:
      p.x += 0.14 * side * smooth(14, 21, x)
      p.z += 0.024 * z
    if "Suit" not in fabric:
      continue
    # Section of the raised front panel between the two side darts.
    if 114.1 < y < 130.8 and z > 0:
      depth = 11.47 - 0.015 * (y - 118.5) ** 2 - 0.023 * x * x
      f = smooth(114, 119, y) * smooth(131, 127, y) * smooth(13.0, 7.6, x) * smooth(2.0, 6.0, z)
      p.z = mix(z, depth, f)
    if 96 < y < 116:
      h = smooth(115, 104, y) * smooth(95, 101, y)
      tension = sin((y + abs(x - 1) * 0.24) * 1.72) + 0.53 * sin((y - p.x * 0.31) * 2.74)
      p.z += z * h * tension * 0.016
      p.x += p.x * h * 0.007 * tension
    if 94 < y < 95:
      p.x *= 1.012
      p.z *= 1.012


def skin(p):
  def band(y, r):
    return smooth(r, 0, abs(p.y - y))

  # A blush on the patella, never a horizontal ring around the popliteal fold.
  cap = smooth(-1.8, 4.5, p.z) * smooth(6.4, 0, abs(abs(p.x) - 8.3))
  pink = (
    0.27 * cap * band(48.1 + 0.22 * (abs(p.x) - 8.3), 8.7)
    + 0.36 * band(104, 4)
    + 0.28 * band(78, 5)
    + 0.4 * band(119, 3)
    + 0.5 * band(74, 4)
  )
  return tuple(mix(a, b, pink) for a, b in zip(linear("ffdbb7"), linear("f69f84")))
