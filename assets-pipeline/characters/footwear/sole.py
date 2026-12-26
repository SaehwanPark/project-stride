"""Shared dimensions and clearances for the four lasts."""

from math import copysign, cos, pi, sin

from last import FOAM, PLATE, TREAD
from model import mix, smooth, spline, tint

COLORS = [
  ("edf3ff", "ff375c", "222041", "f8fbff", "28354c"),
  ("fc621b", "ffda31", "32233e", "e6ceba", "4d3847"),
  ("1264ab", "35e0e4", "132654", "85f6fc", "176084"),
  ("ffdb22", "242048", "432073", "fff8fc", "322450"),
]
# z, x offset, width/2, toe/heel roll, foam thickness, upper elevation
KEYS = [
  (-8.3, 0, 0.14, 1.31, 3.1, 5.94),
  (-7.84, 0.12, 2.37, 0.77, 3.22, 7.3),
  (-6.8, 0.15, 3.81, 0.35, 3.38, 8.67),
  (-4.21, 0.17, 4.53, 0, 3.42, 10.44),
  (-1.06, 0.05, 4.81, 0, 3.22, 10.1),
  (2, -0.01, 4.54, 0, 3.08, 10.17),
  (4.24, -0.15, 4.47, 0, 2.88, 11.21),
  (6.29, -0.23, 4.84, 0, 2.72, 9.84),
  (9.2, -0.19, 5.37, 0, 2.49, 7.63),
  (12.21, -0.28, 5.6, 0, 2.32, 6.32),
  (14.71, -0.47, 5.12, 0.19, 2.08, 5.71),
  (16.89, -0.86, 4.32, 0.87, 1.96, 5.75),
  (18.39, -1.16, 3.15, 1.54, 1.87, 5.62),
  (19.36, -1.33, 1.67, 2.17, 1.72, 5.27),
  (19.69, -1.41, 0.16, 2.39, 1.65, 4.81),
]


def stations(m):
  sections = []
  for z, x, w, b, h, t in KEYS:
    rear = smooth(18, -5.0, z)
    depth = h + [1.54, 0.49, -0.287, 0.46][m] * rear
    volume = w * [0.963, 1.084, 0.989, 1][m]
    height = t + [0.03, 1.17, -0.44, 0.19][m] * rear
    sections.append((z, x, volume, b, depth, height))
  rows = list(spline(sections, 5))

  def at(z):
    for p, q in zip(rows, rows[1:]):
      if p.x <= z <= q.x:
        pp = p.lerp(q, (z - p.x) / (q.x - p.x))
        pp[3] = max(0.0, pp[3])
        return pp
    return rows[0] if z < 0 else rows[-1]

  return at


def power(v, c):
  return copysign(abs(v) ** c, v)


def ring(p, fn, n, steps, material, pigment):
  p.zone = material
  last = None
  for k in range(steps + 1):
    t = k / steps
    ids = []
    for i in range(n):
      a = i * 2 * pi / n
      color = pigment(t, a) if callable(pigment) else pigment
      ids.append(p.vertex(fn(t, a), color))
    if last is None:
      p.faces.append(ids[::-1])
    p.link(last, ids)
    last = ids
  p.faces.append(last)


SECTIONS = 68


def cut(t):
  # Tight spacing at both curved ends of the last.
  return mix(-8.292, 19.683, 0.5 - 0.5 * cos(t * pi))


def midsole(p, m, at):
  base, signal, deep, white, rubber = COLORS[m]

  def surface(t, a):
    raw = cut(t)
    z, x, w, y, height, _ = at(raw)
    u, v = power(cos(a), 0.37), power(sin(a), 0.46)
    hip = smooth(-1.9, 3.56, z) * smooth(8.4, 3.56, z)
    heel = smooth(-4, -8, z)
    if m == 0:
      # Posterior foam curls back above the exposed plate.
      z -= heel * (1.24 + 0.44 * v)
      w += heel * 0.19
      height += hip * 0.27
    b = [0.43 + 0.814 * hip, 0.67, 0.46, 0.52 + 0.2 * hip][m]
    return x + w * u * (1.022 - 0.049 * v), y + mix(b, height - 0.152, v * 0.5 + 0.5), z

  ring(
    p,
    surface,
    24,
    SECTIONS,
    FOAM,
    lambda t, a: tint(white, 0.94 + 0.153 * sin(a) + 0.044 * sin(t * 23.1)),
  )

  def rim(t, a):
    z, x, w, y, height, _ = at(cut(t))
    v = power(sin(a), 0.46)
    flare = smooth(-6.84, -8.34, z) * 0.47 + smooth(17.6, 19.67, z) * 0.342
    if m == 0:
      z -= smooth(-4.0, -8.0, z) * 1.664
    # Offset the two end caps from the foam so their coplanar triangles never flicker.
    z += 0.019 * (smooth(19.39, 19.68, z) - smooth(-7.95, -8.29, z))
    return (
      x + w * power(cos(a), 0.32) * (1.041 - 0.018 * v),
      y + height - 0.059 + 0.37 * v + flare * (v + 0.55),
      z,
    )

  ring(p, rim, 20, SECTIONS, PLATE, deep if m != 1 else rubber)


def pads(p, m, at):
  base, signal, dark, foam, rubber = COLORS[m]

  def pad(a, b, side, c, w, skew, color, h=0.97):
    def zshape(t, theta):
      u = power(cos(theta), 0.31)
      v = power(sin(theta), 0.37)
      fraction = (c + w * u * (0.937 + 0.063 * sin(t * pi))) * side
      q = mix(a, b, t) + skew * fraction * side * 0.61
      z, x, s, y, r, _ = at(q)
      height = min(h, r - 0.09) + (0.36 * smooth(7.0, 3.0, z) if m == 0 and a > 1 else 0)
      return x + s * fraction, y + height * (1 + v) * 0.5, z

    # Positive winding on either side of the groove.
    ring(p, lambda t, r: zshape(t, r if side == 1 else pi - r), 12, 5 if b - a < 3 else 10, TREAD, color)

  for d in (-1, 1):
    if m == 0:
      pad(-8.14, -4.37, d, 0.54, 0.46, 0.17, signal)
      pad(-4.17, 0.69, d, 0.54, 0.46, 0.17, dark, 1.34)
      pad(5.74, 9.74, d, 0.532, 0.49, -0.75, dark, 1.53)
      for j in range(4):
        z = 9.97 + j * 1.71
        pad(z, z + 1.56, d, 0.534, 0.48, -0.75, dark if j != 2 else signal)
      pad(16.87, 19.65, d, 0.53, 0.51, -0.75, signal)
    if m == 1:
      for j in range(10):
        z = -7.91 + j * 2.736
        pad(z, z + 1.91, d, 0.781, 0.31, 0.85, rubber if j not in [3, 8] else "e16323", 1.63)
        pad(z + 0.28, z + 2.35, d, 0.301, 0.198, -0.76, signal if j % 3 == 0 else dark, 1.24)
    if m == 2:
      for j in range(14):
        z = -8.0 + j * 1.948
        pad(z, z + 1.246, d, 0.56, 0.457, 0.51, rubber if j % 3 else dark, 0.86)
    if m == 3:
      for j, (a, b) in enumerate(
        [(-8.14, -4.71), (-4.34, 0.65), (3.79, 7.22), (7.61, 11.37), (11.76, 15.27), (15.66, 19.24)]
      ):
        pad(a, b, d, 0.555, 0.47, 0.43, rubber if j in [0, 3, 4] else dark, 1.11)
  if m == 0:

    def plate(t, a):
      z, x, w, y, h, _ = at(mix(-4, 10, t))
      return x + w * 0.71 * power(cos(a), 0.31), y + 1.16 + 0.18 * sin(a), z

    ring(p, plate, 10, 16, PLATE, dark)
