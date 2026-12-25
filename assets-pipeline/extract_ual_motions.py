"""Extracts CC0 Quaternius Universal Animation Library locomotion clips
(Idle_Loop, Jog_Fwd_Loop, Sprint_Loop) into a tiny phase-aligned VRM 1.0
normalized delta-quaternion JSON bundle.

Source license: CC0 1.0 Universal (Public Domain)
Origin: Quaternius Universal Animation Library (via J-Ponzo/gltf-universal-animation-library)
"""

from __future__ import annotations

import json
import math
import struct
import sys
from pathlib import Path

BONE_MAP: dict[str, str] = {
    "DEF-hips": "hips",
    "DEF-spine.001": "spine",
    "DEF-spine.002": "chest",
    "DEF-spine.003": "upperChest",
    "DEF-neck": "neck",
    "DEF-head": "head",
    "DEF-shoulder.L": "leftShoulder",
    "DEF-upper_arm.L": "leftUpperArm",
    "DEF-forearm.L": "leftLowerArm",
    "DEF-hand.L": "leftHand",
    "DEF-shoulder.R": "rightShoulder",
    "DEF-upper_arm.R": "rightUpperArm",
    "DEF-forearm.R": "rightLowerArm",
    "DEF-hand.R": "rightHand",
    "DEF-thigh.L": "leftUpperLeg",
    "DEF-shin.L": "leftLowerLeg",
    "DEF-foot.L": "leftFoot",
    "DEF-toe.L": "leftToes",
    "DEF-thigh.R": "rightUpperLeg",
    "DEF-shin.R": "rightLowerLeg",
    "DEF-foot.R": "rightFoot",
    "DEF-toe.R": "rightToes",
}

TARGET_CLIPS = {
    "idle": "Idle_Loop",
    "jog": "Jog_Fwd_Loop",
    "sprint": "Sprint_Loop",
}

NUM_SAMPLES = 32


def qnorm(q: tuple[float, float, float, float]) -> tuple[float, float, float, float]:
  x, y, z, w = q
  ln = math.sqrt(x * x + y * y + z * z + w * w)
  if ln < 1e-8:
    return (0.0, 0.0, 0.0, 1.0)
  return (x / ln, y / ln, z / ln, w / ln)


def qinv(q: tuple[float, float, float, float]) -> tuple[float, float, float, float]:
  x, y, z, w = qnorm(q)
  return (-x, -y, -z, w)


def qmul(
    a: tuple[float, float, float, float],
    b: tuple[float, float, float, float],
) -> tuple[float, float, float, float]:
  ax, ay, az, aw = a
  bx, by, bz, bw = b
  return (
      aw * bx + ax * bw + ay * bz - az * by,
      aw * by - ax * bz + ay * bw + az * bx,
      aw * bz + ax * by - ay * bx + az * bw,
      aw * bw - ax * bx - ay * by - az * bz,
  )


def qrot(
    q: tuple[float, float, float, float],
    v: tuple[float, float, float],
) -> tuple[float, float, float]:
  x, y, z, w = q
  vx, vy, vz = v
  tx = 2 * (y * vz - z * vy)
  ty = 2 * (z * vx - x * vz)
  tz = 2 * (x * vy - y * vx)
  return (
      vx + w * tx + (y * tz - z * ty),
      vy + w * ty + (z * tx - x * tz),
      vz + w * tz + (x * ty - y * tx),
  )


def qslerp(
    a: tuple[float, float, float, float],
    b: tuple[float, float, float, float],
    t: float,
) -> tuple[float, float, float, float]:
  ax, ay, az, aw = qnorm(a)
  bx, by, bz, bw = qnorm(b)
  dot = ax * bx + ay * by + az * bz + aw * bw
  if dot < 0.0:
    bx, by, bz, bw = -bx, -by, -bz, -bw
    dot = -dot
  if dot > 0.9995:
    return qnorm((ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, aw + (bw - aw) * t))
  theta0 = math.acos(max(-1.0, min(1.0, dot)))
  sin0 = math.sin(theta0)
  s0 = math.sin((1.0 - t) * theta0) / sin0
  s1 = math.sin(t * theta0) / sin0
  return qnorm((ax * s0 + bx * s1, ay * s0 + by * s1, az * s0 + bz * s1, aw * s0 + bw * s1))


def read_accessor(g: dict, buf: bytes, acc_idx: int) -> list[tuple[float, ...]]:
  acc = g["accessors"][acc_idx]
  bv = g["bufferViews"][acc["bufferView"]]
  offset = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
  count = acc["count"]
  comp_count = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}[acc["type"]]
  stride = bv.get("byteStride", comp_count * 4)
  out = []
  for i in range(count):
    vals = struct.unpack_from(f"<{comp_count}f", buf, offset + i * stride)
    out.append(vals)
  return out


def sample_vec3(times: list[float], vals: list[tuple[float, ...]], t: float) -> tuple[float, float, float]:
  if t <= times[0]:
    return (vals[0][0], vals[0][1], vals[0][2])
  if t >= times[-1]:
    return (vals[-1][0], vals[-1][1], vals[-1][2])
  for i in range(len(times) - 1):
    if times[i] <= t <= times[i + 1]:
      u = (t - times[i]) / max(1e-8, times[i + 1] - times[i])
      a, b = vals[i], vals[i + 1]
      return (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u)
  return (vals[-1][0], vals[-1][1], vals[-1][2])


def sample_quat(
    times: list[float],
    vals: list[tuple[float, ...]],
    t: float,
) -> tuple[float, float, float, float]:
  if t <= times[0]:
    return (vals[0][0], vals[0][1], vals[0][2], vals[0][3])
  if t >= times[-1]:
    return (vals[-1][0], vals[-1][1], vals[-1][2], vals[-1][3])
  for i in range(len(times) - 1):
    if times[i] <= t <= times[i + 1]:
      u = (t - times[i]) / max(1e-8, times[i + 1] - times[i])
      a = (vals[i][0], vals[i][1], vals[i][2], vals[i][3])
      b = (vals[i + 1][0], vals[i + 1][1], vals[i + 1][2], vals[i + 1][3])
      return qslerp(a, b, u)
  return (vals[-1][0], vals[-1][1], vals[-1][2], vals[-1][3])


def main() -> None:
  src_dir = Path(sys.argv[1])
  out_path = Path(sys.argv[2])
  g = json.loads((src_dir / "ual.gltf").read_text())
  buf = (src_dir / "AnimationLibrary_Godot_Standard.bin").read_bytes()
  nodes = g["nodes"]

  parents: dict[int, int] = {}
  for i, n in enumerate(nodes):
    for c in n.get("children", []):
      parents[c] = i

  rest_local_t = [tuple(n.get("translation", [0.0, 0.0, 0.0])) for n in nodes]
  rest_local_r = [qnorm(tuple(n.get("rotation", [0.0, 0.0, 0.0, 1.0]))) for n in nodes]

  def rest_world(idx: int) -> tuple[tuple[float, float, float], tuple[float, float, float, float]]:
    if idx not in parents:
      return rest_local_t[idx], rest_local_r[idx]
    pt, pr = rest_world(parents[idx])
    rt = qrot(pr, rest_local_t[idx])
    return (pt[0] + rt[0], pt[1] + rt[1], pt[2] + rt[2]), qmul(pr, rest_local_r[idx])

  rest_w_t = [rest_world(i)[0] for i in range(len(nodes))]
  rest_w_r = [rest_world(i)[1] for i in range(len(nodes))]
  by_name = {n.get("name", ""): i for i, n in enumerate(nodes)}
  hips_idx = by_name["DEF-hips"]
  toe_l_idx = by_name["DEF-toe.L"]
  toe_r_idx = by_name["DEF-toe.R"]
  rest_hips_y = rest_w_t[hips_idx][1]

  anims_by_name = {a["name"]: a for a in g["animations"]}
  result: dict[str, object] = {
      "source": "Quaternius Universal Animation Library (CC0-1.0)",
      "samples": NUM_SAMPLES,
      "clips": {},
  }

  for key, clip_name in TARGET_CLIPS.items():
    anim = anims_by_name[clip_name]
    rot_tracks: dict[int, tuple[list[float], list[tuple[float, ...]]]] = {}
    trans_tracks: dict[int, tuple[list[float], list[tuple[float, ...]]]] = {}
    duration = 0.0

    for ch in anim["channels"]:
      node_idx = ch["target"]["node"]
      path = ch["target"]["path"]
      sampler = anim["samplers"][ch["sampler"]]
      times = [x[0] for x in read_accessor(g, buf, sampler["input"])]
      vals = read_accessor(g, buf, sampler["output"])
      duration = max(duration, times[-1])
      if path == "rotation":
        rot_tracks[node_idx] = (times, vals)
      elif path == "translation":
        trans_tracks[node_idx] = (times, vals)

    # Evaluate FK toe heights across NUM_SAMPLES frames to align phase 0.0 = Left Foot Contact
    frame_hips_dy: list[float] = []
    frame_toe_l_y: list[float] = []
    frame_toe_r_y: list[float] = []
    frame_bones: list[dict[str, list[float]]] = []

    for f in range(NUM_SAMPLES):
      t = (f / NUM_SAMPLES) * duration
      cache_w: dict[int, tuple[tuple[float, float, float], tuple[float, float, float, float]]] = {}

      def eval_world(idx: int) -> tuple[tuple[float, float, float], tuple[float, float, float, float]]:
        if idx in cache_w:
          return cache_w[idx]
        lt = sample_vec3(*trans_tracks[idx], t) if idx in trans_tracks else rest_local_t[idx]
        lr = sample_quat(*rot_tracks[idx], t) if idx in rot_tracks else rest_local_r[idx]
        if idx not in parents:
          cache_w[idx] = (lt, lr)
        else:
          pt, pr = eval_world(parents[idx])
          rt = qrot(pr, lt)
          cache_w[idx] = ((pt[0] + rt[0], pt[1] + rt[1], pt[2] + rt[2]), qmul(pr, lr))
        return cache_w[idx]

      ht, _ = eval_world(hips_idx)
      tl, _ = eval_world(toe_l_idx)
      tr, _ = eval_world(toe_r_idx)
      frame_hips_dy.append(round(ht[1] - rest_hips_y, 4))
      frame_toe_l_y.append(tl[1])
      frame_toe_r_y.append(tr[1])

      # Bake VRM 1.0 normalized delta quaternions: Q = R_parent * L_anim * R_bone_inv
      bones_out: dict[str, list[float]] = {}
      for src_name, vrm_name in BONE_MAP.items():
        b_idx = by_name[src_name]
        lr = sample_quat(*rot_tracks[b_idx], t) if b_idx in rot_tracks else rest_local_r[b_idx]
        pr_rest = rest_w_r[parents[b_idx]] if b_idx in parents else (0.0, 0.0, 0.0, 1.0)
        q_norm_delta = qnorm(qmul(qmul(pr_rest, lr), qinv(rest_w_r[b_idx])))
        bones_out[vrm_name] = [round(v, 4) for v in q_norm_delta]
      frame_bones.append(bones_out)

    # Shift cycle so frame 0 aligns to left-foot lowest ground contact (except idle)
    shift = 0
    if key != "idle":
      shift = min(range(NUM_SAMPLES), key=lambda i: frame_toe_l_y[i])

    rolled_hips = [frame_hips_dy[(i + shift) % NUM_SAMPLES] for i in range(NUM_SAMPLES)]
    rolled_bones = [frame_bones[(i + shift) % NUM_SAMPLES] for i in range(NUM_SAMPLES)]

    # Transpose to per-bone flat Float-friendly arrays [x0,y0,z0,w0, x1,y1,z1,w1, ...]
    bone_tracks: dict[str, list[float]] = {}
    for vrm_name in BONE_MAP.values():
      arr: list[float] = []
      for f in range(NUM_SAMPLES):
        arr.extend(rolled_bones[f][vrm_name])
      bone_tracks[vrm_name] = arr

    result["clips"][key] = {
        "duration": round(duration, 4),
        "phaseShift": shift,
        "hipsDeltaY": rolled_hips,
        "bones": bone_tracks,
    }
    print(
        f"{key:6s}: clip={clip_name:14s} dur={duration:.3f}s shift={shift:2d} "
        f"toeL_min={min(frame_toe_l_y):.3f}m toeR_min={min(frame_toe_r_y):.3f}m "
        f"hips_dy=[{min(rolled_hips):+.3f}, {max(rolled_hips):+.3f}]"
    )

  out_path.parent.mkdir(parents=True, exist_ok=True)
  out_path.write_text(json.dumps(result, separators=(",", ":")), encoding="utf-8")
  print(f"Wrote {out_path} ({out_path.stat().st_size:,} bytes)")


if __name__ == "__main__":
  main()
