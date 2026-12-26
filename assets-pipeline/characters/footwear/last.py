"""Shared last, deformation sockets and tread samples. Input in centimetres."""

from mathutils import Vector
from model import Surface, smooth, weights

CODES = ("aero_carbon", "trail_spike", "hydro_runner", "tempo_hybrid")
KNIT, FILM, LACE, FOAM, TREAD, PLATE = range(6)


def socket(p, side):
  # The collar follows the sock. Only the flexible forefoot follows the toe.
  if p.z > 9:
    return weights("Foot" + side, "Toe" + side, smooth(10.2, 15.6, p.z))
  collar = smooth(7.68, 12.36, p.y) * smooth(9.0, 3.0, abs(p.z))
  return weights("Foot" + side, "Shin" + side, collar * 0.82)


class Pair(Surface):
  def __init__(self, code):
    super().__init__(code)
    self.zone = KNIT
    self.markers = []

  def vertex(self, p, color, bone=None, uv=None):
    # The skin is assigned after mirroring. Blender flips V during glTF export.
    pos = Vector(p)
    v = super().vertex(pos, color, "FootL", (self.zone / 8, 0.04))
    if self.zone == TREAD:
      self.markers.append(v)
    return v

  def finish(self, rig):
    self.faces += [tuple(i + len(self.points) for i in reversed(face)) for face in self.faces]
    self.points += [Vector((-p.x, p.y, p.z)) for p in self.points]
    self.colors *= 2
    self.uv *= 2
    self.weights = []
    n = len(self.points) // 2
    for i, p in enumerate(self.points):
      d = 1 if i < n else -1
      p.x += d * 8.3
      self.weights.append(socket(p, "L" if d > 0 else "R"))
    obj = self.build(rig)
    obj["id"] = self.name
    # Collect actual sole vertices rather than the ankle marker, in bind metres.
    for label, a, b in [("Heel", -5.4, -0.6), ("Ball", 8.18, 12.89), ("Tip", 15.1, 21.0)]:
      indices = [i for i in self.markers if a <= self.points[i].z <= b]
      for edge, d in (("Medial", -1), ("Lateral", 1)):
        i = min(indices, key=lambda k: self.points[k].y + 0.04 * abs(self.points[k].x - 8.3 - 3.25 * d))
        for side, j in [("L", i), ("R", i + n)]:
          obj[label + edge + side] = [v / 100 for v in self.points[j]]
    return obj
