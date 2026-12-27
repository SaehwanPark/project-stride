"""Standing supporters, in centimetres, facing local +Z.

Run Blender once to publish the editable cast and the shape-key library together.
"""

import sys
from math import cos, radians, sin
from pathlib import Path

import bpy
from mathutils import Quaternion, Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from model import Surface, tint
from rig import save
from salute import gesture, shirts, uniform

# Six adult silhouettes with independent hair, skin tone and uniform cuts.
CAST = (
  ("Peak", "d08258", "372532", "273758", 1.06),
  ("Bob", "f7be8d", "91473a", "344668", 0.91),
  ("Wave", "ffce99", "24223e", "292339", 0.96),
  ("Twist", "9e583c", "291d2d", "184056", 1.09),
  ("Knot", "efab7d", "4a3139", "503153", 0.96),
  ("Sweep", "f3b480", "ab6546", "283348", 1.02),
)
CREAM = "ffe7c8"
INK = "21192f"
UNIT = (-1, 1)


def bead(body, p, radius, color, n=7):
  x, y, z = p
  a, b, c = radius
  body.loft(
    [(y + h * b, x, z, a * w, c * w) for h, w in [(-1, 0.37), (-0.34, 1), (0.52, 0.92), (1, 0.29)]],
    color,
    {},
    n=n,
  )


def facing(body, k, palette, y, forward, tip):
  _, skin, hair, _, _ = palette

  def at(h, x, z):
    return x + tip, y + h, forward + z

  def shape(rows, tone, n=9):
    body.loft([(y + h, tip + x, forward + z, w, d) for h, x, z, w, d in rows], tone, {}, n=n)

  shape([(-14, 0, -2, 6, 5), (-5, 0, 0, 5.5, 5.4)], tint(skin, 0.76), 7)
  shape(
    [(-9, 0, 5, 4, 4), (-4.6, 0, 2, 8.7, 9.2), (4, 0, 1, 9.42, 9.8), (10, 0, 0, 5.5, 6.3)], skin, 10
  )
  # Painted lids and open cheer. Keep the shapes wide enough to read past the rail.
  bead(body, at(-4.24, 0, 10.34), (2.52, 1.91, 0.91), "702235", 7)
  bead(body, at(-4.96, 0, 10.93), (1.69, 0.86, 0.49), "fa8179", 6)
  bead(body, at(-2.14, 0, 11.21), (1.05, 1.16, 0.71), tint(skin, 1.19), 6)
  for side in UNIT:
    x = side * 3.95
    if k in (1, 3, 5):
      body.sweep(
        [
          (*at(-1.02, x - 2, 9.81), 0.53, 0.47),
          (*at(0.52, x, 10.53), 0.61, 0.43),
          (*at(-0.96, x + 2, 9.81), 0.58, 0.33),
        ],
        INK,
        {},
        axis=(0, 1, 0),
        steps=1,
        n=5,
      )
    else:
      bead(body, at(-0.36, x, 9.25), (2.36, 2.58, 1.34), CREAM, 8)
      bead(body, at(-0.61, x, 10.25), (1.63, 2.14, 0.78), INK, 7)
      bead(body, at(0.28, x - 0.64, 10.98), (0.56, 0.53, 0.36), CREAM, 5)
      body.sweep(
        [
          (*at(1.23, x - side * 2, 10.16), 0.63, 0.67),
          (*at(1.62, x + side * 0.8, 10.12), 0.68, 0.61),
          (*at(2.11, x + side * 3, 8.63), 0.22, 0.34),
        ],
        INK,
        {},
        axis=(0, 1, 0),
        steps=1,
        n=5,
      )
    bead(body, at(-1.31, side * 9.02, 1), (1.6, 2.13, 1.9), skin, 6)

  shape(
    [
      (-7.9, 0, -4.8, 7.62, 4.74),
      (0, 0, -3.8, 10.3, 7.99),
      (5.9, 0, -2.7, 10.56, 10.2),
      (10, 0, -2, 8.2, 8.93),
      (13.3, 0, -1, 3.3, 5.1),
    ],
    hair,
  )
  if k in (0, 5):
    shape(
      [(3.6, 0, -0.4, 10.93, 11.42), (9.8, 0, -0.7, 10.87, 11.3), (14, 0, 0, 5.4, 6.07)], shirts[k]
    )
    shape([(3.06, 0, 8, 10.56, 10.62), (4.64, 0, 8, 10.88, 11.44)], CREAM, 10)
    bead(body, at(8, 0, 10.56), (2.51, 2.53, 0.46), CREAM)
  else:
    body.sweep(
      [
        (*at(2, -9.29, 4), 2.51, 3.2),
        (*at(8, -4, 5), 4.82, 6.4),
        (*at(6, 4, 7), 4.04, 5.24),
        (*at(1.4, 8.5, 6), 1.32, 1.22),
      ],
      hair,
      {},
      axis=(0, 0, 1),
      steps=1,
      n=7,
    )
    if k in (1, 2):
      for side in UNIT:
        l = -14 if k == 1 else -22
        body.sweep(
          [
            (*at(l, side * 10.02, -1), 3.25, 1.36),
            (*at(-7, side * 9.54, -1), 6.77, 3.55),
            (*at(6, side * 7, 0), 6.28, 4),
          ],
          hair,
          {},
          axis=(0, 0, 1),
          steps=1,
          n=7,
        )
    if k == 4:
      bead(body, at(12.31, -2, -8), (7.1, 6.62, 7), hair)
      bead(body, at(9.64, 1, -7.13), (8, 3.1, 7), shirts[k])
    if k == 3:
      for i in range(5):
        bead(
          body, at(8.8 + 2 * sin(i), 8.62 * cos(i * 1.5), 6 * sin(i * 1.5)), (5.4, 5.5, 5.6), hair
        )


def clothes(body, k, palette, shirt, lift, tilt):
  _, skin, _, dark, size = palette
  h = 84 + 6 * lift
  z = 7 - lift * 3
  for s in UNIT:
    x = s * (9.66 + 1.19 * (k % 3))
    lead = -4 * s
    body.loft(
      [(0, x, lead + 4, 5.2, 12.4), (4.25, x, lead + 5, 6.17, 12.33), (9.22, x, lead, 5.8, 7.9)],
      CREAM,
      {},
      n=7,
    )
    tone = skin if k in (1, 4) else dark
    body.loft(
      [
        (6, x, lead, 5.32, 6.47),
        (25, x, lead, 6.53, 6.77),
        (47, x, lead + z * 1.31, 6.3, 7.1),
        (h - 12, x * 0.89, 2, 9.15, 10.13),
        (h + 4, x * 0.81, 0, 8.95, 9.4),
      ],
      tone,
      {},
      n=7,
    )
    if k in (1, 4):
      body.loft([(5.6, x, lead, 6, 6.96), (27.4, x, lead + 0.8, 7.11, 7.94)], CREAM, {}, n=8)
  if k in (1, 4):

    def skirt(point, angle, row):
      return tint(dark, 0.836 + 0.24 * sin(9 * angle))

    body.loft(
      [(h - 23, 0, 4, 22, 17), (h - 11, 0, 2, 19.6, 15), (h + 5, 0, 2, 17, 13)], skirt, {}, n=24
    )
  rows = [
    (h - 8, 0.0, 1, 16, 12),
    (h, 0.0, 2, 19.1, 12.8),
    (h + 14, tilt * 0.26, 3, 16.3, 11.1),
    (h + 33, tilt * 0.67, z, 20.7, 14.7),
    (h + 43, tilt, z, 21.91, 12),
    (h + 49, tilt, z, 10.43, 8.06),
  ]

  def jersey(pt, angle, row):
    fraction = (pt.y - h) / 49
    return tint(shirt, (0.58 + 0.44 * fraction) * (0.857 + 0.157 * cos(angle)))

  body.loft([(a, b, c, d * size, e) for a, b, c, d, e in rows], jersey, {}, n=10)
  uniform(body, k, h, tilt, z, size)
  return h + 42, z


def cheer(body, k, level):
  palette = CAST[k]
  _, skin, _, _, size = palette
  motion = gesture(k, level)
  lift, bend, swings, prop = motion
  shoulder, z = clothes(body, k, palette, shirts[k], lift, bend)
  first = len(body.points)
  hub = Vector((bend, shoulder + 15, z + 2))
  facing(body, k, palette, shoulder + 20, z + 3, bend)
  if not level:
    for direction, label in enumerate(("LookLeft", "LookRight")):
      look = Quaternion((0, 1, 0), radians((1 - 2 * direction) * 36.2))
      for i in range(first, len(body.points)):
        ray = body.points[i] - hub
        body.morph(label, i, look @ ray - ray)
  grips = []
  for s, (upper, fore, across) in zip(UNIT, swings, strict=True):
    collar = Vector((s * 17.28 * size + bend, shoulder, z))
    elbow = collar + Vector((s * 4, 28 * sin(radians(upper)), 28 * cos(radians(upper))))
    hand = elbow + Vector((s * across, 27 * sin(radians(fore)), 27 * cos(radians(fore))))
    sleeve = (0.804, 0.451, 0.309, 0.828, 0.331, 0.596)[k]
    cuff = collar.lerp(elbow, sleeve)
    end = collar.lerp(elbow, sleeve + 0.096)
    body.sweep(
      [(*collar, 7.42, 7.5), (*cuff, 6.72, 6.74), (*end, 6.33, 6.23)], shirts[k], {}, steps=1, n=7
    )
    body.sweep([(*cuff, 6.96, 6.86), (*end, 6.79, 6.86)], CREAM, {}, steps=1, n=7)
    body.sweep(
      [
        (*collar.lerp(elbow, sleeve - 0.1), 5.85, 5.81),
        (*elbow, 4.79, 5.17),
        (*elbow.lerp(hand, 0.383), 4.69, 4.7),
        (*hand, 3.1, 3.18),
      ],
      skin,
      {},
      steps=1,
      n=7,
    )
    bead(body, hand, (4.57, 5.64, 4.23), skin)
    thumb = hand + Vector((-s * 3.86, 0.48, 1.21))
    bead(body, thumb, (1.91, 3.77, 2.03), skin, 5)
    grips.append(hand)
  prop(body, k, grips)


def build():
  bpy.ops.wm.read_factory_settings(use_empty=True)
  for k, (name, *_) in enumerate(CAST):
    base = Surface(name)
    cheer(base, k, 0)
    for j, label in enumerate(["Gather", "Lift", "Cheer", "Reach"]):
      target = Surface(name)
      cheer(target, k, (j + 1) / 4)
      for i, (p, q) in enumerate(zip(base.points, target.points, strict=True)):
        base.morph(label, i, q - p)
    person = base.build(None)
    person.location.x = (k - 2.5) * 0.77
  target = HERE.parents[1] / "public/assets/characters"
  target.mkdir(exist_ok=True, parents=True)
  save(HERE / "supporters.blend", target / "supporters.glb")


if __name__ == "__main__":
  build()
