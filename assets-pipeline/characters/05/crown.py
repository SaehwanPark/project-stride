"""A tight updo. Each small corkscrew opens out as it leaves the band."""

from math import cos, pi, sin

from locks import side_lock
from model import smooth, tint, weights
from strand import Strand


def halo(f):
  def bind(_t, p):
    z = -p.z
    if z < 14:
      return weights("Head", "Tail0", smooth(10, 14, z))
    if z < 20:
      return weights("Tail0", "Tail1", smooth(14, 20, z))
    if z < 25:
      return weights("Tail1", "Tail2", smooth(20, 25, z))
    return weights("Tail2", "Tail3", smooth(25, 31, z))

  def sphere(p, a, _r):
    return tint("2b1316", 0.8 + 0.23 * sin(a * 27 + p.y))

  f.cap.loft(
    [
      (145, 0, -19, 4.81, 4.53),
      (150, 0, -19, 9.33, 7.68),
      (157, 0, -18.74, 13.7, 9.51),
      (164, 0, -18.4, 13.62, 9),
      (170, 0, -18.1, 9.71, 7.37),
      (173, 0, -18, 4.11, 3.23),
    ],
    sphere,
    lambda p, a: bind(0, p),
    48,
    3,
  )
  for i in range(36):
    spread = i * 2.4
    yaw = pi * i / 18
    high = 16.63 + 1.73 * sin(i * 5.16)
    back = 11.48 + 1.61 * cos(i * 3.14)
    strands = []
    for j in range(28):
      t = j / 27
      q = spread + t * (21 + 4 * sin(i * 2.19))
      a = t * (1.69 + 0.86 * cos(i * 4.23)) + 0.21
      c = yaw + 0.114 * sin(q)
      r = 1.28 * cos(q)
      s = (15.36 + 1.69 * cos(i * 1.73) + r) * sin(a)
      x = s * sin(c) * (1 - 0.351 * smooth(1.35, 2.31, a))
      y = 158.91 + high * cos(a) + 0.86 * sin(q)
      z = -18.65 + (back + r) * cos(c) * sin(a)
      h = (2.47 + 0.35 * sin(q * 0.63)) * (1 - t**6 * 0.96)
      strands.append((x, y, z, h, h * 0.87))
    f.lock(
      strands,
      ["481c18", "2c121a", "391616", "4e221a", "31141e"][i % 5],
      (cos(yaw), 0.001, -sin(yaw)),
      bind,
      10,
      2,
      0.17,
    )
    if sin(yaw) ** 2 > 0.63 or i % 3 == 0:
      # Start inside the parent curl, then coil out along the edge of its silhouette.
      path = []
      for j in range(16):
        t = j / 15
        k = spread * 0.75 + t * 12.17
        idx = min(26, 12 + j * 3 // 4)
        x, y, z, *_ = strands[idx]
        margin = smooth(0, 0.52, t)
        x += margin * (2.05 + 1.43 * sin(k)) * sin(yaw)
        z += margin * (2.57 + cos(k)) * cos(yaw)
        y += margin * (1.26 * cos(k * 0.86) - 3.74 * t)
        w = 1.46 - 0.32 * sin(k * 0.84) - 1.11 * t**3
        path.append((x, y, z, w, w * 0.72))
      f.lock(path, "522019", (cos(yaw), 0, -sin(yaw)), bind, 9, 2, 0.22)


def hair(arm, frame):
  f = Strand(
    arm,
    frame,
    "351720",
    "713419",
    [(0, 163, -10), (0, 164, -14), (0, 162, -19), (0, 157, -22), (0, 151, -28)],
    [(10.23, 152, 4), (10.71, 143, 7)],
  )
  for d in (-1, 1):
    f.lock(
      [
        (d * 7, 148, -6.04, 3.71, 0.81),
        (d * 10.87, 152.33, -5.24, 4.46, 1.26),
        (d * 10.91, 157.21, -4.83, 5.27, 1.73),
        (d * 7.01, 161.73, -7.76, 4.98, 1.82),
        (d * 3.02, 164.74, -10.91, 2.53, 1.79),
      ],
      "29121a",
      (0, 0, 1),
      sheen=0.24,
    )
    for i in range(4):
      h = i / 3
      f.lock(
        [
          (d * (2.17 + h * 6.73), 155.81 + sin(i * 1.71) - h, 11.42 - h**2 * 4.41, 2.31, 0.43),
          (d * (2.44 + h * 8.29), 161.34 - 3.23 * h, 11.27 - 7.6 * h * h, 3.33, 1.27),
          (d * (2.87 + 8 * h), 164.87 - 5.8 * h, 7.47 - 8.47 * h * h, 3.61, 1.56),
          (d * (2.48 + 5.66 * h), 167.4 - 6.24 * h, -0.78 - 5.24 * h * h, 3.31, 1.63),
          (d * (1.21 + 2.83 * h), 165.14 - 2.41 * h, -9, 2.46, 0.76),
        ],
        "341217" if i % 2 else "451b19",
        (1, -0.65 * h * d, -0.81 * h * d),
        sheen=0.27,
      )
    f.lock(
      [
        (d * 4.41, 157.64, 10.31, 0.28, 0.18),
        (d * 6.11, 155, 10.14, 0.91, 0.46),
        (d * 8.72, 153.82, 8.19, 1.19, 0.71),
        (d * 10.26, 151.43, 5.64, 1.24, 1.25),
        (d * 9.42, 148.47, 6.34, 1.07, 0.84),
        (d * 11.06, 145.64, 6.26, 0.82, 0.73),
        (d * 9.41, 142.21, 6.57, 0.63, 0.48),
        (d * 10.31, 140, 7.24, 0.37, 0.27),
        (d * 10.03, 138.49, 6.91, 0.02, 0.01),
      ],
      "461918",
      (0.53 * d, 0, -1),
      side_lock(d, 0.46, 0.92),
    )
  halo(f)
  for j in range(14):
    a = j * pi / 7
    f.trim.sweep(
      [
        (7 * sin(a), 164 + 6.41 * cos(a), -4.31, 0.51, 0.7),
        (8.16 * sin(a + 0.13), 164.31 + 7.6 * cos(a + 0.13), -6.38, 2.37, 2.23),
        (7.74 * sin(a + 0.21), 165.01 + 7.36 * cos(a + 0.21), -9.34, 2.03, 2.21),
      ],
      "ff9d09" if j % 3 else "ffc720",
      "Head",
      (1, 0, 0),
      4,
      12,
    )

  # Leave an open curl above the ear and a separate spring beside the jaw.
  for d in (-1, 1):
    f.lock(
      [
        (d * 10.17, 157.17, -3.74, 0.38, 0.29),
        (d * 12.41, 155.66, -5.32, 1.27, 0.84),
        (d * 13.67, 152.64, -7.18, 0.92, 0.57),
        (d * 12.16, 150.73, -7.83, 0.68, 0.48),
        (d * 11.56, 152.32, -8.65, 0.01, 0.01),
      ],
      "59281b",
      (0.36 * d, 0, 1),
      sheen=0.35,
    )
    f.lock(
      [
        (d * 8.56, 154.41, 7.62, 0.44, 0.31),
        (d * 11.1, 152.61, 6.11, 0.85, 0.47),
        (d * 11.89, 149.65, 5.57, 0.77, 0.41),
        (d * 10.93, 147.94, 6.9, 0.48, 0.34),
        (d * 12.37, 145.33, 7.26, 0.027, 0.02),
      ],
      "682a19",
      (0.74, 0, -0.68 * d),
      side_lock(d, 0.5, 0.93),
      sheen=0.36,
    )
  f.finish()
