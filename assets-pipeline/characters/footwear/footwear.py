"""The quarter and its overlays share a curved cut from the plate to the top."""

from math import cos, pi, sin
from pathlib import Path

import bpy
from last import CODES, FILM, KNIT, LACE, Pair
from mathutils import Vector
from model import mix, smooth, spline, tint
from sole import COLORS, SECTIONS, cut, midsole, pads, stations


class Cut:
  def __init__(self, p, m, at):
    self.p = p
    self.m = m
    self.at = at
    self.base, self.bolt, self.dark, self.white, self.rubber = COLORS[m]

  def uv(self, z, v, d=1, raise_by=0.0):
    _, x, w, y, h, top = self.at(z)
    # v=0 follows the midsole. v=1 is the centre of the tongue.
    a = pi * 0.5 * v
    width = w * (0.928 + 0.034 * sin(a))
    lift = cos(a)
    if v > 1:
      lift = -abs(lift)
    h0 = y + h + 0.01
    return Vector(
      (x + d * (width * lift + raise_by * cos(a)), mix(h0, top, sin(a)) + raise_by * sin(a), z)
    )

  def cover(self):
    p = self.p
    p.zone = KNIT
    last = None
    rows = [cut(j / SECTIONS) for j in range(1, SECTIONS)]
    for z in rows:
      ids = []
      for i in range(27):
        v = i / 13.0
        point = self.uv(z, v)
        edge = min(v, 2 - v)
        pigment = tint(
          "ffffff", 0.75 + 0.12 * sin(edge * pi) + 0.23 * edge - 0.18 * smooth(-1.2, -7.0, z)
        )
        ids.append(p.vertex(point, pigment))
        p.uv[-1] = ((z + 8.34) / 28.07, 1.0 - (1.0 - edge) * 0.823)
      p.link(last, ids)
      if last is None:
        p.faces.append(ids[::-1])
      last = ids
    p.faces.append(last)
    p.zone = FILM
    h = [10.63, 12.23, 10.42, 11.38][self.m]

    def collar(p, a, row):
      p.y += 0.68 * cos(2 * a) - 0.17 * cos(a)
      return p

    p.loft(
      [
        (h - 3, 0, -0.61, 4.3, 5.88),
        (h - 1.28, 0, -0.48, 4.19, 5.33),
        (h, 0, -0.24, 4.08, 4.86),
        (h + 0.72, 0, -0.16, 3.78, 4.59),
        (h + 0.67, 0, -0.16, 3.38, 4.26),
        (h - 0.72, 0, -0.16, 2.91, 3.82),
      ],
      self.dark,
      None,
      30,
      3,
      adjust=collar,
    )
    p.loft(
      [
        (h - 1.13, 0, -0.48, 4.22, 5.46),
        (h - 0.75, 0, -0.39, 4.24, 5.36),
        (h - 0.72, 0, -0.31, 4.06, 5.22),
      ],
      self.bolt if self.m != 3 else self.white,
      None,
      30,
      1,
      adjust=collar,
    )

  def strip(self, d, points, col, h=0.096, mat=FILM):
    p = self.p
    p.zone = mat
    previous = None
    for z, v, w in spline(points, 3):
      ids = []
      for x, depth in [
        (-1, -0.043),
        (-1, h * 0.69),
        (-0.66, h),
        (0, h * 1.16),
        (0.66, h),
        (1, h * 0.69),
        (1, -0.043),
      ]:
        ids.append(p.vertex(self.uv(z, v + x * w, d, depth), tint(col, 0.9 + 0.1 * (1 - abs(x)))))
      if d < 0:
        ids.reverse()
      if not previous:
        p.faces.append(ids[::-1])
      p.link(previous, ids)
      previous = ids
    p.faces.append(previous)

  def strap(self, start, slope, w, c, offset=0.154):
    self.p.zone = LACE
    prev = None
    for j in range(19):
      t = j / 18.0
      v = 0.594 + 0.812 * t
      ids = []
      for a, b in [
        (1.0, -0.094),
        (0.97, 0.021),
        (0.91, 0.117),
        (0, 0.15),
        (-0.91, 0.117),
        (-0.97, 0.021),
        (-1.0, -0.094),
      ]:
        d = offset * (0.66 + 0.34 * sin(pi * t)) + b
        q = self.uv(start + t * slope + w * a, v, 1, d)
        ids.append(self.p.vertex(q, tint(c, 1.0 - 0.22 * abs(a))))
      if prev is None:
        self.p.faces.append(ids[::-1])
      self.p.link(prev, ids)
      prev = ids
    self.p.faces.append(prev)

  def detail(self):
    m, p = self.m, self.p
    dark, bolt, white = self.dark, self.bolt, self.white
    for d in (-1, 1):
      self.strip(
        d,
        [(3.37, 0.55, 0.071), (5.49, 0.608, 0.093), (9.6, 0.609, 0.113), (11.82, 0.617, 0.014)],
        "f9a417" if m == 3 else dark,
        0.127,
      )
    if m == 2:
      self.strap(5.77, 1.38, 0.937, bolt, 0.083)
      self.strap(9.68, -1.21, 0.916, white, 0.097)
    else:
      lace = white if m == 3 else "bbc5e1" if m == 0 else bolt
      for j in range(5):
        self.strap(4.59 + j * 1.39, 0.54, 0.196, lace, 0.194)
        self.strap(5.13 + j * 1.39, -0.54, 0.169, lace, 0.037)
      p.zone = LACE
      root = self.uv(5.03, 1.0)
      for d in (-1, 1):
        p.sweep(
          [
            (*root, 0.2, 0.18),
            (d * 1.4, root.y + 0.64, 5.31, 0.24, 0.17),
            (d * 2.13, root.y + 0.83, 5.78, 0.21, 0.17),
            (d * 2.02, root.y + 0.67, 6.31, 0.21, 0.18),
            (d * 0.87, root.y + 0.29, 5.84, 0.17, 0.15),
            (*root, 0.19, 0.14),
          ],
          lace,
          None,
          (0.21, 1, 0.09),
          3,
          8,
        )
    h = [10.63, 12.23, 10.42, 11.38][m]
    # Reinforce the binding with a woven pull tab down to the weld.
    if m in [0, 3]:
      p.zone = FILM
      p.sweep(
        [
          (0, 5.14, -8.14, 0.58, 0.21),
          (0, 7.6, -7.43, 1.21, 0.34),
          (0, h - 0.26, -5.94, 1.15, 0.31),
          (0, h + 0.96, -5.24, 1.0, 0.28),
          (0, h + 0.64, -4.6, 1.0, 0.19),
        ],
        bolt,
        None,
        (1, 0, 0),
        3,
        12,
      )
    if m in [1, 2]:
      p.zone = LACE
      h = 12.2 if m == 1 else 10.48
      p.sweep(
        [
          (0, 7, -7.73, 1.07, 0.37),
          (0, h, -6.23, 1.11, 0.24),
          (0, h + 1.82, -6.33, 1.07, 0.23),
          (0, h + 1.85, -5.28, 1.07, 0.28),
          (0, h - 0.72, -4.48, 0.93, 0.27),
        ],
        bolt,
        None,
        (1, 0, 0),
        4,
        8,
      )


def make(rig):
  for m, code in enumerate(CODES):
    p = Pair(code)
    at = stations(m)
    cut = Cut(p, m, at)
    cut.cover()
    cut.detail()
    midsole(p, m, at)
    pads(p, m, at)
    obj = p.finish(rig)
    obj.hide_set(m != 3)
    tree = obj.data.materials[0].node_tree
    img = tree.nodes.new("ShaderNodeTexImage")
    img.image = bpy.data.images.load(str(Path(__file__).with_name("sign" + str(m) + ".png")))
    img.image.pack()
    bsdf = tree.nodes.get("Principled BSDF")
    mix = tree.nodes.new("ShaderNodeMixRGB")
    mix.blend_type = "MULTIPLY"
    mix.inputs[0].default_value = 1.0
    paint = next(node for node in tree.nodes if node.type == "VERTEX_COLOR")
    tree.links.new(img.outputs[0], mix.inputs[1])
    tree.links.new(paint.outputs[0], mix.inputs[2])
    tree.links.new(mix.outputs[0], bsdf.inputs["Base Color"])
