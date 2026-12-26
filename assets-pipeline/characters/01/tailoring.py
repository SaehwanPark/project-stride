"""Uniform panels share the deforming surface and one printed atlas."""

from math import atan2, pi, sin
from pathlib import Path

import bpy
from model import Surface, linear, mix, smooth, tint
from rig import SIDES


class Body(Surface):
  def __init__(self):
    super().__init__("Figure")
    self.zones = {}

  def seam(self, lower, upper, zone, flip=False, loop=True):
    first = len(self.faces)
    self.link(lower, upper, loop, flip)
    for i in range(first, len(self.faces)):
      self.zones[i] = zone

  def finish(self, arm):
    relief(self)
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
      front = 1 if sum(self.points[i].z + offset for i in poly.vertices) > 0 else -1
      for k in poly.loop_indices:
        point = self.points[data.loops[k].vertex_index]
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

  pink = (
    0.54 * band(48.5, 6)
    + 0.36 * band(104, 4)
    + 0.28 * band(78, 5)
    + 0.4 * band(119, 3)
    + 0.5 * band(74, 4)
  )
  return tuple(mix(a, b, pink) for a, b in zip(linear("ffdbb7"), linear("f69f84")))


def fingers(body, d, side):
  hand = "Hand" + side
  for j, length in enumerate([5.7, 6.96, 7.55, 6.87]):
    z = -2.34 + j * 1.72
    k = (j - 1.5) * 0.172
    body.sweep(
      [
        (d * 22.05, 74.6, z, 1.13, 1.07),
        (d * 22.05, 73.31, z + k * 0.13, 1.0, 0.92),
        (d * 21.34, 73.33 - length * 0.38, z + k * 0.35, 0.864, 0.882),
        (d * 19.52, 73.31 - length * 0.64, z + k, 0.82, 0.798),
        (d * 17.74, 73.21 - length * 0.687, z + k, 0.77, 0.794),
        (d * 16.55, 73.15 - length * 0.559, z + k, 0.69, 0.693),
        (d * 16.28, 73.42 - length * 0.495, z + k, 0.23, 0.22),
      ],
      lambda t, a, p: tint("ffc3a5", 1.03 - 0.26 * t),
      "Hand" + side,
      (0, 0, 1),
      steps=3,
      n=10,
    )
  body.sweep(
    [
      (d * 21.23, 78.97, 1.54, 1.21, 1.41),
      (d * 20.53, 76.27, 3.05, 1.64, 1.47),
      (d * 19.36, 74.9, 4.02, 1.19, 1.15),
      (d * 18.36, 72.83, 4.31, 1.09, 1.06),
      (d * 18.27, 71.65, 4.08, 0.64, 0.7),
      (d * 18.18, 71.46, 4.02, 0.21, 0.18),
    ],
    "ffcaad",
    hand,
    (0, 0, 1),
    steps=3,
    n=12,
  )


def shoes(arm):
  soles = Surface("Tempo")
  dark, white, lemon = "172241", "fffaf6", "ffdd12"
  for side, d in SIDES:
    x = 8.3 * d
    foot = "Foot" + side
    soles.loft([(0, x, 5.7, 4.7, 12.2), (0.87, x, 5.5, 5.25, 13.3), (2, x, 5.5, 5.4, 13.4)], dark, foot)
    soles.loft([(1, x, 5.5, 5.4, 13.32), (3.8, x, 5.5, 5.4, 13.69)], white, foot)
    soles.loft(
      [
        (3.55, x, 5.5, 5.3, 13.47),
        (5, x, 5.1, 5.12, 13.6),
        (7, x, 3.4, 4.9, 12.5),
        (10, x, 0.5, 4.44, 7.35),
        (12, x, 0.18, 4.1, 5.25),
      ],
      lemon,
      foot,
      22,
      2,
    )
    for s in [-1, 1]:
      soles.sweep(
        [
          (x + s * 3.2, 0.12, -4, 0.65, 0.12),
          (x + s * 2.3, 0.12, 2, 0.91, 0.12),
          (x + s * 2.6, 0.12, 13, 1.2, 0.12),
        ],
        lemon,
        foot,
      )
      soles.sweep(
        [
          (x + s * 4.15, 9, -3, 0.45, 0.35),
          (x + s * 5.22, 6, 4, 0.88, 0.32),
          (x + s * 4.8, 5.2, 10, 0.09, 0.15),
        ],
        dark,
        foot,
        (0, 1, 0),
      )
      soles.sweep(
        [
          (x + s * 3.2, 6, -4, 0.52, 0.59),
          (x + s * 1.7, 5.8, -7.3, 0.7, 0.52),
          (x, 7, -7.9, 0.94, 0.39),
        ],
        dark,
        foot,
        (0, 1, 0),
      )
    for i in range(4):
      soles.sweep(
        [
          (x - 2.2, 10.9 - i * 0.72, 5.2 + 1.52 * i, 0.35, 0.31),
          (x, 11.45 - i * 0.68, 5.4 + i * 1.57, 0.35, 0.26),
          (x + 2.2, 10.9 - i * 0.72, 5.7 + 1.52 * i, 0.35, 0.31),
        ],
        white,
        foot,
        (0, 0, 1),
      )
      soles.sweep(
        [
          (x - 3.8, 0.2, 4 * i, 0.11, 0.35),
          (x, 0.22, 4 * i + 0.75, 0.1, 0.39),
          (x + 3.8, 0.2, 4 * i, 0.11, 0.35),
        ],
        white,
        foot,
        (0, 1, 0),
      )

  soles.build(arm)
