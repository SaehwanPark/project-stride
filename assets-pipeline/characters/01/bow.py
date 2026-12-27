"""The two open loops are folded gold cloth. The separate flags end in V cuts."""

from math import cos, pi, sin

from hair_bind import TIE, bind
from mathutils import Vector
from model import smooth, spline, tint
from outfit import sheet


def fold(t, a, p):
  edge = smooth(0.65, 0.98, abs(cos(a)))
  shade = (
    0.81
    + 0.14 * cos(2 * a - 7 * t)
    + 0.18 * edge
    - 0.51 * smooth(0.46, 0.12, abs(cos(a) + 0.16)) * smooth(0.5, 0.29, t)
  )
  return tint("ad6c2c" if 0.54 < t < 0.94 else "ffd969", shade)


def ribbon(trim, d, side):
  short = d < 0
  path = list(
    spline(
      [
        (*TIE, 1.3, 0.8),
        (d * 5, 167.6, -13.44, 1.38, 1.16),
        (d * 9.89, 164.3 if short else 168.4, -18.61, 1.49, 1.87),
        (d * (13.41 if short else 15.6), 162.5 if short else 167.4, -23.85, 1.38, 2.24),
        (d * (15.06 if short else 18.45), 164.43 if short else 171.04, -29.62, 1.48, 1.33),
        (
          d * (15.52 if short else 21.64),
          162.74 if short else 166.48,
          -34.82 if short else -43.71,
          1.72,
          0.69,
        ),
      ],
      7,
    )
  )
  upper, under = [], []
  anchor = bind(["Head", "Bow" + side, "Ribbon" + side])
  for i, k in enumerate(path):
    t = i / (len(path) - 1)
    point = Vector(k[:3])
    tangent = Vector((path[min(i + 1, len(path) - 1)] - path[max(0, i - 1)])[:3]).normalized()
    normal = tangent.cross(Vector((d * cos(k[4]), sin(k[4]), 0.08))).normalized()
    width = normal.cross(tangent)
    above, below = [], []
    for u in [-1, -0.87, -0.63, -0.25, 0, 0.25, 0.62, 0.91, 1]:
      nip = 1.52 * max(0, 1 - abs(u)) * smooth(0.81, 1, t)
      crease = 0.27 * u * u + 0.081 * sin(2 * pi * u) * cos(pi * t)
      pos = point + width * (k[3] * u) - tangent * nip + normal * crease
      w = anchor(t, pos)
      c = "ffe389" if abs(u) > 0.85 else "f4b532" if u < -0.42 else "ffd352"
      above.append(trim.vertex(pos, c, w))
      below.append(trim.vertex(pos - normal * 0.118, "f8c346", w))
    upper.append(above)
    under.append(below)
  sheet(trim, upper, under, True)


def bow(trim):
  for side, d in [("L", 1), ("R", -1)]:
    trim.sweep(
      [
        (*TIE, 0.78, 0.61),
        (d * 3.4, 169.91, -9.61, 1.91, 0.56),
        (d * 7.22, 171.66, -8.42, 2.79, 0.58),
        (d * 9.41, 170.31, -10.44, 3.43, 0.36),
        (d * 8.72, 169.78, -13.7, 3.18, 0.37),
        (d * 5.84, 168.48, -13.45, 2.34, 0.71),
        (d * 2.28, 167.8, -12.78, 1.47, 0.68),
        (*TIE, 0.63, 0.32),
      ],
      fold,
      bind(["Head", "Loop" + side]),
      (0, 1, 0.11),
      5,
      14,
    )
    ribbon(trim, d, side)
  trim.loft(
    [
      (164.28, 0, -10.04, 1.29, 1.34),
      (166.4, 0, -10, 2.11, 2.15),
      (169.46, 0, -9.71, 2.12, 1.81),
      (171.16, 0, -9.62, 1.53, 1.34),
    ],
    "f8c042",
    "Head",
    16,
    4,
  )
