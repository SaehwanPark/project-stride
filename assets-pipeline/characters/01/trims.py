"""Belt, asymmetric pouch and wing charm. The kit never replaces the shoe rig."""

from math import cos, pi, sin

from bolero import GOLD, NAVY, WHITE
from model import Surface, tint
from rig import SIDES


def tab(mesh, bone, center, size, tilt, color):
  x, y, z = center
  w, h, r = size
  a = tilt
  # Bevel both rims. Carry the trim on the same rigid joint as its face.
  prev = None
  for height, scale in [(-1, 0.83), (-0.9, 0.98), (-0.76, 1), (0.75, 1), (0.94, 0.96), (1, 0.84)]:
    row = []
    for i in range(20):
      t = i * pi / 10
      u = scale * w * sin(t) / max(abs(cos(t)), abs(sin(t)), 0.91)
      v = scale * r * cos(t) / max(abs(cos(t)), abs(sin(t)), 0.91)
      p = (x + u * cos(a) + v * sin(a), y + h * height + 0.16 * u, z + v * cos(a) - u * sin(a))
      row.append(mesh.vertex(p, tint(color, 0.96 + 0.1 * height), bone))
    if prev is None:
      mesh.faces.append(row[::-1])
    mesh.link(prev, row)
    prev = row
  mesh.faces.append(prev)


def belt(arm):
  band = Surface("Belt")
  prev = first = None
  for y, rx, rz, col in [
    (93.8, 15.84, 11.34, NAVY),
    (94.10, 16.19, 11.79, NAVY),
    (94.53, 16.18, 11.95, WHITE),
    (96.81, 15.49, 11.61, WHITE),
    (97.1, 15.44, 11.44, "afc5db"),
    (97.28, 15.31, 11.21, NAVY),
    (97.28, 14.01, 10.08, NAVY),
    (93.8, 14.56, 10.58, NAVY),
  ]:
    row = []
    for i in range(64):
      a = i * pi / 32
      row.append(
        band.vertex(
          ((rx + 1.08) * sin(a), y - 1.22 * sin(a), (rz + 1.26) * cos(a) - 0.61), col, "Pelvis"
        )
      )
    first = first or row
    band.link(prev, row)
    prev = row
  band.link(prev, first)
  for x, z, t in [(3.2, 12.16, 0.21), (-5.7, 11.61, -0.35), (0, -13.62, pi), (9.4, -11.16, 2.5)]:
    tab(band, "Pelvis", (x, 95.67 - 0.08 * x, z), (1.16, 1.91, 0.55), t, "303c5c")
    tab(band, "Pelvis", (x, 95.77 - 0.08 * x, z), (0.65, 1.67, 0.73), t, "e4e9f6")
  band.build(arm)

  cargo = Surface("Satchel")
  tab(cargo, "Pouch", (-15.61, 94.08, 5.42), (4.36, 4.62, 2.62), -1.02, "131d39")
  tab(cargo, "Pouch", (-16.24, 94.52, 5.92), (4.13, 4.16, 2.46), -1.02, "374563")
  tab(cargo, "Pouch", (-16.84, 96.36, 6.27), (4.47, 2.12, 2.04), -1.02, "233253")
  tab(cargo, "Pouch", (-18.48, 94.62, 7.34), (4.27, 0.27, 0.34), -1.02, GOLD)
  tab(cargo, "Pouch", (-18.76, 94.31, 7.51), (0.69, 0.91, 0.39), -1.02, GOLD)
  # Hold the tiny feathers clear of the opposite pleat.
  cargo.sweep(
    [
      (14.1, 94.6, 6.7, 0.18, 0.22),
      (16.61, 91.82, 8.3, 0.18, 0.15),
      (19.58, 89.64, 8.88, 0.18, 0.16),
      (20.58, 90.41, 8.61, 0.18, 0.17),
    ],
    GOLD,
    "Charm",
  )
  for k in range(3):
    cargo.sweep(
      [
        (20.06, 89.95, 8.82, 0.59, 0.27),
        (21.98, 90.36 - k * 0.42, 8.59, 0.70, 0.26),
        (23.37 - k * 0.56, 92.58 - k * 1.24, 8.34, 0.05, 0.04),
      ],
      WHITE if k != 1 else "cfddec",
      "Charm",
      (0, 1, 0),
    )
  cargo.build(arm)


def piping(coat):
  for side, d in SIDES:
    coat.cuff(
      d,
      [
        (82.22, 21.47, 2.19, 2.67),
        (82.29, 21.47, 2.75, 3.25),
        (82.72, 21.42, 2.78, 3.28),
        (85.93, 21.16, 3.12, 3.91),
        (86.36, 21.08, 3.09, 3.92),
        (86.38, 21.06, 2.46, 3.24),
      ],
      (NAVY, GOLD, WHITE, WHITE, "b3bfd6", NAVY),
    )
    coat.yoke.sweep(
      [
        (d * 0.27, 133, 7.19, 0.21, 0.17),
        (d * 1.72, 132.93, 7.87, 0.26, 0.21),
        (d * 3.42, 130.89, 9.24, 0.29, 0.22),
        (d * 2.43, 130.24, 9.44, 0.31, 0.22),
        (d * 0.38, 132.73, 7.46, 0.24, 0.19),
      ],
      GOLD,
      "Rib",
    )
    coat.yoke.sweep(
      [
        (d * 0.49, 132.93, 7.45, 0.23, 0.22),
        (d * 1.17, 131.08, 9.3, 0.26, 0.19),
        (d * 2.21, 128.51, 10.13, 0.34, 0.23),
        (d * 2.81, 126.89, 10.48, 0.23, 0.24),
      ],
      GOLD,
      "Cord" + side,
    )
    coat.yoke.sweep(
      [(d * 2.81, 126.89, 10.48, 0.38, 0.33), (d * 2.96, 126.28, 10.63, 0.32, 0.31)],
      WHITE,
      "Cord" + side,
    )
  coat.clasp(0, 133.12, 0.84, ("81562a", "dfa12e", "ffdb55", "ffdf71", "fff2b9"), 8, 1.08)


def trainers(arm):
  wing = Surface("TempoWings")
  for side, d in SIDES:
    for j in range(3):
      wing.sweep(
        [
          (12.45 * d, 6.12, 0.63, 0.64, 0.27),
          (13.33 * d, 6.62 - 0.41 * j, -2, 0.81, 0.31),
          (13.05 * d, 7.98 - 0.84 * j, -5.12 + 0.24 * j, 0.68, 0.33),
          (12.76 * d, 10.81 - 1.61 * j, -8.73 + 1.1 * j, 0.036, 0.03),
        ],
        WHITE if j != 1 else "cfd9fa",
        "Foot" + side,
        (0, 1, 0),
        steps=4,
      )
  wing.build(arm)
