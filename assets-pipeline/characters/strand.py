"""Tapered locks with inked margins, variable highlight and outer flyaways."""

from math import cos, sin

from locks import comb, slide
from model import Surface, linear, smooth, tint


class Strand:
  def __init__(self, arm, frame, base, high, chain, hinge, part=0):
    comb(arm, frame, chain, hinge)
    self.arm = arm
    self.frame = frame
    self.base = base
    self.high = linear(high)
    self.cap = Surface("Fringe")
    self.trim = Surface("Sunray")

    # Hairline follows the temples under the visible layers.
    def roots(p, a, _row):
      g = sin(26 * a + part * 0.26 * p.y)
      return tint(
        base,
        (0.49 + 0.092 * g + 0.084 * sin(51 * a + p.y * 0.48)) * (0.89 + 0.28 * smooth(145, 156, p.y)),
      )

    self.cap.loft(
      [
        (142.78, 0, -8.31, 2.41, 1.43),
        (144.14, 0, -8.71, 6.54, 3.13),
        (147.83, 0, -6.13, 9.68, 7.03),
        (151.23, 0, -4.31, 11.12, 9.94),
        (154.39, 0, -2.83, 11.53, 12.34),
        (157.01, 0, -2.06, 11.55, 12.85),
        (160.17, 0, -1.72, 10.74, 12.53),
        (163.94, 0, -1.5, 9.19, 10.38),
        (166.08, 0, -1.24, 6.29, 7.74),
        (167.34, part * 0.61, -1.37, 3.27, 4.29),
        (167.62, part, -1.47, 0.46, 0.62),
      ],
      roots,
      "Head",
      108,
      3,
    )

  def paint(self, color=None, sheen=1):
    def palette(t, a, p):
      trough = 0.54 + 0.46 * smooth(0.94, 0.56, abs(cos(a)))
      ridge = sin(a * 3 + p.y * 0.053 - t * 0.83)
      striation = sin(a * 7 - 1.37 * t)
      gain = trough * (0.79 + 0.17 * ridge + 0.084 * striation) * (0.72 + 0.32 * smooth(145, 160, p.y))
      spark = abs(p.y - 159.6 - 0.45 * striation + 0.38 * sin(p.x * 1.3) + 0.031 * p.z)
      beam = sheen * smooth(1.63, 0.21, spark) * smooth(-0.76, 0.89, ridge) * trough
      core = tint(color or self.base, gain)
      return tuple(min(1, a + 0.64 * b * beam) for a, b in zip(core, self.high))

    return palette

  def lock(self, nodes, col=None, axis=(1, 0, 0), bind="Head", n=16, steps=5, sheen=1):
    return self.cap.sweep(nodes, self.paint(col, sheen), bind, axis, steps, n)

  def pin(self, path, at, tone, edge):
    slide(self.cap, self.trim, path, at, tone, edge)

  def finish(self):
    for surface in self.cap, self.trim:
      if surface.points:
        self.frame.raise_head(surface)
        surface.build(self.arm)
