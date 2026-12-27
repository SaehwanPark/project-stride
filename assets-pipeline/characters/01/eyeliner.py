"""Carry a tapered line over the moving rim and let the small tips turn away."""

from math import pi, sin

from model import spline
from sections import depth


def contour(u):
  arch = sin(pi * u) ** 0.80
  base = 148.85 + 0.47 * u
  return base - 1.69 * arch - 0.19 * sin(pi * 2 * u), base + 1.98 * arch + 0.09 * sin(2 * pi * u)


def wings(mesh, side, animate):
  for j, path in enumerate(
    [
      [
        (0.27, 0.13, 0.006),
        (0.56, 0.18, 0.10),
        (0.80, 0.23, 0.20),
        (0.93, 0.24, 0.24),
        (1, 0.37, 0.145),
        (1.114, 0.70, 0.004),
      ],
      [(0.73, 0.22, 0.022), (0.79, 0.39, 0.092), (0.853, 0.83, 0.008)],
      [(0.899, 0.25, 0.093), (0.965, 0.63, 0.082), (1.022, 1.08, 0.004)],
      [(0.21, 0.54, 0.004), (0.43, 0.71, 0.043), (0.67, 0.69, 0.005)],
    ]
  ):
    last = None
    for q, offset, w in spline(path, 5):
      u = min(1, q)
      x = 1.61 + 5.93 * q
      y = contour(u)[1] + offset
      pair = []
      for sign in [-1, 1]:
        h = y + w * sign
        i = mesh.vertex(
          (x * side, h, depth(x, h) + 0.064), "a55d58" if j == 3 else "271829", "Head"
        )
        animate(mesh, i, side, u, True, 1, offset * 0.28)
        pair.append(i)
      mesh.link(last, pair, False, side > 0)
      last = pair
