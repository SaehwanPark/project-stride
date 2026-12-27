"""Separate lined pleats on an unbroken opaque compression-short base."""

from math import cos, pi, sin

from model import mix, smooth, tint
from outfit import sheet
from pattern import COUNT, flute


def binding(k, a, t):
  # Each side of the front opening clears its own thigh. The gold edge
  # bends independently, without separating from the lining.
  d = "L" if k < COUNT // 2 else "R"
  forward = smooth(0.01, 0.47, cos(a))
  end = smooth(0.33, 0.88, t)
  fixed = 1 - smooth(0, 0.39, t)
  if fixed > 0:
    return {
      "Pelvis": fixed,
      "Pleat" + d: (1 - fixed) * forward,
      "Hem" + d: (1 - fixed) * (1 - forward),
    }
  return {
    "Pleat" + d: forward * (1 - end),
    "PleatTip" + d: forward * end,
    "Hem" + d: (1 - forward) * (1 - end),
    "Edge" + d: (1 - forward) * end,
  }


def pleats(mesh):
  for k in range(COUNT):
    outer, inner = [], []
    for t in [
      0,
      0.04,
      0.12,
      0.21,
      0.35,
      0.49,
      0.62,
      0.75,
      0.81,
      0.824,
      0.86,
      0.875,
      0.90,
      0.924,
      0.976,
      1,
    ]:
      top, under = [], []
      for u in [0, 0.026, 0.08, 0.18, 0.32, 0.52, 0.69, 0.84, 0.92, 0.97, 1]:
        theta = u * 1.18 - 0.1
        a, x, z, y = flute(k, max(0, min(1, theta)), t)
        a += (theta - max(0, min(1, theta))) * 2 * pi / COUNT
        # Turn-under at the overlap. Both visible edges are actual thickness.
        fold = (1 - smooth(0.03, 0.22, u)) * (-1.49) + smooth(0.79, 0.95, u) * 0.77
        f = sin(pi * t)
        depth = 0.54 * f + fold * (0.18 + 0.82 * t)
        rx = mix(15.43, x, t) + depth + 1.09 * f
        rz = mix(11.67, z, t) + depth + 1.42 * f
        h = mix(96.8 - 1.22 * sin(a), y, t) - 0.28 * f
        col = (
          "161c3d"
          if t == 1
          else "fff8e9"
          if t >= 0.90
          else "ffcc41"
          if 0.824 <= t <= 0.86
          else "293155"
        )
        gain = 0.62 + 0.53 * smooth(0.02, 0.37, u) + 0.18 * sin(u * 5.8) + 0.13 * f
        w = binding(k, a, t)
        for row, margin, c in [(top, 0, tint(col, gain)), (under, -0.29, "181d3b")]:
          point = ((rx + margin) * sin(a), h, -0.71 + (rz + margin) * cos(a))
          v = mesh.vertex(point, c, w, (u, t))
          # The forward gore rolls over a raised knee. Leave the waistband
          # anchored and add room at the turn, before the bone bends it.
          if cos(a) > 0:
            shape = smooth(0.04, 0.55, cos(a)) * smooth(0.04, 0.46, t)
            mesh.morph(
              "Tuck" + ("L" if k < COUNT // 2 else "R"),
              v,
              (
                (1 if k < COUNT // 2 else -1) * (4.2 - 2.45 * abs(sin(a))) * shape,
                -1.86 * shape,
                (1.4 + 2.62 * smooth(0, 0.47, abs(sin(a)))) * shape,
              ),
            )
          row.append(v)
      outer.append(top)
      inner.append(under)
    sheet(mesh, outer, inner, True)
