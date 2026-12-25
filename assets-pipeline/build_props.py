"""Build all Bndrwe/bob .pipe props, validate watertight/bbox, inject UVs, and write manifest."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from glb_uv import add_uvs_to_glb

ROOT = Path(__file__).resolve().parent.parent
PROPS_DIR = Path(__file__).resolve().parent / "props"
OUT_DIR = ROOT / "public" / "assets" / "props"

# Expected clearance / size envelope (width_x, depth_y, height_z) in meters (Bob Z-up pre-export).
MIN_BBOX_SPAN = {
    "start_gate": (16.0, 1.0, 7.5),
    "guardrail": (5.5, 0.15, 0.8),
    "bridge_pillar": (10.0, 2.5, 24.0),
    "torii_gate": (14.0, 0.8, 7.0),
    "grandstand": (12.0, 5.0, 4.5),
    "lantern": (0.7, 0.7, 2.0),
    "stairs_step": (8.5, 0.9, 0.4),
    "scoreboard": (14.0, 1.4, 14.0),
    "light_tower": (5.5, 1.2, 20.0),
    "distance_pole": (1.0, 0.2, 4.2),
}


def run_cmd(args: list[str]) -> subprocess.CompletedProcess[str]:
  return subprocess.run(args, capture_output=True, text=True, check=False)


def build_all() -> int:
  OUT_DIR.mkdir(parents=True, exist_ok=True)
  pipe_files = sorted(PROPS_DIR.glob("*.pipe"))
  if not pipe_files:
    print("No .pipe files found", file=sys.stderr)
    return 1

  manifest: dict[str, dict] = {}
  errors: list[str] = []

  for pipe in pipe_files:
    name = pipe.stem
    glb_path = OUT_DIR / f"{name}.glb"
    eval_res = run_cmd([
        "bob",
        "eval",
        "--scene",
        "--json",
        "--out",
        str(glb_path),
        str(pipe),
    ])
    if eval_res.returncode != 0:
      errors.append(f"[{name}] bob eval failed:\n{eval_res.stderr}\n{eval_res.stdout}")
      continue

    try:
      report = json.loads(eval_res.stdout)
    except json.JSONDecodeError:
      report = {"raw": eval_res.stdout.strip()}

    uv_added = add_uvs_to_glb(glb_path)

    inspect_res = run_cmd(["bob", "inspect", "--json", str(glb_path)])
    inspect_data = {}
    if inspect_res.returncode == 0:
      try:
        inspect_data = json.loads(inspect_res.stdout)
      except json.JSONDecodeError:
        inspect_data = {}

    inspect_parts = (
        inspect_data.get("parts", {})
        if isinstance(inspect_data, dict) and isinstance(inspect_data.get("parts"), dict)
        else {}
    )
    non_watertight = [
        pname
        for pname, p in inspect_parts.items()
        if isinstance(p, dict)
        and (
            p.get("watertight") is not True
            or int(p.get("boundary_edges", 0)) > 0
            or int(p.get("non_manifold_edges", 0)) > 0
        )
    ]
    if non_watertight:
      errors.append(f"[{name}] non-watertight/non-manifold parts: {non_watertight}")
    if not inspect_parts:
      errors.append(f"[{name}] bob inspect returned no parts")

    # Compute combined bbox from bob inspect (Bob Z-up, meters)
    overall_min = [float("inf"), float("inf"), float("inf")]
    overall_max = [float("-inf"), float("-inf"), float("-inf")]
    for p in inspect_parts.values():
      if not isinstance(p, dict):
        continue
      bmin = p.get("bbox_min")
      bmax = p.get("bbox_max")
      if isinstance(bmin, list) and isinstance(bmax, list) and len(bmin) == 3 and len(bmax) == 3:
        for idx in range(3):
          overall_min[idx] = min(overall_min[idx], float(bmin[idx]))
          overall_max[idx] = max(overall_max[idx], float(bmax[idx]))

    size_xyz = (
        [round(overall_max[i] - overall_min[i], 3) for i in range(3)]
        if overall_min[0] != float("inf")
        else None
    )

    if size_xyz is None:
      errors.append(f"[{name}] missing bbox in bob inspect")
    elif name in MIN_BBOX_SPAN:
      min_req = MIN_BBOX_SPAN[name]
      for axis, req in enumerate(min_req):
        if size_xyz[axis] < req:
          errors.append(f"[{name}] bbox axis {axis} ({size_xyz[axis]}m) < min {req}m")

    size_bytes = glb_path.stat().st_size
    manifest[name] = {
        "file": f"/assets/props/{name}.glb",
        "bytes": size_bytes,
        "uvPrimitivesAdded": uv_added,
        "watertight": len(non_watertight) == 0,
        "bboxSizeBobZUp": size_xyz,
        "partCount": len(inspect_parts),
        "inspect": inspect_data,
    }
    print(f"Built {name}.glb ({size_bytes} B, uv+={uv_added}, size={size_xyz})")

  manifest_path = OUT_DIR / "manifest.json"
  manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

  if errors:
    print("Tier 2 Bob validation errors:", file=sys.stderr)
    for e in errors:
      print("  -", e, file=sys.stderr)
    return 1

  print(f"Wrote {manifest_path} ({len(manifest)} props validated)")
  return 0


if __name__ == "__main__":
  raise SystemExit(build_all())
