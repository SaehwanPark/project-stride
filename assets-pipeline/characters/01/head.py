"""Iseol's head. Concentric lid and mouth loops replace the shared strip layout."""

from math import cos, exp, pi, sin

from eyes import eye, strokes
from face import ear, material
from model import Surface, blender, linear, mix, smooth
from sections import ROWS, depth, section
from smile import mouth

# Patch bounds refer to the front chart, not vertex numbers in the exported GLB.
ACROSS = 56
BACK = 44
LIP = (141.20, 145.36, 6)
EYE = (146.22, 152.64, 8)


def tone(x, y):
  # Keep the highlights and the warm tint off the centre of the face.
  blush = 0.44 * exp(-(((abs(x) - 6.46) / 2.47) ** 2) - ((y - 146.44) / 1.52) ** 2)
  return tuple(mix(a, b, blush) for a, b in zip(linear("ffe4cc"), linear("ff9988")))


def heights():
  for row in ROWS:
    if row.x < LIP[0] - 0.08:
      yield row.x
  for low, high, n in [LIP, EYE]:
    for j in range(2 * n + 1):
      yield mix(low, high, j / (2 * n))
    if low == LIP[0]:
      yield from [145.57, 145.82, 146.02, 146.12]
  for row in ROWS:
    if row.x > EYE[1] + 0.08:
      yield row.x


def perimeter(grid, left, right, span):
  """Traverse both half loops from the left corner to the right corner."""
  low, high, n = span
  keys = [h for h in grid if low - 1e-5 <= h <= high + 1e-5]
  for side in [-1, 1]:
    rows = [grid[keys[n + side * j]] for j in range(n + 1)]
    yield (
      [row[left] for row in rows[:-1]]
      + rows[-1][left : right + 1]
      + [row[right] for row in reversed(rows[:-1])]
    )


def skull(skin):
  grid = {}
  prev = None
  for y in heights():
    _, width, _, side, back = section(y)
    ring = []
    for j in range(-ACROSS, ACROSS + 1):
      r = j / ACROSS
      # Concentrate samples near the turn into profile.
      x = width * (r * (1.18 - 0.18 * r**4))
      ring.append(skin.vertex((x, y, depth(x, y)), tone(x, y), "Head"))
    for j in range(1, BACK):
      a = pi * j / BACK
      x, z = width * cos(a), mix(side, back, sin(a))
      shade = smooth(0, 5.6, side - z)
      paint = tuple(mix(c, b, shade) for c, b in zip(tone(x, y), linear("f3b99c")))
      ring.append(skin.vertex((x, y, z), paint, "Head"))
    grid[y] = ring
    if prev is None:
      skin.faces.append(ring[::-1])
    else:
      for j in range(len(ring)):
        col = abs(j - ACROSS + 0.5)
        if LIP[0] < y <= LIP[1] and col < 33:
          continue
        if EYE[0] < y <= EYE[1] and 2 < col < 43:
          continue
        k = (j + 1) % len(ring)
        skin.faces.append((prev[j], prev[k], ring[k], ring[j]))
    prev = ring
  skin.faces.append(prev)
  return grid


def transfer(data, points, polygons):
  # Transfer from a smooth auxiliary ellipsoid. The direction field stays
  # continuous at split loops even when the actual surface turns at the nose.
  normals = []
  for x, y, z in points:
    normal = blender((x / 11.5**2, (y - 149.7) / 14.5**2, (z + 1.4) / 10.4**2))
    normals.append(normal.normalized())
  data.normals_split_custom_set_from_vertices(normals)

  # Unwrap the rear seam per corner. The orbit has its own print coordinates.
  cut = data.uv_layers.active.data
  for poly in data.polygons:
    if polygons.get(poly.index) == "iris":
      continue
    for loop in poly.loop_indices:
      x, y, z = points[data.loops[loop].vertex_index]
      _, w, _, side, _ = section(y)
      u = 0.5 + 0.37 * x / w
      if z < side:
        u = (
          1 - 0.13 * x / w if x > 0.001 or (abs(x) < 0.001 and poly.center.x > 0) else -0.13 * x / w
        )
      cut[loop].uv = (u, (y - 139) / 27)


def sculpt(arm):
  head, ears, ink = map(Surface, ["Complexion", "Auricle", "Ink"])
  grid = skull(head)
  slots = {}
  mouth(head, slots, perimeter(grid, ACROSS - 33, ACROSS + 33, LIP), tone)
  for side in [-1, 1]:
    edges = sorted([ACROSS + side * i for i in [2, 43]])
    eye(head, slots, perimeter(grid, *edges, EYE), tone, side)
    ear(ears, side)
    strokes(ink, side)
  obj = head.build(arm)
  material(
    obj,
    slots,
    {"Palate": "ffffff", "Teeth": "fff8ee", "seam": "a45359", "lid": "271829", "rim": "905659"},
  )
  transfer(obj.data, head.points, slots)
  obj["portrait"] = "Iseol53"
  ears.build(arm)
  ink.build(arm)
