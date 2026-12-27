"""Profile, lips and round of the cheek. Follow the eye line into the outer brow."""

from dataclasses import dataclass
from math import cos, sin
from pathlib import Path

from face import shape

from model import linear, smooth
from portraiture import line, sculpt


@dataclass(frozen=True)
class Mask:
  cheeks: float
  jaw: float
  nose: float
  cheekbone: float
  eye: float
  rise: float
  bow: float
  corners: float

  def sculpt(self, x, y, z):
    u = abs(x)
    front = smooth(-3.13, 6.9, z)
    low = smooth(147.64, 139.33, y)
    nose = shape(x / 1.06, (y - 145.85) / 1.41) * front
    apple = shape((u - 6.43) / 3.06, (y - 145.96) / 3.17) * front
    lips = shape(x / 4.33, (y - 142.74) / 1.82) * front
    orbit = smooth(145.2, 147.38, y) * smooth(155.26, 151.1, y) * smooth(12, 8, u) * front
    return (
      x
      * (
        1
        + 0.083 * apple * self.cheeks
        + low * self.jaw
        + lips * self.bow
        + 0.034 * orbit * self.eye
      ),
      y
      - low * self.cheekbone
      + 0.3 * nose * self.nose
      + lips * self.corners * (smooth(0.1, 2.54, u) - 0.27)
      + orbit * ((y - 149.13) * self.eye + (u - 4.1) * self.rise),
      z
      + apple * self.cheeks
      + nose * self.nose
      - 0.15 * orbit
      + 0.43 * lips * self.bow
      + 0.13 * low * front,
    )

  def paint(self, arm, frame, file, features, mouth, pigment, brow, lash, lower, spots, inhale):
    skin, hair, liner, lip, bottom, tongue = pigment

    def marks(p, d):
      def stroke(path, color, ref):
        first = len(p.points)
        line(p, d, path, ref)
        p.colors[first:] = [linear(color)] * (len(p.points) - first)

      stroke(lash, liner, "1a1024")
      stroke(brow, hair, "21132a")
      stroke(
        [(1.73, 151.45, 0.009), (3.12, 151.91, 0.118), (4.64, 151.91, 0.029)], bottom, "b46852"
      )
      line(p, d, lower, bottom, lower=True)
      for x, y, w in spots:
        u = x + 0.14 * sin(x * 4) if d > 0 else x
        v = y + 0.13 * cos(2 * x) if d > 0 else y
        line(p, d, [(u - w, v, 0.011), (u, v, w * 0.77), (u + w, v + 0.042, 0.011)], bottom)
      if d == 1:
        line(p, d, [(-0.35, 146.17, 0.02), (-0.1, 146.27, 0.135), (0.19, 146.37, 0.021)], "fff0d2")
        line(p, d, [(0.14, 145.38, 0.01), (0.51, 145.46, 0.096), (0.89, 145.58, 0.01)], bottom)

    def hold(head, pen):
      for v in head.shapes["Inhale"].values():
        v.y *= inhale
        v.x *= 0.26
      for v in pen.shapes["Ease"].values():
        v *= 0.68

    fitted = features.fit(self.sculpt)
    x, y, _ = fitted(4.07, 149.21, 11)
    sculpt(
      arm,
      frame,
      fitted,
      marks,
      Path(file).with_name("iris.png"),
      skin,
      (x, y),
      {"line": liner, "lip": lip, "rim": bottom, "inside": tongue},
      mouth,
      hold,
    )
