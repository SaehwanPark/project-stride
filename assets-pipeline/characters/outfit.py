"""Cut fitted facings on the posed jersey and line the free panels on both sides."""

from math import cos, pi, sin

from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
from model import Surface, mix, smooth, spline, tint, weights


def sheet(mesh, outside, inside, flip):
  # Sew both hems. A back-facing fold must still show the darker lining.
  for grid, reverse in [(outside, flip), (inside, not flip)]:
    for a, b in zip(grid, grid[1:]):
      mesh.link(a, b, False, reverse)
  for k in (0, -1):
    mesh.link(outside[k], inside[k], False, flip != (k == 0))
    mesh.link([r[k] for r in outside], [r[k] for r in inside], False, flip != (k != 0))


class Outfit:
  def __init__(self, body, frame):
    self.body = body
    self.frame = frame
    self.yoke = Surface("Yoke")
    self.tails = Surface("Flaps")
    self.tris = [
      (face[0], face[i], face[i + 1]) for face in body.faces for i in range(1, len(face) - 1)
    ]
    self.tree = BVHTree.FromPolygons(body.points, self.tris, all_triangles=True)

  def build(self, arm):
    self.yoke.build(arm)
    self.tails.build(arm)

  def anchor(self, x, height, face):
    # Project in the fitted frame. Copy the same skin weights and breath
    # delta as the triangle under this stitch, including at shoulder seams.
    x, y, _ = self.frame.position(x, height, 0, False)
    p, _, k, _ = self.tree.ray_cast(Vector((x, y, 30 * face)), Vector((0, 0, -face)), 31)
    if p is None:
      raise ValueError(f"Pattern off jersey at {(x, height, face)}")
    ids = self.tris[k]
    coords = [self.body.points[i] for i in ids]
    basis = barycentric_transform(
      p, *coords, Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
    )
    w = {}
    breath = Vector((0, 0, 0))
    deltas = self.body.shapes.get("Breath", {})
    for i, u in zip(ids, basis):
      for name, factor in self.body.weights[i].items():
        w[name] = w.get(name, 0) + max(0, u) * factor
      if i in deltas:
        breath += deltas[i] * u
    # Keep Blender and the four-influence runtime skin in agreement.
    w = dict(sorted(w.items(), key=lambda pair: -pair[1])[:4])
    total = sum(w.values())
    return p, {name: value / total for name, value in w.items()}, breath

  def fold(self, d, rows, palette, face=1, loft=0.7, overlap=0):
    """A fitted lapel. Each row gives pattern height, inside and outside x."""
    fill, edge, flash = palette
    shell, lining = [], []
    for y, inner, outer in spline(rows, 4):
      top, under = [], []
      for u in (0, 0.05, 0.1, 0.14, 0.17, 0.28, 0.41, 0.56, 0.72, 0.86, 0.94, 1):
        p, w, air = self.anchor(d * mix(inner, outer, u), y, face)
        pleat = overlap + 0.2 + loft * (0.43 + 0.57 * sin(pi * u)) + 0.11 * sin(u * 2.4 * pi)
        colour = edge if u < 0.06 or u > 0.93 else flash if u <= 0.14 else fill
        for row, z, tone in [(top, pleat, colour), (under, 0.02 + overlap, edge)]:
          j = self.yoke.vertex(p + Vector((0, 0, face * z)), tone, w)
          if air.length_squared:
            self.yoke.morph("Breath", j, air)
          row.append(j)
      shell.append(top)
      lining.append(under)
    sheet(self.yoke, shell, lining, face * d * (rows[-1][0] - rows[0][0]) < 0)

  def vent(self, d, seam, tips, palette, flutes=2, relief=0.58):
    """Lined panel from the waist seam to a hand-cut curved lower edge.

    Seam is (inner x, outer x, inner y, outer y). Each tip gives x and
    the downward and rearward lengths relative to the fitted anchor.
    """
    fill, dark, light, piping = palette
    side = "L" if d > 0 else "R"
    x0, x1, y0, y1 = seam
    hem = list(spline(tips, 6))
    anchors = []
    for i, end in enumerate(hem):
      u = i / (len(hem) - 1)
      root, fixed, air = self.anchor(d * mix(x0, x1, u), mix(y0, y1, u), -1)
      anchors.append((u, root, fixed, air, end))
    shell, lining = [], []
    for t in (
      0,
      0.04,
      0.08,
      0.14,
      0.21,
      0.3,
      0.42,
      0.52,
      0.63,
      0.72,
      0.81,
      0.85,
      0.9,
      0.94,
      0.98,
      1,
    ):
      top, under = [], []
      for u, root, fixed, air, (x, drop, reach) in anchors:
        wave = cos(2 * pi * (flutes * u + 0.13 * sin(t * pi)))
        tuck = wave * relief * smooth(0, 0.78, t)
        fold = sin(pi * t)
        pos = Vector(
          (
            mix(root.x, d * x, t) + d * fold * (u - 0.36) * 1.38,
            root.y - t * drop + tuck + 0.48 * fold,
            root.z - 0.34 - reach * t - 0.84 * fold - 0.51 * tuck,
          )
        )
        if t <= 0.21:
          loose = smooth(0, 0.21, t)
          w = {name: amount * (1 - loose) for name, amount in fixed.items()}
          w["Hem" + side] = loose
        else:
          w = weights("Hem" + side, "Edge" + side, smooth(0.34, 0.91, t))
        rim = min(u, 1 - u)
        colour = (
          dark
          if t >= 0.98 or rim < 0.03
          else piping
          if t >= 0.9 or t == 0.04
          else light
          if t >= 0.85 or 0.05 <= u <= 0.105 or 0.86 <= u <= 0.92
          else fill
        )
        top.append(
          self.tails.vertex(pos, tint(colour, 0.87 + 0.18 * wave + 0.044 * fold), w, (u, t))
        )
        under.append(self.tails.vertex(pos + Vector((0, -0.11, 0.105)), dark, w, (u, t)))
        if t < 0.35 and air.length_squared:
          for j in top[-1], under[-1]:
            self.tails.morph("Breath", j, air * smooth(0.35, 0, t))
      shell.append(top)
      lining.append(under)
    sheet(self.tails, shell, lining, d < 0)

  def cuff(self, d, rows, colours):
    """Fold the stitched band back over the sleeve, below the elbow."""
    previous = first = None
    for i, (y, x, radius, depth) in enumerate(rows):
      ring = []
      for j in range(28):
        a = 2 * pi * j / 28
        raw = (d * (x + radius * sin(a)), y, 0.4 + depth * cos(a))
        p = self.frame.position(*raw, True)
        ring.append(self.yoke.vertex(p, colours[i], "ForearmL" if d > 0 else "ForearmR"))
      self.yoke.link(previous, ring, True, d < 0)
      first = first or ring
      previous = ring
    self.yoke.link(previous, first, True, d < 0)

  def clasp(self, x, y, radius, colours, corners=6, lift=0.3, face=1):
    """Enamel insert over an anchored fabric rosette."""
    last = None
    for size, rise, colour in zip(
      (0.99, 1, 0.77, 0.64, 0.38), (0, 0.31, 0.46, 0.48, 0.59), colours
    ):
      ring = []
      for i in range(corners):
        a = 2 * pi * i / corners
        p, w, air = self.anchor(x + radius * size * sin(a), y + radius * size * cos(a), face)
        j = self.yoke.vertex(p + Vector((0, 0, face * (lift + rise))), colour, w)
        if air.length_squared:
          self.yoke.morph("Breath", j, air)
        ring.append(j)
      self.yoke.link(last, ring, True, face > 0)
      last = ring
    self.yoke.faces.append(last[::-1] if face > 0 else last)
