"""Map the shared skin topology to a runner's skeletal and surface landmarks."""

from dataclasses import dataclass

from mathutils import Vector
from model import mix, smooth


def between(y, anchors):
  for (a, u), (b, v) in zip(anchors, anchors[1:]):
    if y <= b:
      return mix(u, v, (y - a) / (b - a))
  a, u = anchors[-1]
  return u + y - a


@dataclass(frozen=True)
class Frame:
  knee: float
  hip: float
  shoulder: float
  neck: float
  reach: float
  elbow: float
  wrist: float

  @property
  def rise(self):
    return self.neck - 142

  def joint(self, name, point):
    return self.position(*point, name.startswith(("Hand", "Forearm", "Arm", "Clavicle")))

  def position(self, x, y, z, arm):
    if arm:
      h = between(
        y, [(67, self.wrist - 14), (81, self.wrist), (104.5, self.elbow), (131, self.shoulder)]
      )
      side = 1 if x > 0 else -1
      return x + side * self.reach * smooth(3, 15, abs(x)), h, z
    if y < 12:
      return x, y, z
    h = between(y, [(12, 12), (48.5, self.knee), (90, self.hip), (131, self.shoulder), (142, self.neck)])
    return x, h, z

  def fit(self, body, tailor):
    for i, (p, bones) in enumerate(zip(body.points, body.weights)):
      x, y, z = p
      a = any(n.startswith(("Arm", "Forearm", "Hand")) for n in bones)
      # Preserve the contiguous shoulder as it leaves the thorax.
      t = 1.0 if a and y < 116 else smooth(10.7, 17.2, abs(x)) * smooth(112, 122, y)
      core = Vector(self.position(x, y, z, False))
      seam = Vector(self.position(x, y, z, True))
      result = core.lerp(seam, t)
      # Match the inside arc of a flexed leg to the rest length on each side.
      if not a and 16 < y < 76:
        calf = (self.knee - 12) / 36.5
        thigh = (self.hip - self.knee) / 41.5
        fold = smooth(0, -3, z) * smooth(27, 14, abs(y - 48.5))
        ratio = mix(calf, thigh, smooth(44, 53, y))
        result.z *= mix(1, ratio, fold)
      if y > 139.13:
        # Carry the terminal ring inside the moving head, under the jaw.
        blend = smooth(139.13, 144.46, y)
        result.y += 1.36 * blend
        result.z += 1.02 * blend
        result.x *= 1 - 0.07 * blend
        body.weights[i] = {"Neck": 1 - blend, "Head": blend}
      body.points[i] = result + Vector(tailor(x, y, z, a))

  def raise_head(self, mesh):
    for p in mesh.points:
      p.y += self.rise
