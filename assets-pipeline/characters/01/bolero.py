"""Folded hood, lined cropped jacket, piped edges and neck tie."""

from math import cos, pi, sin

from mathutils import Vector
from model import Surface, mix, smooth, spline, tint, weights
from outfit import sheet
from pattern import hood

NAVY = "253155"
WHITE = "f6f9ff"
GOLD = "ffcb43"


def cowl(arm):
  mesh = Surface("Hood")
  outside, inside = [], []
  for j in range(65):
    u = j / 32 - 1
    a = abs(u)
    upper, under = [], []
    curve = list(spline(hood(u), 5))
    for k, p in enumerate(curve):
      t = k / (len(curve) - 1)
      # Turn the lining over the edge and leave the shoulder fixed.
      c = GOLD if t < 0.28 else WHITE if t < 0.56 or a > 0.90 else NAVY
      lead = smooth(0, 0.45, t) * smooth(1, 0.58, a)
      w = weights("Rib", "HoodRoll", lead)
      p.y += 0.75 * sin(u * 3 * pi) * sin(pi * t)
      p.z -= 0.55 * cos(4 * pi * u) * sin(pi * t)
      n = Vector((1.45 * u, 0.49 * cos(pi * t), -sin(pi * t)))
      upper.append(
        mesh.vertex(p, tint(c, 0.88 + 0.16 * cos(4 * u + 0.29) + 0.08 * sin(8 * pi * t)), w)
      )
      under.append(mesh.vertex(p - 0.42 * n, "c27b2c" if t < 0.41 else "162144", w))
    outside.append(upper)
    inside.append(under)
  sheet(mesh, outside, inside, True)
  # Round the visible lip of the open collar.
  for j in [5, 10, 19]:
    path = []
    for i in range(17):
      p = mesh.points[outside[i * 4][j]]
      path.append((*p, 0.19, 0.19))
    mesh.sweep(
      path,
      WHITE if j == 5 else "b4bbc9" if j == 10 else "4a5480",
      lambda t, p, j=j: weights(
        "Rib", "HoodRoll", smooth(0, 0.45, j / 20) * smooth(1, 0.58, abs(2 * t - 1))
      ),
      axis=(0, 1, 0),
      n=7,
    )
  mesh.build(arm)


def jacket(arm, coat):
  cowl(arm)
  shell = Surface("Bolero")
  # Panel width, depth and front opening are independent of the shorts.
  for d in [-1, 1]:
    out, back = [], []
    for j, (h, rx, rz, inner) in enumerate(
      spline(
        [
          (106.7, 15.85, 11.54, 0.52),
          (108.1, 15.91, 11.4, 0.54),
          (111.8, 14.27, 10.65, 0.62),
          (116.2, 14.2, 11.93, 0.69),
          (120.4, 14.76, 12.68, 0.77),
          (123.4, 14.87, 11.58, 0.80),
        ],
        4,
      )
    ):
      line, lining = [], []
      for i in range(33):
        t = i / 32
        a = mix(inner, pi - 0.43, t)
        fold = 0.35 * sin(6 * a + 0.34 * h) + 0.21 * sin(11 * a + 0.12 * h)
        x = d * (rx + fold) * sin(a)
        z = (rz + fold) * cos(a) + 0.63
        y = h + 1.5 * cos(a) + 0.88 * sin(2 * a) - smooth(0.83, 1, t) * 2.13
        p = Vector((x, y, z))
        w = weights("Spine", "Rib", smooth(109, 118, y))
        col = WHITE if i < 2 else GOLD if i == 2 else "141c3c" if j < 3 else NAVY
        for row, c, offset in [(line, col, 0), (lining, "dc9c35", -0.28)]:
          point = p + Vector((offset * d * sin(a), 0, offset * cos(a)))
          v = shell.vertex(point, tint(c, 0.99 + 0.14 * fold), w)
          shell.morph("Breath", v, (0.033 * x, 0.28, 0.05 * z))
          row.append(v)
      out.append(line)
      back.append(lining)
    sheet(shell, out, back, d < 0)
    coat.fold(
      d,
      [
        (133.67, 4.9, 8.31),
        (131.21, 5.74, 13.05),
        (127.9, 7.62, 14.3),
        (123, 8.95, 11.65),
        (119.34, 9.85, 11.65),
      ],
      (WHITE, NAVY, GOLD),
      loft=1.55,
    )
    coat.fold(
      d,
      [
        (133.2, 6.8, 7.72),
        (129.71, 6.29, 13.07),
        (124, 7.74, 12.1),
        (116.29, 6.47, 10.40),
        (108, 4.31, 9.61),
      ],
      (NAVY, "131d3b", WHITE),
      face=-1,
      loft=1.27,
    )
  shell.build(arm)
