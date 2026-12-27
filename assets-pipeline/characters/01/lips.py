"""Iseol's closed seam, opening and the reflected light behind her lower lip."""

from mathutils import Vector
from model import linear, mix, smooth

RING = 132
CORNER = 14
MOVES = ("Inhale", "Set", "Ease", "Win", "Drain")


def sculpt_lips(head, rows, polygons, palette):
  lip = next(i for i, (_, part) in enumerate(rows) if part == "lip")
  # Reuse the tooth strip for the recess and keep the lit floor folded
  # underneath it until a wide breath exposes the lower part of the mouth.
  for index, part in polygons.items():
    if part in ("inside", "tooth"):
      polygons[index] = "Palate"
  del palette["tooth"], palette["inside"]
  palette["Palate"] = "ffffff"
  palette["lip"] = "702d39"

  for column in range(-CORNER, CORNER + 1):
    bottom = lip * RING + 48 + column
    middle, top = bottom + RING, bottom + 2 * RING
    u = abs(column) / CORNER
    span = (1 - u * u) ** 0.84
    edge = smooth(0.35, 1, u)
    seam = head.points[bottom].lerp(head.points[top], 0.66)
    # Carry the same seam through every expression. Inhale still moves
    # the jaw and narrows the mouth without pulling the lips apart.
    head.shapes["Ease"][top].y *= 0.28
    for row, line in enumerate((-0.09, 0, 0, 0, 0.09), start=-1):
      i = bottom + row * RING
      head.points[i] = seam + Vector((0, line * span, 0))
      for key in MOVES:
        head.shapes[key][i] = head.shapes[key][top].copy()
      drop = (1.20 if row < 2 else -0.10) * span + 0.18 * edge
      head.morph("OpenLips", i, (0, -drop, -0.13 * drop))
    # Keep the supporting skin loop between the lip and the moving chin.
    support = bottom - 2 * RING
    for layer in (head.points, *(head.shapes[key] for key in MOVES)):
      layer[support].y = mix(layer[support - RING].y, layer[support + RING].y, 0.6)
    head.morph("OpenLips", support, 0.6 * head.shapes["OpenLips"][support + RING])
    head.morph("MouthDepth", middle, (0, 0.72 * span, -0.086 * span))
    head.colors[top] = linear("431929")
    head.colors[middle] = linear("722336")
    head.colors[bottom] = tuple(
      mix(a, b, edge) for a, b in zip(linear("e47772"), linear("872c44"))
    )
