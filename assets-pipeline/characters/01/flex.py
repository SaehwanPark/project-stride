"""Secondary pivots interpolate joint rotation on a circular arc."""

from collections import defaultdict
from math import atan2, floor

import bpy
from mathutils import Quaternion, Vector
from model import mix, smooth, unit, weights
from rig import SIDES

DIVISIONS = {"Shin": 6, "Forearm": 5, "Thigh": 4, "Arm": 4}


def support(arm):
  bpy.context.view_layer.objects.active = arm
  bpy.ops.object.mode_set(mode="EDIT")
  bones = arm.data.edit_bones
  for side, d in SIDES:
    for stem, n in DIVISIONS.items():
      source = bones[stem + side]
      for i in range(1, n):
        item = bones.new(f"{stem}{i}{side}")
        item.head = source.head
        item.tail = source.tail
        item.roll = source.roll
        item.parent = source.parent
  bpy.ops.object.mode_set(mode="OBJECT")


def key(arm):
  for f in range(1, 74):
    bpy.context.scene.frame_set(f)
    for side, d in SIDES:
      for stem, n in DIVISIONS.items():
        q = arm.pose.bones[stem + side].rotation_quaternion
        for i in range(1, n):
          pb = arm.pose.bones[f"{stem}{i}{side}"]
          pb.rotation_quaternion = Quaternion().slerp(q, i / n)
          pb.keyframe_insert("rotation_quaternion", frame=f, group=pb.name)


def arc(stem, side, f):
  n = DIVISIONS[stem]
  src = {"Shin": "Thigh" + side, "Forearm": "Arm" + side, "Arm": "Clavicle" + side, "Thigh": "Pelvis"}[
    stem
  ]

  def name(k):
    if k == 0:
      return src
    if k == n:
      return stem + side
    return stem + str(k) + side

  position = unit(f) * n
  first = min(n - 1, floor(position))
  return weights(name(first), name(first + 1), position - first)


def bend(y, inside, limit, span):
  # Allocate angular space on the contracting side, and a shorter axial blend outside.
  f = 0.5 - atan2(y, max(0.3, inside)) / (limit * 2)
  ext = 0.5 - y / span
  return unit(mix(ext, f, smooth(-2, 3, inside)))


def ease(body):
  # Redistribute the high-density poles at the inseam and axilla along the cloth.
  neighbors = [set() for _ in body.points]
  for face in body.faces:
    if len(face) != 4:
      continue
    for j, a in enumerate(face):
      b = face[j - 1]
      neighbors[a].add(b)
      neighbors[b].add(a)

  for _ in range(10):
    updated = []
    for i, p in enumerate(body.points):
      x, y, _z = abs(p.x), p.y, p.z
      strength = max(
        0.78 * smooth(7, 2, abs(y - 123.4)) * smooth(8, 1, abs(x - 13.6)),
        0.75 * smooth(10, 3, abs(y - 82.87)) * smooth(8, 2, x),
        0.68 * smooth(128, 136, y) * smooth(2, 8, x),
        0.46 * smooth(118, 125, y) * smooth(17, 21, x),
      )
      if strength and len(neighbors[i]) >= 2:
        center = sum((body.points[k] for k in neighbors[i]), Vector()) / len(neighbors[i])
        p = p.lerp(center, strength)
      updated.append(p)
    body.points = updated


def dress(body):
  ease(body)
  for i, (p, q) in enumerate(zip(body.points, body.weights)):
    x, y, z = abs(p.x), p.y, p.z
    side = "L" if p.x > 0 else "R"
    arm = any(n.startswith(("Forearm", "Arm", "Hand", "Clavicle")) for n in q)
    sign = 1 if p.x > 0 else -1
    if arm and 86 < y <= 117:
      body.weights[i] = arc("Forearm", side, bend(y - 104.5, z, 1.27, 8.17))
    elif not arm and y < 75.3:
      # A knee sits slightly in front of the calf at the fold.
      p.z += 1.35 * smooth(28, 6, abs(y - 48.5)) * smooth(1.2, -5, z)
      f = bend(y - 48.5, -p.z, 1.391, 9.26)
      body.weights[i] = arc("Shin", side, f)
    elif not arm and 75.3 <= y < 116:
      # The pelvis bridge shares the front crease. The waist stays with the ribs.
      center = 1.0 - smooth(76.4, 83.5, y) * smooth(4.05, 0, x)
      p.z -= smooth(113, 101, y) * smooth(74, 88, y) * smooth(2, 9, z) * 1.76
      inner = unit(0.5 - atan2(y - 89, max(1.1, p.z)) / (2 * 1.302))
      outer = unit(0.5 - (y - 89) / 20)
      f = mix(outer, inner, smooth(-1, 6, p.z)) * (0.52 + 0.48 * center)
      f = mix(1, f, smooth(74, 80.25, y))
      if y > 98:
        share = smooth(98, 112, y)
        f *= 1 - share
      else:
        share = 0.0
      if f > 0.0001:
        bind = arc("Thigh", side, f)
        bind = {k: w * (1 - share) for k, w in bind.items()}
        bind["Spine"] = share
        if x < 1.5 and y < 98:
          other = arc("Thigh", "L" if side == "R" else "R", f)
          influence = 0.5 * smooth(1.5, 0, x) * smooth(76, 80.1, y)
          bind = {k: v * (1 - influence) for k, v in bind.items()}
          for k, v in other.items():
            bind[k] = bind.get(k, 0) + v * influence
        body.weights[i] = bind
    elif y > 117 and x > 8:
      # A bias-cut gusset between the two inner panels follows the rib.
      armhole = smooth(118, 124, y)
      sleeve = any(n.startswith(("Arm", "Forearm")) for n in q)
      if arm and sleeve and y < 122.13:
        p.x += sign * 0.64 * smooth(114, 119, y) * smooth(22, 16, x)
        x = abs(p.x)
      if not arm:
        p.x -= sign * smooth(114, 121, y) * smooth(127, 123, y) * smooth(8, 13, x) * 0.82
      mix_rib = smooth(7.92, 15.7, x)
      target = unit(0.5 - (y - 129.8) / 18.63)
      flexion = target * smooth(10.71, 19.83, x)
      if sleeve and y < 122.64:
        flexion = mix(1.0, flexion, armhole)
        mix_rib = mix(1.0, mix_rib, armhole)
      w = arc("Arm", side, flexion)
      body.weights[i] = {k: v * mix_rib for k, v in w.items()}
      body.weights[i]["Rib"] = 1 - mix_rib
    if y > 112 and x > 15.31:
      p.x -= sign * 1.41 * smooth(15.31, 23.75, x) * smooth(112, 122, y)
    if 81 < y < 95 and z < 0 and not arm:
      p.z -= 0.6 * smooth(80, 85, y) * smooth(95, 91, y) * smooth(0.3, 5, x)

  diffuse(body)
  crease(body)


def diffuse(body):
  # Edge-aware diffusion. Preserve rigid cuffs and keep four influences at most.

  for _ in range(4):
    adj = [defaultdict(float) for p in body.points]
    for face in body.faces:
      if len(face) != 4:
        continue
      for k, i in enumerate(face):
        j = face[k - 1]
        for n, w in body.weights[j].items():
          adj[i][n] += w
    update = []
    for i, (p, q) in enumerate(zip(body.points, body.weights)):
      spread = max(
        smooth(116, 124, p.y) * smooth(5, 11, abs(p.x)),
        smooth(15, 7, abs(p.y - 87)) * smooth(17, 9, abs(p.x)),
      )
      if spread < 0.01:
        update.append(q)
        continue
      strength = spread * 0.74
      w = adj[i]
      total = sum(w.values())
      if not total:
        update.append(q)
        continue
      for n in w:
        w[n] *= strength / total
      for n, v in q.items():
        w[n] += (1 - strength) * v
      top = sorted(w.items(), key=lambda a: -a[1])[:4]
      s = sum(v for n, v in top)
      update.append({n: v / s for n, v in top})
    body.weights = update


def crease(body):
  # The inseam rides a cloth band that couples the adductors below the pelvis.
  for i, (p, q) in enumerate(zip(body.points, body.weights)):
    x, y = abs(p.x), p.y
    if y < 71 or y > 93 or x >= 6.22:
      continue
    local = "L" if p.x > 0 else "R"
    other = "R" if p.x > 0 else "L"
    h = smooth(72, 79, y)
    alpha = smooth(5.92, 0.9, x) * smooth(93, 83, y) * h
    f = unit(0.5 - (y - 88.2) / 23.5)
    share = 0.5 * (1 - smooth(0, 3.9, x)) * h
    transfer = arc("Thigh", local, f)
    band = defaultdict(float)
    for k, w in transfer.items():
      band[k] += w * (1 - share)
      mirror = k[:-1] + other if k.endswith(local) else k
      band[mirror] += w * share
    for k, v in q.items():
      band[k] = band[k] * alpha + v * (1 - alpha)
    for k in list(band):
      if k not in q:
        band[k] *= alpha
    top = sorted(band.items(), key=lambda a: -a[1])[:4]
    total = sum(w for k, w in top)
    body.weights[i] = {k: v / total for k, v in top}
    p.x += (1 if p.x > 0 else -1) * 0.62 * smooth(0.01, 0.69, x) * smooth(5, 1, x) * h
