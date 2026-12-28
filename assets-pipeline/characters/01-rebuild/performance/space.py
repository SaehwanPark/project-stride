"""Iseol's bind frame. Distances in metres, +X anatomical left, -Y forward, +Z up."""
from functools import lru_cache
from math import cos, radians, sin

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

RIG = bpy.context.scene.objects['Iseol']
IDENTITY = Quaternion()
FORWARD = Vector((0, -1, 0))
LEFT = Vector((1, 0, 0))


@lru_cache(None)
def origin(name):
  return RIG.data.bones[name].head_local.copy()


@lru_cache(None)
def link(name):
  return RIG.data.bones[name].tail_local - origin(name)


@lru_cache(None)
def bind(name):
  return RIG.data.bones[name].matrix_local.to_quaternion()


def position(x, forward, height):
  return Vector((x, -forward, height))


def turn(pitch=0, roll=0, yaw=0):
  return Euler(tuple(map(radians, (pitch, roll, yaw))), 'XYZ').to_quaternion()


def ray(side, angle, spread):
  a, b = radians(angle), radians(spread)
  return position(side * sin(b), sin(a) * cos(b), -cos(a) * cos(b))


def plane(segment, guide):
  along = segment.normalized()
  across = guide.cross(along).normalized()
  return Matrix((across, along.cross(across), along)).transposed().to_quaternion()


def orient(name, direction, ref, neutral):
  return plane(direction, ref) @ plane(link(name), neutral).conjugated()


def blend(x, a=0., b=1.):
  t = max(0., min(1., (x - a) / (b - a)))
  return t * t * (3 - 2 * t)


def spline(keys, t, loop=False):
  """Uneven breakdowns. Preserve holds and extrema at reversals."""
  if loop:
    t %= 1.
    keys = ([(r[0] - 1., *r[1:]) for r in keys[-2:]] + keys +
            [(r[0] + 1., *r[1:]) for r in keys[:2]])
  if t <= keys[0][0]:
    return keys[0][1:]
  if t >= keys[-1][0]:
    return keys[-1][1:]
  i = next(j for j in range(1, len(keys)) if keys[j][0] > t)
  a, b = keys[i - 1:i + 1]
  p, q = keys[max(0, i - 2)], keys[min(len(keys) - 1, i + 1)]
  h = b[0] - a[0]
  u = (t - a[0]) / h

  def value(k):
    delta = b[k] - a[k]
    m = h * (b[k] - p[k]) / (b[0] - p[0]) if (a[k] - p[k]) * delta > 0 else 0.
    n = h * (q[k] - a[k]) / (q[0] - a[0]) if (q[k] - b[k]) * delta > 0 else 0.
    return a[k] + delta * blend(u) + u * (1 - u) * ((1 - u) * m - u * n)

  return [value(k) for k in range(1, len(a))]


class Pose:
  """Write controls in the parent's rest axes. Preserve the mesh's bend strips."""
  def __init__(self):
    self.rot = {}
    self.loc = {}

  def joint(self, name, side, q, sections, start=IDENTITY):
    self.rot[name + side] = q
    for i in range(1, sections):
      self.rot[f'{name}{i}{side}'] = start.slerp(q, i / sections)

  def control(self, name, amount):
    self.loc[name] = Vector((amount * .00216, 0., 0.))
