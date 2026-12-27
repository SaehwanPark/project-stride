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
    jacket(outfit)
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
    uv = data.uv_layers[0].data
    for poly in data.polygons:
      zone = self.zones.get(poly.index, "Skin")
      if zone == "Skin":
        continue
      poly.material_index = 1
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


def jacket(coat):
  # An open storm collar leads to a high, forked back. The short darts
  # at the front repeat the two gold clips at the temple.
  for d in (-1, 1):
    coat.fold(
      d,
      [
        (133.9, 4.7, 8.6),
        (131.2, 4.2, 14.1),
        (127.1, 7.8, 14.4),
        (120.8, 8.65, 12.27),
        (115, 7.66, 11.6),
        (110.3, 5.43, 10.62),
        (106.4, 8.87, 10.3),
      ],
      ("079dba", "142751", "fffad8"),
      loft=1.31,
    )
    coat.fold(
      d,
      [(134.25, 4.81, 6.79), (132, 2.65, 10.9), (129.3, 1.1, 8.5), (128.42, 1.58, 2.31)],
      ("e9ffff", "132e4e", "ffde21"),
      loft=0.76,
      overlap=1.28,
    )
    coat.fold(
      d,
      [
        (133.4, 3.44, 7.46),
        (130, 6.51, 13.92),
        (124.4, 8.86, 13.21),
        (117.6, 8.42, 11.71),
        (111.7, 5.71, 10.6),
        (109.5, 6.83, 9.73),
      ],
      ("0acddd", "143453", "ffdf25"),
      -1,
      1.02,
    )
    coat.vent(
      d,
      (0.43, 10.32, 111, 109.3),
      [
        (1.4, 12.5, 7.86),
        (5.1, 17.3, 9.76),
        (10.51, 18.8, 12.9),
        (16.9, 21.1, 14.1),
        (16.4, 10.8, 12.2),
      ],
      ("0cb9cc", "13234c", "eaffff", "ffdf1c"),
      2.25,
      0.89,
    )
  coat.clasp(0, 130.85, 1.61, ("123363", "13354b", "ffc00b", "fff978", "ffffff"), 4, 2.53)
  coat.cuff(
    1,
    [
      (82.1, 21.48, 2.12, 2.68),
      (82.3, 21.48, 2.61, 3.12),
      (83.36, 21.41, 2.71, 3.32),
      (84.26, 21.3, 2.91, 3.59),
      (86.12, 21.05, 3.14, 3.93),
      (86.5, 21.05, 2.81, 3.43),
    ],
    ("14304e", "14304e", "ffdb26", "ffea39", "155396", "122e4d"),
  )
