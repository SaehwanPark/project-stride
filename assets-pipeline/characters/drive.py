"""Author an athlete cycle from hand-blocked poses measured in cm and degrees."""

from math import cos, pi, sin, sqrt

from model import blender
from press import lengths, read, rocker, row, support
from rig import SIDES, delta, new_action


def cycle(keys, t, period):
  # Falling and rising tangents must also agree across the wrap.
  before = [(k[0] - period, *k[1:]) for k in keys[-2:]]
  after = [(k[0] + period, *k[1:]) for k in keys[:2]]
  return read(before + keys + after, t % period)


def core(keys, t):
  h, z, tilt, pitch, look, shrug = cycle(keys.lift, t, 36)
  turn = keys.turn + [(k + 36, -a, -b, -c, -d) for k, a, b, c, d in keys.turn]
  twist, yaw, roll, glance = cycle(turn, t, 72)
  return h, z, tilt, twist, pitch, roll, yaw, look, glance, shrug


def planted(keys, f):
  # The toe hinge is 2.4 cm ahead of the median ball pad.
  stride = keys.stride
  release = min(0.16, 84 / stride) * 72
  (pitch,) = read(keys.push, f / release)
  mark = 11 + stride * (release * 0.5 - f) / 72
  return support(mark + 2.4, pitch)


def swing(keys, f):
  release = min(0.16, 84 / keys.stride) * 72
  if f <= release:
    return planted(keys, f)
  first = [(k, *planted(keys, k)) for k in (release - 0.9, release)]
  last = [(k + 72, *planted(keys, k)) for k in (0, 1)]
  y, z, pitch, fold = read(first + keys.flight + last, f)
  return max(y, rocker(pitch, fold)[0]), z, pitch, fold


def limb(keys, hip, h, z, d, f, reach_limit):
  # Keep a soft knee while the ankle changes direction ahead of landing.
  y, reach, pitch, fold = swing(keys, f)
  offset = hip @ blender((8.3 * d, 0, 0))
  span = reach - z + offset.y * 100
  dy = sqrt(reach_limit**2 - span**2)
  y = max(y, h + offset.z * 100 - dy)
  return (y, reach, pitch, fold), cycle(keys.hand, f, 72)


def breeze(t):
  u = t * pi / 36
  return {
    "Tail0": (4 + 4 * sin(2 * u - 0.3), -18 - 4 * cos(u), 6),
    "Tail1": (-10 + 6 * sin(2 * u - 1.3), -14, 0),
    "Tail2": (-7 + 5 * sin(2 * u - 2.7), -2, 0),
    "Tail3": (-7 + 5 * sin(2 * u - 3.3), 14, 0),
    "BowL": (-3 + 10 * sin(2 * u), -19, 0),
    "BowR": (-6 + 9 * cos(2 * u), 20, 0),
  }


def race(rig, name, keys):
  action = new_action(rig, name, 144, 60)
  reach_limit = sum(lengths(rig)) - 0.58
  # The loaded side changes at 36. Mirror the travel and the opposed
  # shoulder/forearm beats without changing either support window.
  carry = keys.carry + [(k + 36, -x, -y, -a, -b, -c) for k, x, y, a, b, c in keys.carry]
  for i in range(145):
    t = i / 2
    trunk = core(keys, t)
    h, z, tilt, twist, _, roll, *_ = trunk
    hip = delta((tilt, twist, -roll * 0.29))
    limbs = [
      limb(keys, hip, h, z, d, (t + j * 36) % 72, reach_limit) for j, (_, d) in enumerate(SIDES)
    ]
    row(rig, 1 + i, trunk, limbs, breeze(t), cycle(carry, t, 72))
  return action
