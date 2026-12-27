"""Horizontal paths through Iseol's neutral head. Coordinates in centimetres."""

from functools import lru_cache
from itertools import pairwise
from math import exp, sqrt

from model import mix, spline

# Height, half-width, forehead, temple depth, occiput.
ROWS = tuple(
  spline(
    [
      (139.08, 0.18, 8.98, 8.51, 8.11),
      (139.35, 1.40, 9.67, 7.21, 5.80),
      (140.10, 3.38, 10.09, 5.39, 2.52),
      (141.45, 5.86, 10.36, 3.32, -1.83),
      (143.08, 7.94, 10.58, 1.71, -5.66),
      (145.17, 9.43, 10.88, 0.63, -9.06),
      (147.31, 10.17, 11.09, 0.14, -10.63),
      (149.55, 10.40, 11.06, 0.00, -11.47),
      (152.79, 10.43, 11.29, 0.11, -11.72),
      (156.21, 10.34, 11.17, -0.17, -11.69),
      (160.63, 9.14, 10.01, -0.67, -10.97),
      (163.72, 6.52, 6.92, -0.65, -7.91),
      (165.17, 3.28, 3.31, -0.52, -4.33),
      (165.71, 0.30, -0.24, -0.52, -0.91),
    ],
    6,
  )
)


@lru_cache(None)
def section(y):
  for lo, hi in pairwise(ROWS):
    if lo.x <= y <= hi.x:
      return lo.lerp(hi, (y - lo.x) / (hi.x - lo.x))
  return ROWS[0] if y < ROWS[0].x else ROWS[-1]


def depth(x, y):
  _, width, front, side, _ = section(y)
  a = sqrt(max(0, 1 - (x / width) ** 2))
  # Continuous cheek plane. Neither the philtrum nor the lips add a shelf.
  cheek = mix(side, front, a * (1 + 0.47 * (1 - a)))
  bridge = exp(-(((y - 146.81) / 1.49) ** 2))
  tip = max(0, 1 - abs(y - 146.12) / (1.02 if y > 146.12 else 0.51))
  return cheek + (0.18 * bridge + 0.39 * tip) * exp(-((x / 0.73) ** 2))
