"""An aperture with two independent lids and a cheek correction per side."""

from math import cos, pi, sin

from eyeliner import contour, wings
from model import mix, smooth, spline
from sections import depth
from sockets import connect, fill, move


def animate(mesh, i, side, u, upper, k, compression=0):
  label = "L" if side > 0 else "R"
  low, high = contour(u)
  arch = sin(pi * u)
  lift = (0.20 if upper else 0.27) * arch + 0.12 * u
  closed = 148.98 + 0.21 * u + 0.19 * arch
  close = k * (closed - (high if upper else low) - compression)
  # The closed curve should arch over a raised cheek, with no iris sliver.
  for key, dy in [
    ("Set", (-0.78 + 0.68 * u if upper else 0.28) * arch + 0.29 * u - 0.19),
    ("Ease", (0.14 if upper else -0.04) * arch),
    ("Drain", (-1.13 if upper else 0.12) * arch - 0.17 * u),
    ("Cheek" + label, lift),
    ("Squint" + label, 0.18 * u + 0.90 * arch - lift),
  ]:
    move(mesh, i, key, 0, dy * k)
  for key in ["Blink", "Blink" + label]:
    move(mesh, i, key, 0, close)


def eye(head, slots, edges, tone, side):
  # Lift the malar surface beneath the lid, tapering before the mouth.
  label = "L" if side > 0 else "R"
  for i, (x, y, z) in enumerate(head.points):
    w = smooth(3.2, 0, abs(x * side - 6.23)) * smooth(1.8, 0, abs(y - 145.87)) * smooth(3, 7, z)
    if w > 0:
      move(head, i, "Cheek" + label, 0.058 * w * side, 0.21 * w, 0.054 * w)
  lines = []
  lower = {}
  for upper, boundary in enumerate(edges):
    previous = boundary
    for t in [0.26, 0.49, 0.77, 1, None]:
      line = []
      for j, outer in enumerate(boundary):
        if upper and j in (0, len(boundary) - 1):
          line.append(lower[t][j])
          continue
        f = (1 - cos(pi * j / (len(boundary) - 1))) / 2
        u = f if side > 0 else 1 - f
        x = side * (1.61 + 5.93 * u)
        y = contour(u)[upper]
        # Stop the lower line before the brightest part of the sclera.
        width = (
          (0.104 + 0.37 * u**1.8) * sin(pi * u) ** 0.38
          if upper
          else -0.088 * sin(pi * u) ** 0.5 * smooth(0.41, 0.76, u)
        )
        if t is not None:
          ox, oy, _ = head.points[outer]
          x, y = mix(ox, x, t), mix(oy, y + width, t)
        uv = (0.5 + (x - side * 4.50) / 10, 0.5 + (y - 149.16) / 4.83)
        i = head.vertex((x, y, depth(x, y)), tone(x, y), "Head", uv)
        animate(
          head, i, side, u, upper, 1 if t is None else t, 0.24 * width if t is not None else 0
        )
        line.append(i)
      part = ("lid" if upper else "rim") if t is None else None
      connect(head, slots, previous, line, upper, part)
      if not upper:
        lower[t] = line
      previous = line
    lines.append(previous)
  fill(head, slots, *lines, "iris")


def strokes(ink, side):
  def line(path, color, brow=False):
    last = None
    for x, y, width in spline(path, 5):
      pair = []
      for sign in [-1, 1]:
        h = y + sign * width
        i = ink.vertex((side * x, h, depth(x, h) + 0.057), color, "Head")
        if brow:
          u = min(1, max(0, (x - 1.61) / 5.93))
          label = "L" if side > 0 else "R"
          for key, dy in [
            ("Set", 1.14 * u - 0.94),
            ("Ease", 0.38 - 0.41 * u),
            ("Win", 0.88 - 0.99 * u),
            ("Drain", 1.22 - 2.04 * u),
            ("Blink", -0.22 * sin(pi * u)),
            ("Blink" + label, -0.22 * sin(pi * u)),
          ]:
            move(ink, i, key, 0, dy)
        pair.append(i)
      ink.link(last, pair, False, side > 0)
      last = pair

  line(
    [
      (1.61, 152.33, 0.027),
      (2.40, 152.74, 0.105),
      (4.47, 153.23, 0.143),
      (5.74, 153.21, 0.09),
      (7.35, 152.77, 0.008),
    ],
    "392338",
    True,
  )
  wings(ink, side, animate)
  if side > 0:
    line([(-0.14, 146.25, 0.018), (0, 146.30, 0.084), (0.15, 146.34, 0.015)], "fffef0")
    line([(-0.03, 145.73, 0.016), (0.08, 145.79, 0.067), (0.18, 145.91, 0.01)], "cd8578")
