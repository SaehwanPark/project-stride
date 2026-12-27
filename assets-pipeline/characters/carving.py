"""Ink and skin follow the same face landmarks through blinks and speech."""

from dataclasses import dataclass
from pathlib import Path

from face import shape

from model import linear, smooth
from portraiture import line, sculpt


@dataclass(frozen=True)
class Carving:
  jaw: float
  chin: float
  bridge: float
  tilt: float
  depth: float
  span: float
  mouth: float
  smile: float

  def map(self, x, y, z):
    u = abs(x)
    front = smooth(-2, 6, z)
    jaw = smooth(148.5, 139.6, y)
    eye = smooth(145.2, 147.8, y) * smooth(155.6, 151.4, y) * front * smooth(12.8, 9, u)
    lip = shape(x / 3.67, (y - 142.66) / 1.62) * front
    bridge = shape(x / 0.95, (y - 145.8) / 1.49) * front
    return (
      x * (1 + self.jaw * jaw + (self.span - 1) * eye + lip * (self.mouth - 1)),
      y
      + jaw * self.chin
      + eye * (self.tilt * (u - 4.15) + (self.depth - 1) * (y - 149.14))
      + 0.33 * bridge * self.bridge
      + lip * self.smile * (u - 1.42),
      z + self.bridge * bridge + 0.18 * jaw * front - 0.158 * eye + 0.127 * lip,
    )

  def draw(self, arm, frame, file, features, mouth, skin, ink, brow, wing, extras, breath=1):
    hair, lip, rim, inside = ink

    def marks(p, d):
      line(p, d, wing, "1a1024")
      line(p, d, [(1.67, 151.4, 0.025), (3.06, 151.78, 0.104), (5.46, 151.91, 0.025)], "b46852")
      i = len(p.points)
      line(p, d, brow, "21132a")
      p.colors[i:] = [linear(hair)] * (len(p.colors) - i)
      tip, lower, *accents = extras
      line(p, d, *tip)
      line(p, d, *lower, lower=True)
      for trail, shade in accents:
        line(p, d, trail, shade)
      if d > 0:
        line(
          p, d, [(-0.37, 146.05, 0.019), (-0.14, 146.18, 0.115), (0.19, 146.34, 0.024)], "ffecd4"
        )
        line(p, d, [(-0.03, 145.28, 0.016), (0.25, 145.26, 0.091), (0.67, 145.41, 0.012)], rim)

    def pose(head, _pen):
      for p in head.shapes["Inhale"].values():
        p.x *= 1.68 - breath
        p.y *= breath

    iris = Path(file).with_name("iris.png")
    fitted = features.fit(self.map)
    cx, cy, _ = fitted(4.11, 149.13, 10)
    sculpt(
      arm,
      frame,
      fitted,
      marks,
      iris,
      skin,
      (cx, cy),
      {"lip": lip, "rim": rim, "line": "1a1024", "inside": inside},
      mouth,
      pose,
    )
