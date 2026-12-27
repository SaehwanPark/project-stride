"""Orbital panel. Edge loops follow the two lids to the hairline and chin."""

from itertools import pairwise
from math import cos, exp, pi, sin, sqrt
from pathlib import Path

import bpy
from model import Surface, linear, mix, smooth, spline, unit

# x and z on each horizontal cross section are cubic quadrants.
CAGE = list(
  spline(
    [
      (138.92, 0.16, 8.96, 8.41, 8.15),
      (139.44, 2.02, 9.87, 6.28, 4.67),
      (140.57, 4.29, 10.37, 4.42, 1.35),
      (142.08, 6.41, 10.49, 2.84, -3.2),
      (143.66, 8.15, 10.79, 1.67, -7.22),
      (145.52, 9.16, 10.93, 0.39, -9.07),
      (147.34, 9.92, 11.05, 0, -10.77),
      (149.49, 10.16, 11.01, 0, -11.42),
      (152.31, 10.35, 11.33, 0.26, -11.75),
      (156.28, 10.32, 11.24, -0.26, -11.74),
      (160.14, 9.32, 10.4, -0.82, -11.01),
      (163.48, 7.07, 7.51, -0.8, -8.28),
      (165.48, 3.82, 3.59, -0.57, -4.58),
      (166.01, 0.42, -0.12, -0.57, -1.03),
    ],
    5,
  )
)


def shape(x, y):
  return exp(-x * x - y * y)


def contour(y):
  for a, b in pairwise(CAGE):
    if a[0] <= y <= b[0]:
      return a.lerp(b, (y - a[0]) / (b[0] - a[0]))
  return CAGE[0]


def ridge(x, y, c=None):
  _, w, front, z, _ = contour(y) if c is None else c
  r = min(1.0, abs(x / w))
  v = 1 - sqrt(max(0, 1 - r * r))
  ratio = 1 - v + 0.441 * v * (1 - v)
  h = mix(z, front, ratio)
  h += 0.86 * shape(x / 0.75, (y - 146.68) / 2.25) + 1.07 * shape(x / 0.85, (y - 145.87) / 0.73)
  h += 0.34 * shape(x / 2.13, (y - 142.98) / 0.36) - 0.21 * shape(x / 1.91, (y - 141.91) / 0.61)
  h -= 0.12 * shape((abs(x) - 4.15) / 2.96, (y - 150.64) / 1.29)
  return h


def skin(x, y):
  t = min(
    0.96,
    0.67 * shape((abs(x) - 5.4) / 2.7, (y - 146.97) / 1.14)
    + 0.64 * shape(x / 1.0, (y - 145.64) / 0.84)
    + 0.55 * shape(x / 1.82, (y - 142.68) / 0.73)
    + 0.83 * shape((abs(x) - 4.41) / 3.05, (y - 150.86) / 1.59)
    + smooth(152.75, 155.8, y),
  )
  return tuple(mix(a, b, t) for a, b in zip(linear("ffe0c4"), linear("ee9282")))


def lid(u):
  # Fold a little lid over the top of the iris, heavier on the outer corner.
  t = u * pi
  arch = sin(t) ** 0.66
  y = 148.67 + 0.95 * u
  return y - 1.55 * sin(t) ** 0.61, y + 1.52 * arch + 0.045 * sin(2 * t)


def panel():
  grid = []
  for row in CAGE:
    if row[0] < 141.8:
      grid.append((lambda u, h=row[0]: h, "skin"))

  def lip(u):
    return max(0.002, 1 - (u * 3.509) ** 2)

  grid += [
    (lambda u: 142.27 + 0.16 * lip(u), "skin"),
    (lambda u: 142.66 - 0.024 * lip(u), "skin"),
    (lambda u: 142.66 + 0.071 * lip(u), "lip"),
    (lambda u: 142.66 + 0.134 * lip(u), "inside"),
    (lambda u: 142.66 + 0.298 * lip(u), "tooth"),
    (lambda u: 142.66 + 0.401 * lip(u), "lip"),
    (lambda u: 143.33 + 0.29 * lip(u), "skin"),
  ]
  for h in [143.91, 144.41, 144.88, 145.32, 145.64, 145.87, 146.08, 146.34, 146.63]:
    grid.append((lambda u, k=h: k, "skin"))
  for t in [0.39, 0.71, 0.92]:
    grid.append((lambda u, w=t: mix(146.63, lid(u)[0] - 0.04, w), "skin"))
  grid.append((lambda u: lid(u)[0] - 0.05, "skin"))
  grid.append((lambda u: lid(u)[0] + 0.054, "rim"))
  for i in range(1, 11):
    grid.append(
      (lambda u, v=i / 10: mix(lid(u)[0] + 0.054, max(lid(u)[0] + 0.092, lid(u)[1]), v), "iris")
    )
  grid.append(
    (lambda u: max(lid(u)[0] + 0.13, lid(u)[1]) + 0.094 + 0.27 * u + 0.28 * sin(u * pi), "line")
  )
  grid.append(
    (lambda u: max(lid(u)[0] + 0.18, lid(u)[1]) + 0.13 + 0.27 * u + 0.36 * sin(u * pi), "line")
  )
  for t in [0.12, 0.3, 0.59, 0.82, 1]:
    grid.append(
      (
        lambda u, w=t: mix(
          max(lid(u)[0] + 0.18, lid(u)[1]) + 0.13 + 0.27 * u + 0.36 * sin(u * pi), 153.36, w
        ),
        "skin",
      )
    )
  for row in CAGE:
    if row[0] > 153.42:
      grid.append((lambda u, h=row[0]: h, "skin"))
  return grid


def form(mesh):
  # Horizontal panel shares every border vertex. Shader seams live only on loops.
  prev = None
  polygons = {}
  palette = {
    "rim": "86403f",
    "line": "1a1024",
    "inside": "521e2c",
    "lip": "6c2c37",
    "tooth": "fff5e9",
  }
  for height, part in panel():
    loop = []
    for j in range(132):
      index = abs(j - 48)
      q = min(1, max(0, (index - 6) / 29))
      u = index / 48 if part in ["inside", "tooth", "lip"] or height(0) < 144 else q
      h = height(u)
      _, w, _, z, back = contour(h)
      # Keep the angular samples dense over the eye.
      if j <= 96:
        x = (j / 48 - 1) * w
        f = ridge(x, h)
        if part == "iris":
          f += (
            0.112
            * sin(q * pi)
            * max(0, sin((h - lid(q)[0]) / max(0.1, lid(q)[1] - lid(q)[0]) * pi))
          )
        c = skin(x, h)
      else:
        angle = (j - 96) / 36 * pi
        x = w * cos(angle)
        f = z + (back - z) * sin(angle)
        c = "f2b092"
      uv = (0.5 + (x - (4.14 if x > 0 else -4.14)) / 10.0, 0.5 + (h - 149.16) / 4.83)
      loop.append(mesh.vertex((x, h, f), c, "Head", uv))
    if not prev:
      mesh.faces.append(loop[::-1])
    else:
      start = len(mesh.faces)
      mesh.link(prev, loop)
      for j in range(96):
        x = abs(j + 0.5 - 48)
        if part in ["lip", "inside", "tooth"] and x < 14:
          polygons[start + j] = part
        if part in ["rim", "line", "iris"] and 6 < x < 35:
          polygons[start + j] = part
    prev = loop
  mesh.faces.append(prev)
  return polygons, palette


def material(obj, polygons, palette, iris=None):
  slots = {}
  for part in ["iris", *palette]:
    mat = bpy.data.materials.new("Eyes" if part == "iris" else "Ink" + part)
    mat.use_nodes = True
    tree = mat.node_tree
    base = tree.nodes.get("Principled BSDF").inputs["Base Color"]
    if part == "iris":
      tex = tree.nodes.new("ShaderNodeTexImage")
      tex.image = bpy.data.images.load(str(iris or Path(__file__).with_name("iris.png")))
      tex.image.pack()
      tree.links.new(tex.outputs[0], base)
    elif part == "Palate":
      attr = tree.nodes.new("ShaderNodeVertexColor")
      attr.layer_name = "Pigment"
      tree.links.new(attr.outputs[0], base)
    else:
      base.default_value = (*linear(palette[part]), 1.0)
    slots[part] = len(obj.data.materials)
    obj.data.materials.append(mat)
  for j, name in polygons.items():
    obj.data.polygons[j].material_index = slots[name]


def ear(mesh, d):
  last = None
  rows = [
    (0.12, -1.4, "c96a5d"),
    (0.76, -1.12, "ce7360"),
    (0.99, -0.61, "d87564"),
    (1, 0.022, "ec8e70"),
    (0.94, 0.23, "ffc39e"),
    (0.83, 0.54, "ffdbb2"),
    (0.69, 0.52, "ffc79b"),
    (0.55, 0.24, "ee8c70"),
    (0.43, 0.12, "dd7864"),
    (0.28, 0.13, "c75e56"),
    (0.075, 0.25, "cc6855"),
  ]
  for r, k, col in rows:
    ring = []
    for j in range(28):
      a = j * pi / 14
      u = r * cos(a)
      v = r * sin(a)
      x = 10.94 + 1.15 * u * (1 + 0.23 * v) + 0.84 * v + 0.75 * k
      z = 2.67 - 1.14 * u - 0.41 * v + 0.68 * k
      ring.append(mesh.vertex((d * x, 147.68 + 2.78 * v, z), col, "Head"))
    mesh.link(last, ring, True, d < 0)
    if not last:
      mesh.faces.append(ring[::-1] if d > 0 else ring)
    last = ring
  mesh.faces.append(last if d > 0 else last[::-1])
  mesh.sweep(
    [
      (10.04 * d, 145.71, 3.56, 0.17, 0.13),
      (10.91 * d, 146.96, 3.48, 0.36, 0.26),
      (11.53 * d, 147.99, 3.07, 0.24, 0.17),
      (11.75 * d, 148.58, 2.87, 0.077, 0.05),
    ],
    "ffbe96",
    "Head",
    (0.65 * d, 0, -1),
    steps=5,
  )
  mesh.sweep(
    [
      (10.56 * d, 146.24, 3.76, 0.16, 0.08),
      (10.56 * d, 147.51, 3.99, 0.37, 0.37),
      (10.18 * d, 148.14, 4.14, 0.09, 0.05),
    ],
    "f89f7d",
    "Head",
    (0.54 * d, 0, -1),
  )


def details(pen, d):
  from expression import trace

  def stroke(path, c):
    first = len(pen.points)
    last = None
    for x, y, w in spline(path, 6):
      strip = []
      for s in (-1, 1):
        h = y + s * w
        strip.append(pen.vertex((d * x, h, ridge(x, h) + 0.063), c, "Head"))
      pen.link(last, strip, False, d > 0)
      last = strip
    trace(pen, first, c, ridge)

  dark = "1a1024"
  stroke(
    [
      (5.52, 150.96, 0.025),
      (6.48, 150.78, 0.241),
      (7.18, 150.39, 0.423),
      (7.78, 150.47, 0.158),
      (8.2, 150.86, 0.009),
    ],
    dark,
  )
  stroke([(6.22, 150.64, 0.115), (6.74, 150.85, 0.147), (6.91, 151.27, 0.008)], dark)
  stroke([(6.91, 149.71, 0.085), (7.48, 149.49, 0.15), (8.06, 149.78, 0.01)], dark)
  stroke([(2.11, 151.13, 0.009), (3.88, 151.81, 0.06), (5.87, 151.96, 0.01)], "b46852")
  stroke(
    [(1.59, 151.86, 0.135), (3.79, 153.09, 0.296), (5.38, 153.49, 0.193), (7.14, 153.36, 0.01)],
    "21132a",
  )
  for j in range(3):
    x = 5.22 + j * 0.41
    stroke([(x, 146.28, 0.007), (x + 0.14, 146.55, 0.046), (x + 0.29, 146.74, 0.012)], "f1907c")
  if d == 1:
    stroke([(-0.32, 146.08, 0.023), (-0.15, 146.14, 0.076), (0.19, 146.26, 0.02)], "fffdeb")
    stroke([(-0.09, 145.4, 0.017), (0.33, 145.4, 0.057), (0.6, 145.59, 0.013)], "cb6b59")


def iseol(x, y, z):
  # Tip both lids and their ink together around the iris. Fade out before the hairline.
  side = abs(x)
  u = unit((side - 1.26) / 6.2)
  dy = y - (148.67 + 0.95 * u)
  eye = smooth(0.26, 1.26, side) * smooth(9.52, 7.54, side) * smooth(4.68, 1.72, abs(dy))
  lift = 0.26 - 0.73 * u + 0.25 * dy * sin(pi * u) ** 0.65
  chin = smooth(142.44, 138.92, y)
  cheek = shape((side - 6.3) / 3.2, (y - 144.41) / 1.98)
  front = smooth(0, 7, z)
  return (
    x * (1 + 0.071 * chin + 0.033 * cheek * smooth(2.2, 5.68, side)),
    y + 0.47 * chin + eye * lift * front,
    z + front * (0.29 * cheek - 0.24 * shape(x / 1.23, (y - 145.89) / 0.85)),
  )


def sculpt(arm):
  from expression import act
  from features import Features
  from lips import Mouth, sculpt_lips
  from portraiture import warp

  face, ear_mesh, pen = map(Surface, ["Complexion", "Auricle", "Ink"])
  polygons, palette = form(face)
  rows = panel()
  act(face, rows, lid, ridge)
  for d in [1, -1]:
    ear(ear_mesh, d)
    details(pen, d)

  model = Features(
    spacing=0.086,
    tip=-0.26,
    arch=0.054,
    bowl=0.105,
    cheek=0.28,
    jaw=0.043,
    chin=0.24,
    bridge=-0.166,
  ).fit(iseol)
  cx, cy, _ = model(4.14, 149.16, 11)
  for part in (face, pen):
    warp(part, model, (cx, cy))
  palette.update(lip="702d39", inside="431929")
  mouth = Mouth(1.04, 1.34, 0.78, 0.03, 0.032, 0.046, 1.19, "ec8070")
  sculpt_lips(face, rows, polygons, palette, mouth)
  material(face.build(arm), polygons, palette)
  ear_mesh.build(arm)
  pen.build(arm)
