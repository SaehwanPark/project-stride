"""Independent guides for the silk, the main sweep and the two shorter fans."""

from math import floor

from kit_rig import links
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from model import smooth, weights

TIE = (0, 166.8, -9.7)


def braid(arm):
  # The fixed knot follows Head. Both little fans start after the first
  # shared bend, with different lengths and independent terminal pivots.
  joints = []

  def run(parent, names, points):
    for i, name in enumerate(names):
      joints.append((name, parent, points[i], points[i + 1]))
      parent = name

  run(
    "Head",
    ["Tail0", "Tail1", "Tail2", "Tail3"],
    [TIE, (1, 170, -18), (3.6, 171, -31), (7, 164, -44), (10, 154, -58)],
  )
  run(
    "Tail0",
    ["Lock0", "Lock1", "Lock2"],
    [(0, 168, -17), (-2, 164, -28), (-3, 157, -38), (-5, 151, -48)],
  )
  run("Tail0", ["Fly0", "Fly1"], [(1, 169, -17), (8, 164, -28), (12, 152, -39)])
  for side, d in [("L", 1), ("R", -1)]:
    run("Head", ["Loop" + side], [TIE, (9 * d, 172, -10)])
    run("Head", ["Bow" + side, "Ribbon" + side], [TIE, (11 * d, 164, -20), (15 * d, 161, -34)])
    run("Head", ["Wisp" + side], [(10 * d, 153, 5.76), (11 * d, 142, 7.6)])
  links(arm, joints)


def free_hair(arm, actions):
  # Shared action authors provide a preview breeze for the old rig. Only
  # Iseol's simulation owns these links, including on the starting grid.
  bones = [arm.pose.bones[n] for n in ("Tail0", "Tail1", "Tail2", "Tail3", "BowL", "BowR")]
  paths = {b.path_from_id("rotation_quaternion") for b in bones}
  for action in actions:
    for layer in action.layers:
      for strip in layer.strips:
        for bag in strip.channelbags:
          for curve in list(bag.fcurves):
            if curve.data_path in paths:
              bag.fcurves.remove(curve)
  for b in bones:
    b.rotation_quaternion.identity()


def bind(chain):
  def along(t, p):
    u = max(0, t * (len(chain) - 0.2) - 0.38)
    k = min(len(chain) - 2, floor(u))
    return weights(chain[k], chain[k + 1], smooth(0, 1, u - k))

  return along


def set_barrettes(hair, ornament):
  # Fit across the locks from outside, picking the first hit, in authoring cm.
  tree = BVHTree.FromPolygons(hair.points, hair.faces)
  for j in range(2):
    previous = []
    for i in range(14):
      u = i / 13
      x = 6.43 + 2.97 * u - j * 0.52
      y = 155.21 + 1.86 * u + 1.83 * j
      span = 0.265 if i not in [0, 13] else 0.16
      ring = []
      for dy, dz in [(-span, 0.029), (-span, 0.23), (span, 0.23), (span, 0.029)]:
        p, _, _, _ = tree.ray_cast(Vector((x, y + dy, 23)), Vector((0, 0, -1)), 22)
        if p is None:
          raise ValueError("Barrette misses hair")
        p.z += dz
        ring.append(ornament.vertex(p, "f6be3c", "Head"))
      if previous:
        ornament.link(previous, ring, True, True)
      else:
        ornament.faces.append(ring)
      previous = ring
    ornament.faces.append(previous[::-1])
