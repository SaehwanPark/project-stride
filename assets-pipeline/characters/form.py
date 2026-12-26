"""Sculpt muscle bellies in the rest posture. Leave the inside of the knee free."""

from dataclasses import dataclass

from model import smooth


@dataclass(frozen=True)
class Form:
  deltoid: float
  triceps: float
  wrist: float
  chest: float
  abdomen: float
  quad: float
  outer: float
  soleus: float
  height: float

  def shape(self, x, y, z, arm):
    d = 1 if x > 0 else -1
    w = abs(x)

    def bulge(c, r):
      return smooth(r, 0, abs(y - c))

    if arm:
      dome = bulge(124.2, 9.4) * smooth(13.54, 18, w) * self.deltoid
      triceps = bulge(113.61, 9.42) * self.triceps
      carpus = bulge(94.24, 12.7) * self.wrist
      dx = (w - 17.4) * dome + (w - 19.2) * triceps + (w - 20.6) * carpus
      back = smooth(0.82, -2.6, z)
      front = smooth(-0.21, 1.76, z)
      dz = z * (dome + triceps * back + carpus * 0.73) + front * 1.76 * triceps * bulge(109.3, 5.74)
      return d * dx, dome * 1.87, dz

    if y < 94.13:
      outside = smooth(4.94, 13.12, w)
      back = smooth(1, -4, z)
      front = smooth(-2, 6, z)
      peak = bulge(68.32, 17.91)
      heavy = bulge(self.height, 12.7) * self.soleus
      quad = peak * self.quad
      flank = self.outer * bulge(63.64, 13.61)
      # Neither medial thigh nor knee cap flares into the opposite leg.
      dx = outside * flank + heavy * (w - 8.45) * (0.144 + 0.054 * outside)
      dz = (quad + 0.37 * flank) * front + 0.16 * heavy * z * back
      dz -= 0.31 * heavy * smooth(12.93, 4.7, w) * back
      return dx * d, 0, dz
    shoulder = bulge(121.31, 15.13) * self.chest
    waist = bulge(106.12, 11.76) * self.abdomen
    return x * (shoulder + waist), 0, z * (0.8 * waist + 0.64 * shoulder)
