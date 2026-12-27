"""Common blocking rig. Input heights, travel and pitch use cm and degrees."""

from math import acos, atan2, cos, degrees, hypot, radians, sin, sqrt

import bpy
from flex import DIVISIONS
from mathutils import Quaternion
from model import blender, mix, smooth
from rig import SIDES, delta, key_pose, new_action


def read(keys, t):
  # Clamped cardinal Hermite. Avoid a rebound on a held key.
  if t <= keys[0][0]:
    return keys[0][1:]
  if t >= keys[-1][0]:
    return keys[-1][1:]
  for i, (a, b) in enumerate(zip(keys, keys[1:])):
    if not a[0] <= t < b[0]:
      continue
    p = keys[max(0, i - 1)]
    n = keys[min(i + 2, len(keys) - 1)]
    length = b[0] - a[0]
    v = (t - a[0]) / length
    result = []
    for j in range(1, len(b)):
      ab = b[j] - a[j]
      m = (b[j] - p[j]) * length / (b[0] - p[0]) if ab * (a[j] - p[j]) > 0 else 0
      k = (n[j] - a[j]) * length / (n[0] - a[0]) if ab * (n[j] - b[j]) > 0 else 0
      m = max(-abs(ab) * 2, min(abs(ab) * 2, m))
      k = max(-abs(ab) * 2, min(abs(ab) * 2, k))
      result.append(a[j] + ab * v * v * (3 - 2 * v) + v * (v - 1) * ((v - 1) * m + v * k))
    return result


def rocker(pitch, flex):
  # Ball of the foot under the toe pivot, then the curved forefoot.
  a, b = radians(pitch), radians(pitch + flex)
  h = 4.5 * cos(a) + 13 * sin(a)
  z = 13 * cos(a) - 4.5 * sin(a)
  ground = max(8 * cos(a) + 12.9 * sin(a), 8 * cos(a) - 5.17 * sin(a))
  for zz, yy in [(0, 0), (1.5, 0.17), (3.3, 0.79), (5.2, 1.49), (6.4, 2.24)]:
    ground = max(ground, h + zz * sin(b) + (3.5 - yy) * cos(b))
  return ground + 0.18, z - 3.5 * sin(b)


def support(mark, pitch):
  fold = -0.91 * pitch
  y, z = rocker(pitch, fold)
  return y, mark - z, pitch, fold


def lengths(rig):
  # Read actual rest joints, not a scale applied over a finished stride.
  bones = rig.data.bones
  return tuple(round(bones[name].length * 100, 4) for name in ("ThighL", "ShinL"))


def leg(hip, h, z, d, target, thigh, shin, across):
  y, reach, pitch, fold = target
  offset = hip @ blender((8.3 * d, 0, 0))
  length = h + 100 * offset.z - y
  span = reach - z + 100 * offset.y
  # Keep the ankle on its original rail while weight crosses over the
  # planted shoe. Tilt the whole flexion plane, then undo it at the foot.
  lateral = d * 8.3 - offset.x * 100 - across
  bank = delta((0, 0, degrees(atan2(lateral, length))))
  length = hypot(length, lateral)
  distance = hypot(span, length)
  reach = thigh + shin - 0.01
  if distance > reach:
    if distance > reach + 0.21:
      raise ValueError(f"Unreachable blocking key {target} at {distance:.2f}cm")
    span = (1 if span > 0 else -1) * sqrt(max(0.01, reach**2 - length**2))
    distance = hypot(span, length)
  a = -degrees(
    atan2(span, length)
    + acos(min(1.0, (distance * distance + thigh**2 - shin**2) / (2 * distance * thigh)))
  )
  b = degrees(acos(max(-1.0, (distance * distance - thigh**2 - shin**2) / (2 * thigh * shin))))
  return (
    hip.inverted() @ bank @ delta((a, 0, 0)),
    delta((b, 0, 0)),
    delta((-b - a, 0, 0)) @ bank.inverted() @ delta((pitch, 0, 0)),
    delta((fold, 0, 0)),
  )


def arm(rib, d, pose, shrug, brace, collar, elbow, wrist):
  # The hand can swing back towards the body while the elbow stays wide.
  a, b, clear, bend, inward = (*pose, 0) if len(pose) == 4 else pose
  b += d * elbow
  bend += d * wrist
  shoulder = delta(
    (d * collar, (a - 13) * 0.072 * d + 0.57 * collar, (shrug - 0.05 * a) * d + 0.41 * collar)
  )
  upper = delta((0, -clear * 0.68 * d, clear * d)) @ delta((a, 0, 0))
  # Open the forearm path as the hand passes the high knee on the grid.
  turn = brace * smooth(107, 78, abs(b)) * smooth(61, 28, abs(a))
  lower = delta((0, (-14 + 13.2 * turn) * d, (-4 + 9.1 * turn - inward) * d)) @ delta((b, 0, 0))
  return (
    shoulder,
    shoulder.inverted() @ rib.inverted() @ upper,
    upper.inverted() @ lower,
    delta((bend, -3 * d, d * 2)),
  )


def row(rig, frame, core, limbs, plume, carry, brace=0):
  h, z, tilt, twist, pitch, roll, yaw, look, glance, shrug = core
  # Centimetres across, then relative rotation in degrees. The collar
  # can reverse before the forearm, with a smaller counterturn at the wrist.
  across, recoil, collar, elbow, wrist = carry
  yaw += recoil
  hip = delta((tilt, twist, -roll * 0.29))
  spine = delta((mix(tilt, pitch, 0.57), mix(twist, yaw, 0.53), roll * 0.45))
  rib = delta((pitch, yaw, roll))
  neck = delta((mix(look, pitch, 0.628), mix(glance, yaw, 0.59), roll * 0.87))
  head = delta((look, glance, roll * 0.33))
  rot = {
    "Pelvis": hip,
    "Spine": hip.inverted() @ spine,
    "Rib": spine.inverted() @ rib,
    "Neck": rib.inverted() @ neck,
    "Head": neck.inverted() @ head,
  }
  if rig.get("bob"):
    plume = {k: tuple(0.19 * a for a in angles) for k, angles in plume.items()}
  rot.update(plume)
  for (s, d), (foot, hand) in zip(SIDES, limbs):
    leg_rot = leg(hip, h, z, d, foot, *lengths(rig), across)
    arm_rot = arm(rib, d, hand, shrug, brace, collar, elbow, wrist)
    for name, q in zip(
      ["Thigh", "Shin", "Foot", "Toe", "Clavicle", "Arm", "Forearm", "Hand"], leg_rot + arm_rot
    ):
      rot[name + s] = q
      if name in DIVISIONS:
        for i in range(1, DIVISIONS[name]):
          rot[name + str(i) + s] = Quaternion().slerp(q, i / DIVISIONS[name])
  rest = round(rig.data.bones["Pelvis"].head_local.z * 100, 4)
  key_pose(rig, frame, (across, h - rest, z), rot)


def start(rig, pose):
  rig.animation_data.action.use_fake_user = True
  bpy.context.scene.frame_set(1)
  action = new_action(rig, "Start", 390, 60)
  for i in range(391):
    t = min(i, 312) / 60
    release = max(0, (i - 312) / 60)
    core, limbs, carry = pose(t, release)
    tail = {
      "Tail0": (-19, -12, 2),
      "Tail1": (-23, -6, 1),
      "Tail2": (-7, -3, 0),
      "Tail3": (-4, 6, 0),
      "BowL": (-14, -14, 0),
      "BowR": (-11, 14, 0),
    }
    row(rig, i + 1, core, limbs, tail, carry, smooth(1.3, 1.19, release))
  return action
