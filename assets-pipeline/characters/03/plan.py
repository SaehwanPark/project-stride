"""Length through the shin and a shallow waist taper."""

from fit import Frame
from model import smooth

frame = Frame(
  knee=50.97,
  hip=90.92,
  shoulder=130.85,
  neck=141.02,
  reach=-1.14,
  elbow=103.92,
  wrist=78.75,
  slope=1.68,
  setback=0.43,
  ribs=-0.031,
  pelvis=0.031,
)


def tailor(x, y, z, arm):
  u = abs(x)
  d = 1 if x >= 0 else -1

  def bulge(h, r):
    return smooth(r, 0, abs(y - h))

  if arm:
    cut = -0.112 * bulge(116, 12) - 0.085 * bulge(96, 13)
    return (x - d * 18.88) * cut, 0, z * cut
  if y < 94.12:
    turn = bulge(33.7, 9) - 0.92 * bulge(24.1, 9)
    side = (u - 8.34) * d
    return side * (0.032 * turn - 0.066 * bulge(61, 19)), 0, -0.44 * turn * smooth(0.6, -4, z)
  seam = bulge(115, 22)
  return -0.062 * x * seam, 0, -0.053 * z * seam
