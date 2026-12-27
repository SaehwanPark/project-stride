"""Draw a folded lock from a row of centres, an editable width vector and thickness."""

from math import cos, pi, sin

from mathutils import Vector

from locks import comb
from model import Surface, linear, smooth, spline, tint


class Folds:
  def __init__(self, arm, frame, pigment, chain, ends):
    self.arm, self.frame = arm, frame
    comb(arm, frame, chain, ends)
    self.dark, self.mid, self.light, self.flash = map(linear, pigment)
    self.cap = Surface("Fringe")
    self.gems = Surface("Sunray")

    def tint_root(p, a, _row):
      detail = 0.89 + 0.09 * sin(a * 19 + p.y * 0.46) + 0.19 * cos(a * 27 + p.y * 0.27)
      return tint(self.dark, detail)

    self.cap.loft(
      [
        (143.09, 0, -8.62, 5.41, 1.76),
        (146.62, 0, -6.96, 9.54, 6.41),
        (150.51, 0, -4.27, 11.39, 10.56),
        (153.97, 0, -2.91, 11.72, 12.56),
        (157.32, 0, -1.37, 11.46, 12.73),
        (161.57, 0, -0.98, 10.23, 12.16),
        (164.73, 0, -0.72, 8.12, 9.12),
        (166.39, 0, -1.5, 5.53, 6.75),
        (167.26, 0, -1.6, 0.78, 1.72),
      ],
      tint_root,
      "Head",
      88,
      3,
    )

  def wash(self, base, point, u, t, value):
    # A ribbon of reflected colour with a darker lower edge and broken glints.
    m = sin(13.65 * u - 0.7 * t)
    hair = 1 + 0.09 * m + 0.057 * cos(24.71 * u + 0.073 * point.z)
    dye = hair * (0.84 + 0.32 * value) * (0.64 + 0.37 * smooth(144, 159, point.y))
    wedge = 1 - 0.61 * smooth(0.79, 0.98, abs(u))
    stripe = abs(point.y - 159.62 + 0.56 * m + 0.34 * sin(point.x * 1.54))
    shine = smooth(1.34, 0.27, stripe) * smooth(-0.55, 0.91, m) * 0.44 * value
    return tuple(min(1, (col * dye + shine * glint) * wedge) for col, glint in zip(base, self.flash))

  def fold(self, rows, shade=1, bind="Head", steps=5):
    # Width includes the slant of the cut. A fixed tilt would flatten the returning edge.
    base = (self.dark, self.mid, self.light)[shade]
    path = list(spline(rows, steps))
    first = None
    last = None
    for k, row in enumerate(path):
      t = k / (len(path) - 1)
      v = Vector((path[min(len(path) - 1, k + 1)] - path[max(0, k - 1)])[:3]).normalized()
      x = Vector(row[3:6])
      z = v.cross(x).normalized()
      mid = Vector(row[:3])
      ring = []
      for j in range(20):
        a = pi * j / 10
        u = cos(a)
        relief = sin(a) * (0.96 + 0.14 * cos(a * 6 + t))
        p = mid + x * u + z * relief * max(0.014, row[6])
        c = self.wash(base, p, u, t, abs(relief))
        ring.append(self.cap.vertex(p, c, bind(t, p) if callable(bind) else bind))
      self.cap.link(last, ring)
      if first is None:
        first = ring
      last = ring
    self.cap.faces.extend([first[::-1], last])

  def wisp(self, rows, shade=1, bind="Head", axis=(1, 0, 0), steps=4, n=12):
    def dye(t, a, p):
      base = (self.dark, self.mid, self.light)[shade]
      return self.wash(base, p, cos(a), t, abs(sin(a)))

    self.cap.sweep(rows, dye, bind, axis, steps, n)

  def finish(self):
    for hair in self.cap, self.gems:
      if hair.points:
        self.frame.raise_head(hair)
        hair.build(self.arm)
