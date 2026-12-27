"""Each sculpt supplies its own lip cross-section in centimetres."""

from dataclasses import dataclass

from mathutils import Vector
from model import linear, mix, smooth

RING = 132
CORNER = 14
MOVES = ("Inhale", "Set", "Ease", "Win", "Drain")


@dataclass(frozen=True)
class Mouth:
  width: float
  height: float
  curve: float
  corner: float
  tilt: float
  press: float
  lift: float
  warmth: str


def sculpt_lips(head, rows, polygons, palette, mouth):
  lip = next(i for i, (_, part) in enumerate(rows) if part == "lip")
  # Reuse the tooth strip for the recess and keep the lit floor folded
  # underneath it until a wide breath exposes the lower part of the mouth.
  for index, part in polygons.items():
    if part in ("inside", "tooth"):
      polygons[index] = "Palate"
  recess = palette.pop("inside")
  del palette["tooth"]
  palette["Palate"] = "ffffff"

  for column in range(-CORNER, CORNER + 1):
    bottom = lip * RING + 48 + column
    middle, top = bottom + RING, bottom + 2 * RING
    u = abs(column) / CORNER
    span = (1 - u * u) ** mouth.curve
    edge = smooth(0.35, 1, u)
    seam = head.points[bottom].lerp(head.points[top], 0.66)
    # Preserve both corners where the lip meets the rest of the face.
    seam.x *= 1 + (mouth.width - 1) * (1 - edge)
    seam.y += mouth.corner * edge + mouth.tilt * column / CORNER
    # Carry the same seam through every expression. Inhale still moves
    # the jaw and narrows the mouth without pulling the lips apart.
    head.shapes["Ease"][top].y *= 0.19
    head.shapes["Win"][top].y *= mouth.lift
    head.shapes["Set"][top].x -= mouth.press * seam.x * (1 - edge)
    head.shapes["Set"][top].z += mouth.press * span
    for row, line in enumerate((-0.09, 0, 0, 0, 0.09), start=-1):
      i = bottom + row * RING
      head.points[i] = seam + Vector((0, line * span, 0))
      for key in MOVES:
        head.shapes[key][i] = head.shapes[key][top].copy()
      drop = mouth.height * ((0.91 if row < 2 else -0.09) * span + 0.137 * edge)
      head.morph("OpenLips", i, (0, -drop, -0.13 * drop))
    # Keep the supporting skin loop between the lip and the moving chin.
    support = bottom - 2 * RING
    for layer in (head.points, *(head.shapes[key] for key in MOVES)):
      layer[support].y = mix(layer[support - RING].y, layer[support + RING].y, 0.6)
    head.morph("OpenLips", support, 0.6 * head.shapes["OpenLips"][support + RING])
    head.morph("MouthDepth", middle, (0, 0.56 * mouth.height * span, -0.086 * span))
    head.colors[top] = linear(recess)
    head.colors[middle] = linear(palette["lip"])
    head.colors[bottom] = tuple(
      mix(a, b, edge) for a, b in zip(linear(mouth.warmth), linear("872c44"))
    )
