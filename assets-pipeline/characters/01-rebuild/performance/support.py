"""Place the shoe by the tread's own skin, then solve the two fixed-length links."""
from functools import lru_cache
from math import asin, atan2, degrees, exp, sqrt

import bpy
import numpy as np
from mathutils import Vector

from chart import FAST, EASY, ROLL
from space import LEFT, FORWARD, blend, spline, origin, link, orient, position, ray, turn


def handed(side):
  return 1 if side == 'L' else -1


class Rubber:
  def __init__(self, side):
    shoe, toe = 'Foot' + side, 'Toe' + side
    mesh, flex, marks = [], [], {}
    for obj in bpy.context.scene.objects:
      if not obj.get('01 Tread') or obj.get('Foot') != side:
        continue
      idx = obj.vertex_groups[toe].index if toe in obj.vertex_groups else -1
      for v in obj.data.vertices:
        mesh.append(tuple(v.co))
        flex.append(sum(w.weight for w in v.groups if w.group == idx))
      for patch in ('Ball', 'Tip'):
        for edge in ('Medial', 'Lateral'):
          name = patch + edge + side
          if name in obj:
            marks[patch + edge] = np.array(obj[name])
    p = np.asarray(mesh)
    self.offsets = p - np.array(origin(shoe))
    self.flex = (p - np.array(origin(toe))) * np.asarray(flex)[:, None]
    self.ball, self.tip = [
      [np.argmin(np.linalg.norm(p - marks[name + end], axis=1)) for end in ('Medial', 'Lateral')]
      for name in ('Ball', 'Tip')
    ]

  def contact(self, shoe, toe):
    points = (self.offsets + self.flex @ (np.array(toe.to_matrix()) - np.eye(3)).T)
    posed = points @ np.array(shoe.to_matrix()).T
    ball = Vector(posed[self.ball].mean(0))
    span = Vector(posed[self.tip].mean(0)) - ball
    return ball, span, float(posed[:, 2].min())


@lru_cache(None)
def sole(side):
  return Rubber(side)


def solve(hip, ankle, side, flare):
  upper, lower = link('Thigh' + side).length, link('Shin' + side).length
  line = ankle - hip
  length = line.length
  if length >= upper + lower - .0005:
    raise ValueError(f'{side} ankle beyond reach by {(length - upper - lower) * 1000:.2f} mm')
  axis = line.normalized()
  guide = FORWARD + LEFT * (handed(side) * flare)
  pole = (guide - axis * guide.dot(axis)).normalized()
  mid = (length ** 2 + upper ** 2 - lower ** 2) / (2 * length)
  return hip + axis * mid + pole * sqrt(max(0., upper ** 2 - mid ** 2))


def plant(side, hip, x, forward, pitch, flex, yaw, roll, lift=0.):
  shoe, toe = turn(pitch, 0, yaw), turn(flex)
  rubber = sole(side)
  ball, span, bottom = rubber.contact(shoe, toe)
  # As the heel rises transfer pressure onto the tip. Its forward position
  # at the transfer is the anchor for the remaining roll.
  ankle = position(x, forward, lift + .0007 - bottom) - Vector((ball.x, ball.y, 0))
  if roll:
    _, flat, _ = rubber.contact(turn(17., 0, yaw), turn(-16.4))
    ankle += Vector((flat.x - span.x, flat.y - span.y, 0)) * roll
  knee = solve(hip, ankle, side, .049)
  return knee, ankle, shoe, toe


def stance(gait, side, hip, t):
  u = t / gait.support
  d = handed(side)
  gain = .74 + gait.effort * .26
  if t < 0.:
    # The last FK breakdowns follow the sole down to the incoming tangent.
    # Match horizontal speed at impact, and lose vertical speed as the
    # ball takes weight. Do not extend a straight leg to catch the ground.
    reach = .155 + .012 * gait.effort
    sweep = reach * (1. - exp(t * gait.metres / reach))
    lift = (.056 + .045 * gait.effort) * (-t / .11) ** 1.16
    turn_in = blend(-t, 0., .102)
    return plant(side, hip, d * gait.width, gait.lead + sweep, (11 - 17 * turn_in) * gain,
                 (-9.8 + 8 * turn_in) * gain, d * 2.6, 0., lift)
  pitch, flex = spline(ROLL, u)
  return plant(side, hip, d * gait.width, gait.lead - t * gait.metres,
               pitch * gain, flex * gain, d * 2.6, blend(u, .70, .83))


def angles(hip, knee, ankle, shoe, toe, side):
  def incl(v):
    return degrees(atan2(-v.y, -v.z))
  def spread(v):
    return degrees(asin(v.normalized().x)) * handed(side)
  return [incl(knee - hip), incl(ankle - knee), degrees(shoe.to_euler().x),
          degrees(toe.to_euler().x), spread(knee - hip), spread(ankle - knee)]


def free_chart(gait, side, edge, spent=False):
  """Continue the angular velocities on either side of the two pinned poses."""
  rate = .79 / (1. - gait.support)
  keys = [(.21 + rate * q, *edge(gait.support + q)) for q in (-.003, 0.)]
  power = gait.effort if not spent else -.12
  for easy, fast in zip(EASY, FAST):
    row = [a + (b - a) * power for a, b in zip(easy, fast)]
    u = row[0]
    if side == 'R':
      row[1] += 1.2 * blend(u, .3, .54) * (1 - blend(u, .7, .9))
      row[4] -= .8
    keys.append(free_key(row))
  return keys + [[1 + rate * q, *edge(q)] for q in (-.11, -.074, -.042, -.021, -.009, -.003, 0., .003)]


def free_key(row):
  # Specify both outward angles at the IK/FK boundary to preserve the knee pole.
  return [*row[:-1], row[-1] + 1.2, row[-1] - 1.]


def swing(side, hip, chart, u):
  a, b, pitch, flex, thigh, shin = spline(chart, u)
  d = handed(side)
  knee = hip + ray(d, a, thigh) * link('Thigh' + side).length
  ankle = knee + ray(d, b, shin) * link('Shin' + side).length
  foot = turn(pitch, 0, d * (2.6 + 2. * blend(u, .24, .39) * (1 - blend(u, .64, .9))))
  return knee, ankle, foot, turn(flex)


def draw_leg(pose, side, hip, knee, ankle, shoe, toe):
  axis = turn(0, 0, handed(side) * 2.) @ LEFT
  upper = orient('Thigh' + side, knee - hip, axis, LEFT)
  lower = orient('Shin' + side, ankle - knee, axis, LEFT)
  pose.joint('Thigh', side, pose.rot['Pelvis'].conjugated() @ upper, 4)
  pose.joint('Shin', side, upper.conjugated() @ lower, 6)
  pose.joint('Foot', side, lower.conjugated() @ shoe, 3)
  pose.rot['Toe' + side] = toe
  # Keep the back of the knee round as the hamstrings meet the calf.
  fold = blend(degrees((knee - hip).angle(ankle - knee)), 72., 128.)
  for i, w in enumerate((.22, .72, 1., .72, .22), 1):
    name = f'Shin{i}{side}'
    pose.loc[name] = pose.rot[name] @ FORWARD * (-.004 * fold * w)
