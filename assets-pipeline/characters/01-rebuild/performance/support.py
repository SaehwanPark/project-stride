"""Place the shoe by the tread's own skin, then solve the two fixed-length links."""
from functools import lru_cache
from math import asin, atan2, degrees, exp, sqrt

import bpy
import numpy as np
from mathutils import Vector

from chart import FAST, EASY, ROLL, STRAIGHT_ROLL, STRAIGHT_FREE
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


@lru_cache(None)
def handoff(side):
  # Survey the worn tread near the middle of the load transfer. Neither
  # the flat bind span nor a target moving with the free toe is an anchor.
  pitch, flex = spline(STRAIGHT_ROLL, .76)
  return sole(side).contact(turn(pitch, 0, 2.6 * handed(side)), turn(flex))[1]


def plant(side, hip, x, forward, pitch, flex, yaw, roll, lift=0., transfer=None):
  shoe, toe = turn(pitch, 0, yaw), turn(flex)
  rubber = sole(side)
  ball, span, bottom = rubber.contact(shoe, toe)
  # As the heel rises transfer pressure onto the tip. Its forward position
  # at the transfer is the anchor for the remaining roll.
  ankle = position(x, forward, lift + .0007 - bottom) - Vector((ball.x, ball.y, 0))
  if roll:
    if transfer is None:
      _, transfer, _ = rubber.contact(turn(17., 0, yaw), turn(-16.4))
    ankle += Vector((transfer.x - span.x, transfer.y - span.y, 0)) * roll
  knee = solve(hip, ankle, side, .049)
  return knee, ankle, shoe, toe


def stance(gait, side, hip, t):
  u = t / gait.support
  d = handed(side)
  gain = .74 + gait.effort * .26
  straight = gait.name in ('Straight', 'Race')
  if t < 0.:
    # The last FK breakdowns follow the sole down to the incoming tangent.
    # Match horizontal speed at impact, and lose vertical speed as the
    # ball takes weight. Do not extend a straight leg to catch the ground.
    reach = .155 + .012 * gait.effort
    sweep = reach * (1. - exp(t * gait.metres / reach))
    lift = (.056 + .045 * gait.effort) * (-t / .11) ** 1.16
    turn_in = blend(-t, 0., .102)
    if straight:
      # Integrate a smooth change in ground speed over the last 20 ms:
      # at first the foot travels with the hip, then meets the road at rest.
      window = .046
      q = min(1., -t / window)
      sweep = gait.metres * window * (q - q ** 3 + .5 * q ** 4)
      # Lift the ankle through the longer backsweep to keep the knee soft.
      tuck = .019 * blend(-t, 0., .021) * (1. - blend(-t, .031, .074))
      if gait.name == 'Race':
        # Spend 33 ms lowering the foot into contact.
        # Integral of (1-q)^3 (1+3q) gives zero acceleration at both ends.
        window = .076
        q = min(1., -t / window)
        sweep = gait.metres * window * (q - 2*q**3 + 2*q**4 - .6*q**5)
        tuck = .031 * blend(-t, 0., .033) * (1. - blend(-t, .040, .094))
      height = lift * 1.32 + .011 * blend(-t, 0., .042) + tuck
      return plant(side, hip, d * gait.width, gait.lead + sweep, 9 - 14 * turn_in,
                   -8.1 + 7 * turn_in, d * 2.6, 0., height)
    return plant(side, hip, d * gait.width, gait.lead + sweep, (11 - 17 * turn_in) * gain,
                 (-9.8 + 8 * turn_in) * gain, d * 2.6, 0., lift)
  pitch, flex = spline(STRAIGHT_ROLL if straight else ROLL, u)
  return plant(side, hip, d * gait.width, gait.lead - t * gait.metres,
               pitch * gain, flex * gain, d * 2.6, blend(u, .70, .83),
               transfer=handoff(side) if straight else None)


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
  free = STRAIGHT_FREE if gait.name in ('Straight', 'Race') else FAST
  for easy, fast in zip(EASY, free, strict=True):
    row = [a + (b - a) * power for a, b in zip(easy, fast)]
    u = row[0]
    if side == 'R':
      row[1] += 1.2 * blend(u, .3, .54) * (1 - blend(u, .7, .9))
      row[4] -= .8
    keys.append(free_key(row))
  approach = (-.11, -.074, -.042, -.021, -.009, -.003, 0., .003)
  if gait.name in ('Straight', 'Race'):
    approach = (-.11, -.074, -.046, -.034, -.023, -.015, -.009, -.003, 0., .003)
  if gait.name == 'Race':
    approach = (-.11, -.091, -.076, -.061, -.046, -.034, -.023, -.015, -.009, -.003, 0., .003)
  return keys + [[1 + rate * q, *edge(q)] for q in approach]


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
