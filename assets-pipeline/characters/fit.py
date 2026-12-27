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
  slope: float
  setback: float
  ribs: float
  pelvis: float

  @property
  def rise(self):
    return self.neck - 142

  def joint(self, name, point):
    if name.startswith(("Hand", "Forearm", "Arm", "Clavicle")):
      return self.position(*point, True)
    # The stance solver starts from a vertical hip–knee–ankle line.
    x, y, z = point
    return x, self.position(x, y, z, False)[1], z

  def position(self, x, y, z, arm):
    if arm:
      h = between(
        y, [(67, self.wrist - 14), (81, self.wrist), (104.5, self.elbow), (131, self.shoulder)]
      )
      side = 1 if x > 0 else -1
      # Anchor the inner clavicle. Carry the lateral slope and elbow
      # setback through both ends of the bone and its overlying skin.
      outer = smooth(3, 16.4, abs(x))
      h -= self.slope * outer * smooth(104.5, 131, y)
      z -= self.setback * smooth(23.5, 0, abs(y - 104.5))
      return x + side * self.reach * outer, h, z
    if y < 12:
      return x, y, z
    h = between(
      y, [(12, 12), (48.5, self.knee), (90, self.hip), (131, self.shoulder), (142, self.neck)]
    )
    # Preserve the inner thigh and the height of the hip and ankle.
    flare = self.pelvis * smooth(18, 0, abs(y - 87.2)) * smooth(5, 15, abs(x))
    back = self.ribs * smooth(18.3, 0, abs(y - 117.6))
    waist = smooth(12.7, 0, abs(y - 103.5))
    return (
      x * (1 + flare + back - 0.045 * waist),
      h,
      z * (1 + 0.39 * flare + 0.67 * back - 0.027 * waist),
    )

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
      # Transfer deltas in pattern space, before adding local muscle contours.
      for channel in body.shapes.values():
        if i in channel:
          target = p + channel[i]
          at = Vector(self.position(*target, False)) - core
          to = Vector(self.position(*target, True)) - seam
          channel[i] = at.lerp(to, t)
      body.points[i] = result + Vector(tailor(x, y, z, a))

  def raise_head(self, mesh):
    for p in mesh.points:
      p.y += self.rise
