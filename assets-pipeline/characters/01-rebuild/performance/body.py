"""The ribs move against the hips. The collar, elbow and palm turn in sequence."""
from math import cos, pi, radians, sin

from mathutils import Quaternion, Vector

from chart import ARM, CORE, STRAIGHT_CORE, STRAIGHT_ARM, RACE_ARM, RACE_CORE
from space import IDENTITY, FORWARD, blend, link, origin, orient, plane, position, ray, spline, turn
from support import handed

def mirrored(core):
  return core + [
    (t + .5, -x, f, z, pp, -pr, -py, cp, -cr, -cy, hp, -hr, -hy)
    for t, x, f, z, pp, pr, py, cp, cr, cy, hp, hr, hy in core
  ]


BOTH = mirrored(CORE)
FLYING = mirrored(STRAIGHT_CORE)
RACING = mirrored(RACE_CORE)


def spine(t, gait, name, launch=0.):
  if name in ('Straight', 'Race'):
    x, f, z, pp, pr, py, cp, cr, cy, hp, hr, hy = spline(RACING if name == 'Race' else FLYING, t, True)
    return (position(x, f, z) * .001, turn(pp, pr, py), turn(gait.pitch + cp, cr, cy),
            turn(6 + hp, hr, hy))
  x, f, z, pp, pr, py, cp, cr, cy, hp, hr, hy = spline(BOTH, t, True)
  spent = name == 'Tired'
  push = name in ('Release', 'Last')
  lean = {'CornerL': 14., 'CornerR': -14.}.get(name, 0.)
  busy = {'PassL': 1., 'PassR': -1.}.get(name, 0.)
  low = 1. if name == 'Tuck' else 0.
  effort = gait.effort * (.25 if spent else 1.)
  scale = (.58 + .42 * effort) * (.68 if spent else 1.)
  pitch = gait.pitch + 5 * low + 3.8 * push + 2 * busy ** 2 + 7 * spent
  # Local +X is her left. Positive yaw turns the -Y facing axis
  # towards +X. Do not mirror the rival's lane in the front shot.
  gaze = busy * 15.
  bounce = .61 if spent else 1.
  height = 865 + (z - 865) * bounce - 17 * low - 5 * push - 26 * spent - launch * 36
  # Carry the belt into the push. Oppose the thorax with the pelvis,
  # keeping the head in course space rather than adding both turns.
  drive = 0. if spent or name == 'Brake' else effort
  pp += 2.3 * drive
  py *= 1 + .08 * drive
  cy *= 1 + .11 * drive
  forward = f * scale + 5 * drive + 8 * low + 6 * push + launch * 41
  height += 5.5 * (1 - effort) - .46 * abs(lean)
  # Keep some knee flexion as the heel reaches its highest point.
  height -= 5 * drive * blend(t % .5, .07, .174) * (1 - blend(t % .5, .174, .31))
  sway = .91 * x + 1.3 * lean
  if busy:
    # Gather as the opposite sprinter draws level. Keep the planted
    # shoe at the same station. Do not fake progress with a longer reach.
    s = t % .5
    receive = blend(s, 0., .089) * (1 - blend(s, .089, .214))
    lift = blend(s, .069, .208) * (1 - blend(s, .208, .43))
    height -= 5 + 10 * receive
    pp += 1.4 * receive
    pr += 1.2 * busy * lift
    py *= 1.11
    cy *= 1.12
    pitch += 2.7 * receive - 1.4 * lift
    hp -= .62 * lift
  if name == 'Brake':
    # Decelerate over the bent supporting knee. Let the belt keep
    # travelling as the chest opens, then skim a lower flight arc.
    s = t % .5
    catch = blend(s, 0., .081) * (1 - blend(s, .081, .223))
    rise = blend(s, .087, .25) * (1 - blend(s, .28, .5))
    height -= 5 + 18 * catch + 14 * rise
    forward -= 8 + 9 * catch
    pp -= 2.6 + 1.8 * catch
    pitch = 12.8 + 3.7 * catch - 2.8 * rise
    hp += 1.4 * catch - 2.5 * rise
    scale *= .74
  root = position(sway, forward, height) * .001
  pelvis = turn(pp + 3 * low + 4 * launch, pr * scale + .44 * lean, py * scale)
  ribs = turn(pitch + cp * scale + 19 * launch, cr * scale + lean, cy * scale + .21 * gaze)
  head = turn(3 + 5.7 * effort + hp + low + 1.4 * push + 12 * spent + 5 * launch,
              hr + .55 * lean - 2 * busy, hy * scale + gaze)
  return root, pelvis, ribs, head


def trunk(pose, root, pelvis, ribs, head):
  pose.loc['Pelvis'] = root - origin('Pelvis')
  pose.rot['Pelvis'] = pelvis
  pose.rot['Rib'] = pelvis.conjugated() @ ribs
  pose.rot['Head'] = ribs.conjugated() @ head


def fingers(pose, side, grip, delay):
  d = handed(side)
  # A loose fist. Flex the little finger first. Leave air beside the thumb.
  for j, digit in enumerate(('Index', 'Middle', 'Ring', 'Little')):
    q = min(1., max(0., grip + delay * (j - 1.5)))
    bends = (16 + 6 * j + 34 * q, 22 + 5 * j + 29 * q, 9 + 3 * j + 21 * q)
    for k, bend in enumerate(bends):
      axis = Vector((.18, d, .08 * d)).normalized()
      spread = (3.2 - 2 * j) * (1 - q) if not k else 0.
      pose.rot[f'{digit}{k}{side}'] = Quaternion(axis, radians(bend)) @ turn(spread)
  for k, (a, b) in enumerate(((4 + 2 * grip, 18 + 11 * grip), (-7, 4), (24, -12 - 15 * grip))):
    pose.rot[f'Thumb{k}{side}'] = turn(a, d * b)


def sleeve(pose, side, collar):
  # The sleeve is sewn at the clavicle and cuff. Its eight skin rings
  # have independent centres, so a single upper-arm turn would tear the seam.
  pivot = origin('Upper' + side)
  drift = collar @ link('Collar' + side) - link('Collar' + side)
  relative = collar @ pose.rot['Upper' + side]
  for i in range(1, 9):
    name = f'Gather{i:02}{side}'
    u = i / 9.
    q = IDENTITY.slerp(relative, u)
    offset = origin(name) - pivot
    pose.rot[name] = q
    end = relative @ offset + drift
    arc = (q @ offset + drift * u).lerp(offset.lerp(end, u), .25)
    pose.loc[name] = arc - offset
  raised = (relative @ link('Upper' + side).normalized()).z
  pose.control('Lining' + side, blend(raised, -.97, -.55))


def arm(pose, side, values):
  d = handed(side)
  a, b, outward, inward, lift, reach, flex, pronate, grip, delay = values
  collar = turn(0, -d * lift, -d * reach)
  pose.rot['Collar' + side] = collar
  # The elbows guide the wrists around the wrap. The pouch on the right
  # and the chain on the left project farther than the waist. At the
  # cheek and behind the back the arm is free to narrow again.
  guard = (1 - blend(b, 34., 91.)) * blend(b, -43., 12.)
  outward += guard * (9.5 if d > 0 else 8.)
  inward += guard * (10.5 if d > 0 else 9.)
  u, v = ray(d, a, outward), ray(d, b, inward)
  upper = orient('Upper' + side, u, v, FORWARD)
  lower = orient('Fore' + side, v, -u, FORWARD)
  ribs = pose.rot['Pelvis'] @ pose.rot['Rib']
  pose.joint('Upper', side, (ribs @ collar).conjugated() @ upper, 4)
  pose.joint('Fore', side, upper.conjugated() @ lower, 5)
  radius = Quaternion(link('Fore' + side).normalized(), radians(d * pronate * .72))
  pose.rot['Radius' + side] = radius
  pose.rot['Cuff' + side] = Quaternion(link('Fore' + side).normalized(),
                                     radians(d * pronate * .60 + (21 if d < 0 else 0)))
  palm = plane(link('Hand' + side), origin('Index0' + side) - origin('Little0' + side))
  hand = Quaternion(v, radians(d * pronate)) @ plane(ray(d, b + flex, inward), -u)
  pose.joint('Hand', side, lower.conjugated() @ hand @ palm.conjugated(), 3, radius)
  fingers(pose, side, grip, delay)
  sleeve(pose, side, collar)


def stroke(t, side, gait, name, launch=0.):
  d = handed(side)
  u = t - (.009 if d < 0 else 0)
  drawing = {'Straight': STRAIGHT_ARM, 'Race': RACE_ARM}.get(name, ARM)
  a, b, out, inside, lift, reach, flex, pronate, grip = spline(drawing, u, True)
  spent = name == 'Tired'
  effort = gait.effort
  attack = 1 if name in ('Last', 'Release') else 0
  scale = (.59 + .41 * effort + .034 * attack + .15 * launch)
  if name in ('PassL', 'PassR'):
    peer = side == name[-1]
    # The near arm stays narrow on the way up. The far elbow opens
    # behind, leaving the other runner in view without an arm crossing.
    scale += .067 if peer else .097
    rear = blend(-a, 22., 76.)
    out += (1.5 if peer else 4.) * rear
    inside -= (1.8 if peer else .5) * blend(b, 96., 145.)
    lift += 1.8 * rear
    reach -= 1.6 * rear
    grip += .08 * blend(b, 80., 144.)
  if name == 'Brake':
    # Keep driving alternate elbows while the fingers uncoil. The hands
    # stay beside the ribs as the lower leg stops kicking up as far.
    a, b = -13 + .70 * (a + 16), 54 + .64 * (b - 62)
    out += 3.
    inside += 2.
    lift -= 4.6
    grip *= .21
    flex += 6.5
  elif spent:
    # Still running. Let the hand fall below the ribs on the return,
    # preserving a flexed elbow and forward drive on the opposite arm.
    a, b = -17 + .58 * (a + 16), 66 + .52 * (b - 62)
    grip *= .51
  else:
    a = -16 + (a + 16) * scale - 7 * launch
    b = 62 + (b - 62) * scale - 4 * launch
  # Leave lateral clearance at the pouch without pushing both elbows out.
  near = blend(abs(a + 49), 48., 12.)
  out += near * (5 if d > 0 else 7) + 1.6 * spent + launch * 2.3
  inside += near * 5 + 1.7 * spent + launch * 3.5
  last = spline(drawing, u - .045, True)[-1]
  return (a, b, out, inside, lift * scale - 4 * spent, reach * scale, flex,
          pronate, grip, .46 * (grip - last * (.51 if spent else 1.)))


def skirt(pose, phase, angles, effort):
  left, right = (blend(a, 40, 81) for a in angles)
  pose.control('SeatL', left)
  pose.control('SeatR', right)
  lift = max(left, right)
  pose.rot['Yoke'] = turn(-2 * lift, -2.4 * (left - right))
  pose.loc['Yoke'] = Vector((0, 0, .012 * lift))
  for i in range(32):
    a = i * pi / 16
    front, side = cos(a), sin(a)
    breeze = 4 + (12 + 5 * sin(2 * pi * (phase - .13) + a)) * effort
    follow = max(
      blend(angle, 8., 82.) * max(0., .87 * front + d * .49 * side) ** 2
      for d, angle in zip((1, -1), angles)
    )
    spread = 46 * follow + (1 - front) * breeze * .54 + 2
    axis = Vector((-front, -side, 0))
    pose.rot[f'Fold{i + 1:02}'] = Quaternion(axis, radians(spread))
    pose.rot[f'Edge{i + 1:02}'] = Quaternion(axis, radians(6 * follow + .22 * breeze))
