"""Contact loops and the eight existing expression channels on the new head."""

from math import cos, pi, sin

from model import linear, mix, spline
from sections import depth


def move(surface, i, key, dx, dy, dz=0):
  x, y, _ = surface.points[i]
  surface.morph(key, i, (dx, dy, depth(x + dx, y + dy) - depth(x, y) + dz))


def connect(mesh, slots, outer, inner, upper, name=None):
  start = len(mesh.faces)
  mesh.link(outer, inner, False, upper)
  if name:
    for j in range(start, len(mesh.faces)):
      slots[j] = name


def fill(mesh, slots, lower, upper, name):
  for a, b, c, d in zip(lower, lower[1:], upper[1:], upper):
    slots[len(mesh.faces)] = name
    mesh.faces.append(tuple(dict.fromkeys((a, b, c, d))))


def lids(u):
  arch = sin(pi * u) ** 0.74
  level = 148.91 + 0.29 * u
  return level - 1.81 * arch, level + 1.99 * arch + 0.10 * sin(2 * pi * u)


def eye(head, slots, edges, tone, side):
  lines = []
  lower = {}
  for upper, boundary in enumerate(edges):
    previous = boundary
    for t in [0.25, 0.52, 0.78, 1, None]:
      line = []
      for j, outer in enumerate(boundary):
        if upper and j in (0, len(boundary) - 1):
          line.append(lower[t][j])
          continue
        q = j / (len(boundary) - 1)
        f = (1 - cos(pi * q)) / 2
        u = f if side > 0 else 1 - f
        arch = sin(pi * u)
        x = side * (1.58 + 5.94 * u)
        a, b = lids(u)
        y = b if upper else a
        if t is not None:
          line_width = (0.20 + 0.32 * u) * arch**0.54 if upper else -0.076 * arch
          ox, oy, _ = head.points[outer]
          x, y = mix(ox, x, t), mix(oy, y + line_width, t)
        uv = (0.5 + (x - side * 4.50) / 10, 0.5 + (y - 149.16) / 4.83)
        i = head.vertex((x, y, depth(x, y)), tone(x, y), "Head", uv)
        k = 1 if t is None else t
        closed = 148.89 + 0.29 * u - 0.19 * arch
        move(head, i, "Blink", 0, k * (closed - (b if upper else a)))
        for key, dy in [
          ("Set", -0.61 + 0.39 * u if upper else 0.22),
          ("Ease", 0.16 if upper else -0.04),
          ("Drain", -0.99 if upper else 0.09),
          ("Win", 0.06 if upper else 0.25),
        ]:
          move(head, i, key, 0, dy * k * arch)
        line.append(i)
      part = ("lid" if upper else "rim") if t is None else None
      connect(head, slots, previous, line, upper, part)
      if not upper:
        lower[t] = line
      previous = line
    lines.append(previous)
  fill(head, slots, *lines, "iris")


def mouth(head, slots, edges, tone):
  lower = {}
  for upper, boundary in enumerate(edges):
    previous = boundary
    for t in [0.24, 0.48, 0.72, 1, None]:
      line = []
      for j, outer in enumerate(boundary):
        if upper and j in (0, len(boundary) - 1):
          line.append(lower[t][j])
          continue
        u = -cos(pi * j / (len(boundary) - 1))
        span = (1 - u * u) ** 0.72
        x = 2.41 * u
        y = 143.46 - 0.08 * span
        if t is not None:
          ox, oy, _ = head.points[outer]
          x, y = mix(ox, x, t), mix(oy, y + (0.067 if upper else -0.042) * span, t)
        paint = ("78313f" if upper else "f78b7b") if t is None else tone(x, y)
        i = head.vertex((x, y, depth(x, y)), paint, "Head")
        k = 1 if t is None else t
        for key, dx, dy in [
          ("Inhale", -0.25 * u, -0.16 * span),
          ("Set", 0.05 * u, -0.26 * u * u),
          ("Ease", 0, 0.21 * u * u),
          ("Win", 0.32 * u, 0.62 * u * u),
          ("Drain", -0.37 * u, -0.25 * u * u),
          ("OpenLips", -0.13 * u, (0.11 if upper else -1.34) * span),
          ("MouthDepth", 0, -0.07 * span),
        ]:
          move(head, i, key, dx * k, dy * k, -0.085 * k * span if key == "MouthDepth" else 0)
        line.append(i)
      connect(head, slots, previous, line, upper, "seam" if t is None else None)
      if not upper:
        lower[t] = line
      previous = line
  fill(head, slots, lower[None], previous, "Palate")


def strokes(ink, side):
  def line(path, color, brow=False, lash=False):
    last = None
    for x, y, width in spline(path, 5):
      pair = []
      for sign in [-1, 1]:
        h = y + sign * width
        i = ink.vertex((side * x, h, depth(x, h) + 0.048), linear(color), "Head")
        u = min(1, max(0, (x - 1.58) / 5.94))
        if brow:
          for key, dy in [
            ("Set", 0.97 * u - 0.81),
            ("Ease", 0.49 - 0.58 * u),
            ("Win", 0.78 - 0.87 * u),
            ("Drain", 1.07 - 1.87 * u),
            ("Blink", -0.19 * sin(pi * u)),
          ]:
            move(ink, i, key, 0, dy)
        if lash:
          move(ink, i, "Blink", 0, -0.78 * (y - 149.39))
          move(ink, i, "Drain", 0, -0.98 * sin(pi * u))
          move(ink, i, "Set", 0, -0.26 * sin(pi * u))
        pair.append(i)
      ink.link(last, pair, False, side > 0)
      last = pair

  line(
    [(1.68, 152.20, 0.024), (3.82, 153.02, 0.186), (5.31, 153.19, 0.13), (7.31, 152.8, 0.006)],
    "39253a",
    brow=True,
  )
  line(
    [(6.19, 150.78, 0.01), (7.03, 150.15, 0.25), (7.51, 149.85, 0.14), (8.11, 150.19, 0.006)],
    "281a30",
    lash=True,
  )
  if side > 0:
    line([(-0.14, 146.25, 0.018), (0, 146.30, 0.084), (0.15, 146.34, 0.015)], "fffef0")
    line([(-0.03, 145.73, 0.016), (0.08, 145.79, 0.067), (0.18, 145.91, 0.01)], "cd8578")
