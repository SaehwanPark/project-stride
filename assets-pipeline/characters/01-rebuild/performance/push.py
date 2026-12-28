"""Standing start. The right foot is back at the signal. First rising step to the right."""
from functools import lru_cache

from chart import PISTON
from body import arm, spine, stroke, trunk
from sequence import dress, run, socket
from space import Pose, blend, link, origin, position, spline, turn
from support import angles, draw_leg, free_key, plant, swing

FIRST = .475
PUSH = .397
BACK = .104
STRIKE = .5

# Seconds, lateral & forward displacement, height, pitch / roll / yaw of
# the pelvis, ribs & head. The torso stays low after the first toe-off.
START = [
  (0.,    8, 127, 646, 8.6, -1.6, -15.5, 49.5, 2.5, 19.7, 11.4, 1.,  .8),
  (.064,  8, 148, 665, 9.3, -1.3, -14.2, 48.2, 2.8, 18.2, 11.7, .9,  .6),
  (.124, 12, 179, 703, 11., -2.2, -11.0, 45.0, 2.7, 15.6, 11.3, .6,  .4),
  (.197, 16, 191, 738, 12., -2.8,  -6.0, 43.0,  .4,  9.3, 10.6, .1,   0),
  (.255, 18, 187, 755, 12., -2.7,   1.0, 42.2, -2.,  1.6, 10.4, -.4,-.6),
  (.333, 13, 158, 789, 11.,  -.4,   6.0, 38.8, -4., -7.3, 10.2, -.6,-1.1),
  (PUSH,  1, 117, 830, 10.,   .8,   8.5, 35.3, -3.,-10.1,  9.5,  .3,-1.3),
  (.427, -5, 102, 845, 10.,  1.1,   7.4, 34.3, -2., -9.3,  9.1,  .6,-1.1),
]

# Right knee comes through first from the long split. Keep the shank
# tucked behind it until the trunk has passed the first supporting foot.
RIGHT = [
  (.138, 26, -82, 67, -18, 4),
  (.182, 43, -82, 69,  -6, 4),
  (.249, 66, -66, 55,  -2, 3),
  (.313, 76, -43, 40,   0, 2),
  (.364, 71, -24, 21,   0, 1),
  (.412, 59,  -9,  9,  -3, 1),
  (.446, 48,  -5,  6,  -4, 1),
]
LEFT = [
  (.414, -24, -57, 66, -25, 2),
  (.441, -17, -76, 81,  -9, 3),
  (.46, -3, -90, 90, -3, 3)
]


def body_at(t):
  x, f, z, *axes = spline(START, t)
  root = position(x, f, z) * .001
  pelvis, ribs, head = [turn(*axes[i:i + 3]) for i in (0, 3, 6)]
  w = blend(t, .406, FIRST)
  a, b, c, d = spine(.5, PISTON, 'Piston', 1.)
  return root.lerp(a, w), pelvis.slerp(b, w), ribs.slerp(c, w), head.slerp(d, w)


def planted(side, t, hip):
  distance = .5 * 8.55 * t ** 2
  if side == 'R':
    return plant(side, hip, -.11, -.16 - distance, 34 + 19 * blend(t, 0, BACK),
                 -25 - 13 * blend(t, 0, BACK), -4.2, blend(t, .03, .07))
  a, b = spline([(0, 7, -5.25), (.125, 3, -2.5), (.212, 5, -4.4),
                 (.29, 14, -13), (.354, 32, -26), (PUSH, 52, -38)], t)
  return plant(side, hip, .11, .366 - distance, a, b, 4.2, blend(t, .31, .35))


@lru_cache(None)
def flight(side):
  end = BACK if side == 'R' else PUSH
  rows = []
  for t in (end - .008, end):
    hip = socket(side, *body_at(t)[:2])
    rows.append((t, *angles(hip, *planted(side, t, hip), side)))
  rows.extend(free_key(row) for row in (RIGHT if side == 'R' else LEFT))
  for dt in (0, .006):
    p = running_start(FIRST + dt)
    q = p.rot['Pelvis'] @ p.rot['Thigh' + side]
    knee = q @ link('Thigh' + side)
    q = q @ p.rot['Shin' + side]
    ankle = knee + q @ link('Shin' + side)
    rows.append((FIRST + dt, *angles(knee * 0, knee, ankle, q @ p.rot['Foot' + side],
                                      p.rot['Toe' + side], side)))
  return rows


def running_start(t):
  phase = STRIKE + PISTON.hz * (t - FIRST)
  return run('Piston', phase, 1 - blend(t, FIRST, 1.30))


def push(t):
  if t >= FIRST:
    return running_start(t)
  root, pelvis, ribs, head = body_at(t)
  pose = Pose()
  trunk(pose, root, pelvis, ribs, head)
  hips = {}
  arc = spline([(0., -.094), (.109, -.04), (.222, .068), (.308, .188),
                (.39, .34), (FIRST, .5)], t)[0]
  for side, dt, end in [('L', 0., PUSH), ('R', .5, BACK)]:
    hip = socket(side, root, pelvis)
    leg = planted(side, t, hip) if t <= end else swing(side, hip, flight(side), t)
    draw_leg(pose, side, hip, *leg)
    hips[side] = leg[0] - hip
    arm(pose, side, stroke(arc + dt, side, PISTON, 'Piston', 1.))
  return dress(pose, arc, hips, PISTON.effort)
