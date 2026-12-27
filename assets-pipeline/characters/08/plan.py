"""Long back over short springy femurs. Round caps at the deltoids."""

from fit import Frame
from model import smooth

frame = Frame(
  knee=48.47,
  hip=87.18,
  shoulder=131.78,
  neck=142.86,
  reach=0.53,
  elbow=104.31,
  wrist=82.24,
  slope=0.94,
  setback=1.37,
  ribs=-0.008,
  pelvis=0.026,
)


def tailor(x, y, z, arm):
  u = abs(x)
  d = 1 if x >= 0 else -1

  def bulge(h, r):
    return smooth(r, 0, abs(y - h))

  if arm:
    high = 0.167 * bulge(124, 12) * smooth(15.1, 19, u)
    return (x - d * 16.56) * high, 0, z * (high + 0.044 * bulge(115, 10))
  if y < 94.12:
    peak = bulge(67, 14) * smooth(6.5, 12.8, u)
    crease = bulge(57, 17) * smooth(0, -5, z)
    return (
      d * 0.66 * peak - 0.061 * (x - 8.42 * d) * bulge(30.8, 14),
      0,
      0.52 * peak * smooth(0, 4, z) + 0.84 * crease,
    )
  return x * 0.05 * bulge(122, 14), 0, z * 0.076 * bulge(119, 17)
