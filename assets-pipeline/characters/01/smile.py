"""Upper tooth edge, recessed palate and lower arc, joined at both corners."""

from math import cos, pi, sin

from articulation import articulation
from mathutils import Vector
from model import mix, smooth
from sections import depth
from sockets import connect, fill, move


def seam(head, slots, edges, tone):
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
        x, y = 2.32 * u, 143.64 - 0.07 * span
        if t is not None:
          ox, oy, _ = head.points[outer]
          x, y = mix(ox, x, t), mix(oy, y + (0.077 if upper else -0.038) * span, t)
        i = head.vertex((x, y, depth(x, y)), tone(x, y), "Head")
        k = 1 if t is None else t
        # The upper arch moves less than the corners. Neither curve is a
        # scaled copy of the other. All displacements meet at u = +/-1.
        for key, dx, dy in [
          ("Inhale", -0.20 * u, -0.045 * span),
          ("Set", 0.035 * u, -0.32 * u * u),
          ("Ease", 0.086 * u, 0.31 * u * u),
          ("Win", 0.38 * u, 0.68 - 0.55 * span),
          ("Drain", -0.58 * u, -0.31 * u * u - 0.08 * u),
          ("OpenLips", -0.18 * u, (0.23 if upper else -1.64) * span - 0.06 * u * u),
          ("Grin", 0.45 * u, 0.18 + (0.56 * span if upper else -0.98 * span**1.5)),
        ]:
          move(head, i, key, dx * k, dy * k)
        line.append(i)
      connect(head, slots, previous, line, upper, "seam" if t is None else None)
      if not upper:
        lower[t] = line
      previous = line
  return lower[None], previous


def jaw(head):
  # Rotate the underside towards the throat about a hinge under each ear.
  # Keep the contact line independent, with a gradual hand-off below it.
  opening = head.shapes["OpenLips"]
  for i, (x, y, z) in enumerate(head.points):
    w = smooth(143.53, 141.32, y) * smooth(-0.62, 6, z)
    if w <= 0:
      continue
    a = 0.104 * w
    dy, dz = y - 142.58, z - 1.52
    pivot = Vector((0, dy * (cos(a) - 1) - dz * sin(a), dy * sin(a) + dz * (cos(a) - 1)))
    head.morph("OpenLips", i, pivot + opening.get(i, Vector()))


def mouth(head, slots, edges, tone):
  below, above = seam(head, slots, edges, tone)
  jaw(head)
  previous = above
  # Each internal row inherits the exact corner and tracks both edges of
  # the aperture. Teeth collapse into the roof for breaths and closed lips.
  for role, paint in [
    ("teeth", "712537"),
    ("roof", "842c3a"),
    ("tongue", "f2847c"),
    ("floor", "ffa28f"),
  ]:
    row = [above[0]]
    for j, (lo, hi) in enumerate(zip(below[1:-1], above[1:-1]), 1):
      u = -cos(pi * j / (len(above) - 1))
      q, recess, teeth = articulation(role, u)
      i = head.vertex(head.points[hi], paint, "Head")
      for key, targets in head.shapes.items():
        if key in ("MouthDepth", "Teeth"):
          continue
        head.morph(key, i, targets[hi].lerp(targets[lo], q))
      head.morph("Teeth", i, (0, -teeth, -0.09 * teeth))
      head.morph("MouthDepth", i, (0, 0, -recess))
      row.append(i)
    row.append(above[-1])
    fill(head, slots, row, previous, "Teeth" if role == "teeth" else "Palate")
    previous = row
  fill(head, slots, below, previous, "Palate")
