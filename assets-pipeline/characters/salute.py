"""Alternate throwing shoulders. A few fans cheer with a pennant or twin streamers."""

from math import pi, sin

from mathutils import Vector

shirts = ("577cad", "ffac59", "3a9097", "8d464a", "d36c73", "c5cee4")
trim = ("ffc454", "964946", "fff2c4", "f59d57", "ffeab6", "475590")


def uniform(body, k, h, b, z, size):
  detail = trim[k]
  if k in (0, 4):
    body.loft(
      [(h - 4, 0, 2, 19.1 * size, 13.02), (h + 1, 0, 2, 19.5 * size, 13.6)], detail, {}, n=10
    )
    for d in [-1, 1]:
      body.sweep(
        [
          (b * 0.21 + 4 * d, h + 4, 14.43, 2.19, 1.16),
          (b + 3 * d, h + 38, z + 14.06, 1.21, 1.21),
          (b + 6 * d, h + 48, z + 8.61, 1.5, 1.53),
        ],
        detail,
        {},
        steps=1,
        n=6,
      )
  elif k in (1, 2):
    for i in (19, 25, 31):
      body.loft(
        [(h + i, b * 0.6, z, 20.92 * size, 14.74), (h + i + 2.8, b * 0.61, z, 21.33 * size, 14.79)],
        detail,
        {},
        n=10,
      )
  else:
    body.sweep(
      [
        (-10 * size + b, h + 39, z + 11.5, 2.1, 1.7),
        (b, h + 33, z + 14, 2.57, 1.4),
        (12 * size + b, h + 39, z + 10.95, 2, 1.17),
      ],
      detail,
      {},
      axis=(0, 0, 1),
      steps=1,
      n=6,
    )
  body.loft([(h + 45, b, z, 15, 10.64), (h + 50, b, z, 8.3, 8.53)], detail, {}, n=9)


def flag(body, k, hands):
  if k not in (0, 1, 4):
    return
  s = -1 if k == 0 else 1
  grip = hands[1 if s == 1 else 0]
  top = grip + Vector((-s * 4, 24, 6))
  if k == 4:
    for i in (-1, 0, 1):
      tip = top - Vector((i * 7.36, abs(i) * 8, 5.87))
      body.sweep(
        [(*grip, 1.79, 2.04), (*tip, 4.73, 3.36)], trim[k] if i else "ff888b", {}, steps=1, n=6
      )
    return
  body.sweep([(*grip, 1.03, 1.09), (*top, 1.16, 1.18)], "fff7d4", {}, steps=1, n=6)
  for j in (0, 1):
    p = top - Vector((0, 3.8 + j * 7, 0))
    body.sweep(
      [
        (*p, 4.21, 0.83),
        (*p.lerp(p + Vector((-s * 18, -2, 0)), 0.57), 2.93, 2.06),
        (*(p + Vector((-s * 23, -3 + j * 5, 1.74))), 0.86, 0.56),
      ],
      trim[k] if j == 0 else "fff7de",
      {},
      axis=(0, 1, 0),
      steps=1,
      n=6,
    )


def gesture(k, t):
  side = 1 if k in (1, 3, 4) else -1
  active = sin(t * pi * 0.5)
  bend = side * (3.74 * active - 1.85)

  def arm(s):
    if s == side or k == 2:
      return (-58 + active * 119, 51 + active * 25, -1.36)
    if k in (3, 5):
      return (-59 + active * 39, 46 + active * 29, -8.32)
    return (-78 + active * 14, -88 + active * 61, -5.71)

  return active, bend, [arm(-1), arm(1)], flag
