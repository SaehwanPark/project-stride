"""Hair in head space. Bind short layers to the temples and long ones to a chain."""

from math import floor

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from model import blender, smooth, weights


def comb(arm, frame, chain, clip):
  bpy.context.view_layer.objects.active = arm
  bpy.ops.object.mode_set(mode="EDIT")
  bones = arm.data.edit_bones

  def joint(name, a, b):
    bone = bones[name]
    bone.head = blender(a)
    bone.tail = blender(b)
    for v in (bone.head, bone.tail):
      v.z += frame.rise * 0.01

  for j, (a, b) in enumerate(zip(chain, chain[1:])):
    joint("Tail" + str(j), a, b)
  for side, d in (("L", 1), ("R", -1)):
    start, end = [(x * d, y, z) for x, y, z in clip]
    joint("Bow" + side, start, end)
  bpy.ops.object.mode_set(mode="OBJECT")
  arm["bob"] = (Vector(chain[3]) - Vector(chain[0])).length < 16


def stream(start=0.28, end=0.95):
  def bind(t, point):
    u = -1 + 4 * smooth(start, end, t)
    if u < 0:
      return weights("Head", "Tail0", 1 + u)
    k = min(2, floor(u))
    return weights("Tail" + str(k), "Tail" + str(k + 1), u - k)

  return bind


def side_lock(d, start=0.42, end=0.85):
  bone = "BowL" if d > 0 else "BowR"
  return lambda t, p: weights("Head", bone, smooth(start, end, t))


def slide(hair, trim, path, direction, core, rim):
  # Conform a beveled clip to the visible temple at every cross section.
  from model import spline

  tree = BVHTree.FromPolygons(hair.points, hair.faces)
  normal = Vector(direction).normalized()
  horizon = Vector((normal.z, 0, -normal.x))
  up = Vector((0, 1, 0))
  centre = Vector((0, 0, 0))

  def hit(x, y):
    p, _, _, _ = tree.ray_cast(centre + normal * 26 + horizon * x + up * y, -normal, 21)
    if not p:
      raise ValueError("Clip beyond temple")
    return p

  points = list(spline(path, 7))
  previous = None
  for j, (x, y, width) in enumerate(points):
    change = points[min(j + 1, len(points) - 1)] - points[max(j - 1, 0)]
    edge = Vector((-change.y, change.x)).normalized() * max(width, 0.01)
    ring = []
    for k, lift, col in [
      (-1, -0.08, core),
      (1, -0.08, core),
      (1, 0.26, core),
      (0.81, 0.47, rim),
      (0.54, 0.56, core),
      (-0.68, 0.52, core),
      (-1, 0.26, core),
    ]:
      point = hit(x + edge.x * k, y + edge.y * k)
      ring.append(trim.vertex(point + normal * lift, col, "Head"))
    if previous:
      trim.link(previous, ring)
    else:
      trim.faces.append(ring[::-1])
    previous = ring
  trim.faces.append(previous)
