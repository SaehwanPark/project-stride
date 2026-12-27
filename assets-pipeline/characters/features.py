"""Head landmarks in centimetres. Warp the lid, the painted wing and each
expression's destination through the same map, including the closed eye."""

from dataclasses import dataclass
from math import pi, sin

from face import shape
from model import smooth, unit


@dataclass(frozen=True)
class Features:
  spacing: float
  tip: float
  arch: float
  bowl: float
  cheek: float
  jaw: float
  chin: float
  bridge: float

  def fit(self, original):
    def surface(x, y, z):
      px, py, pz = original(x, y, z)
      side = abs(x)
      u = unit((side - 1.26) / 6.2)
      arc = sin(pi * u)
      height = y - (148.67 + 0.95 * u)
      front = smooth(-1.5, 7.2, z)
      orbit = front * smooth(0, 1.4, side) * smooth(10.3, 7.65, side) * smooth(4.8, 2, abs(height))
      cheek = shape((side - 6.6) / 3.45, (y - 144.9) / 2.82)
      jaw = smooth(145.4, 140.5, y)
      arch = self.arch * smooth(0, 1.51, height) - self.bowl * smooth(0, -1.44, height)
      return (
        px * (1 + self.jaw * jaw + self.cheek * 0.087 * cheek)
        + (1 if x > 0 else -1) * self.spacing * orbit,
        py + self.chin * smooth(143.1, 138.92, y) + orbit * (self.tip * (u - 0.41) + arch * arc),
        pz
        + front * (self.cheek * cheek + self.bridge * shape(x / 1.08, (y - 145.9) / 1.33))
        - 0.095 * orbit * arc,
      )

    return surface
