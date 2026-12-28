"""Compose whole-body poses before baking any engine tracks."""
from functools import lru_cache
from math import atan2, degrees

from body import arm, skirt, spine, stroke, trunk
from chart import GROUPS
from space import Pose, blend, origin
from support import stance, angles, free_chart, swing, draw_leg


def chart_time(t, gait):
  # Preserve contact and toe-off when a drawing has a longer stance.
  u = t % .5
  if u < gait.support:
    return t - u + .21 * u / gait.support
  return t - u + .21 + .29 * (u - gait.support) / (.5 - gait.support)


def socket(side, root, pelvis):
  return root + pelvis @ (origin('Thigh' + side) - origin('Pelvis'))


@lru_cache(None)
def recovery(name, side, launch=0.):
  gait = GROUPS[name]

  def edge(t):
    u = chart_time(t + (.5 if side == 'R' else 0), gait)
    root, pelvis, _, _ = spine(u, gait, name, launch)
    hip = socket(side, root, pelvis)
    return angles(hip, *stance(gait, side, hip, t), side)

  chart = free_chart(gait, side, edge, name == 'Tired')
  if name in ('PassL', 'PassR'):
    for row in chart[2:-2]:
      # Recover under the hip. Drive the knee rather than sending a
      # straight shin in front. Rejoin the original sweep before landing.
      u = row[0]
      fold = blend(u, .28, .41) * (1 - blend(u, .46, .56))
      drive = blend(u, .47, .65) * (1 - blend(u, .72, .88))
      row[1] += (4.8 if side == name[-1] else 6.1) * drive
      row[2] -= 3.4 * fold + 2.3 * drive
      row[3] += 2.7 * fold
  if name == 'Brake':
    for row in chart[2:-2]:
      u = row[0]
      fold = blend(u, .26, .43) * (1 - blend(u, .49, .61))
      lower = blend(u, .5, .69) * (1 - blend(u, .76, .94))
      row[1] -= 11 * lower
      row[2] += 9 * fold - 6 * lower
      row[3] -= 6 * fold
  if launch:
    for row in chart[2:-2]:
      gather = blend(row[0], .80, .965) * launch
      row[1] += 11 * gather
      row[2] -= 10 * gather
  return chart


def dress(pose, t, hips, effort):
  lift = []
  for side in 'LR':
    v = pose.rot['Pelvis'].conjugated() @ hips[side]
    lift.append(degrees(atan2(-v.y, -v.z)))
  skirt(pose, t, lift, effort)
  return pose


def run(name, t, launch=0.):
  gait = GROUPS[name]
  pose = Pose()
  u = chart_time(t, gait)
  root, pelvis, ribs, head = spine(u, gait, name, launch)
  trunk(pose, root, pelvis, ribs, head)
  hips = {}
  for side, dt in [('L', 0.), ('R', .5)]:
    p = (t + dt) % 1.
    hip = socket(side, root, pelvis)
    if p <= gait.support:
      leg = stance(gait, side, hip, p)
    else:
      leg = swing(side, hip, recovery(name, side, launch), (u + dt) % 1.)
    draw_leg(pose, side, hip, *leg)
    hips[side] = leg[0] - hip
    arm(pose, side, stroke(u + dt, side, gait, name, launch))
  return dress(pose, u, hips, gait.effort)
