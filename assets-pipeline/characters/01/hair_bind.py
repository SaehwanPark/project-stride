"""Clip sockets and four segments of the swept ponytail."""

from math import floor

from mathutils import Vector
from mathutils.bvhtree import BVHTree
from model import smooth, weights


def section(t, p):
  u = min(3.0, max(0.0, t * 4.0 - 0.48))
  j = min(2, floor(u))
  end = weights("Tail" + str(j), "Tail" + str(j + 1), u - j)
  if t < 0.12:
    return weights("Head", "Tail0", smooth(0, 0.12, t))
  return end


def undercurl(t, p):
  # The short second fan springs from the tie lower than the main sweep.
  # Carry its tips on link two while the long plume continues to link three.
  if t < 0.18:
    return weights("Head", "Tail0", smooth(0, 0.18, t))
  if t < 0.57:
    return weights("Tail0", "Tail1", smooth(0.18, 0.57, t))
  return weights("Tail1", "Tail2", smooth(0.57, 0.94, t))


def set_barrettes(hair, ornament):
  # Fit across the locks from outside, picking the first hit, in authoring cm.
  tree = BVHTree.FromPolygons(hair.points, hair.faces)
  for j in range(2):
    previous = []
    for i in range(14):
      u = i / 13
      x = 6.43 + 2.97 * u - j * 0.52
      y = 155.21 + 1.86 * u + 1.83 * j
      span = 0.39 if i not in [0, 13] else 0.16
      ring = []
      for dy, dz in [(-span, 0.029), (-span, 0.23), (span, 0.23), (span, 0.029)]:
        p, _, _, _ = tree.ray_cast(Vector((x, y + dy, 23)), Vector((0, 0, -1)), 22)
        if p is None:
          raise ValueError("Barrette misses hair")
        p.z += dz
        ring.append(ornament.vertex(p, "ffdf28", "Head"))
      if previous:
        ornament.link(previous, ring, True, True)
      else:
        ornament.faces.append(ring)
      previous = ring
    ornament.faces.append(previous[::-1])
