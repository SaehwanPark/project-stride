"""Add box/triplanar TEXCOORD_0 UVs to GLB mesh primitives missing UVs."""

from __future__ import annotations

import json
import struct
import sys
from pathlib import Path

GLB_MAGIC = 0x46546C67
CHUNK_JSON = 0x4E4F534A
CHUNK_BIN = 0x004E4942
COMPONENT_FLOAT = 5126


def _read_accessor_vec3(
    gltf: dict,
    bin_data: bytearray,
    accessor_idx: int,
) -> list[tuple[float, float, float]]:
  acc = gltf["accessors"][accessor_idx]
  bv = gltf["bufferViews"][acc["bufferView"]]
  offset = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
  stride = bv.get("byteStride", 12)
  count = acc["count"]
  out: list[tuple[float, float, float]] = []
  for i in range(count):
    base = offset + i * stride
    x, y, z = struct.unpack_from("<fff", bin_data, base)
    out.append((x, y, z))
  return out


def _compute_box_uvs(
    positions: list[tuple[float, float, float]],
    normals: list[tuple[float, float, float]] | None,
    uv_scale: float = 0.25,
) -> list[tuple[float, float]]:
  uvs: list[tuple[float, float]] = []
  for i, (x, y, z) in enumerate(positions):
    if normals is not None and i < len(normals):
      nx, ny, nz = normals[i]
      ax, ay, az = abs(nx), abs(ny), abs(nz)
    else:
      ax, ay, az = 0.0, 1.0, 0.0
    if ay >= ax and ay >= az:
      uvs.append((x * uv_scale, z * uv_scale))
    elif ax >= az:
      uvs.append((z * uv_scale, y * uv_scale))
    else:
      uvs.append((x * uv_scale, y * uv_scale))
  return uvs


def add_uvs_to_glb(path: Path, uv_scale: float = 0.25) -> int:
  raw = path.read_bytes()
  if len(raw) < 20:
    return 0
  magic, version, _total_len = struct.unpack_from("<III", raw, 0)
  if magic != GLB_MAGIC or version != 2:
    raise ValueError(f"Not a valid GLB v2 file: {path}")

  cursor = 12
  json_bytes = b""
  bin_bytes = bytearray()
  while cursor < len(raw):
    chunk_len, chunk_type = struct.unpack_from("<II", raw, cursor)
    cursor += 8
    payload = raw[cursor : cursor + chunk_len]
    cursor += chunk_len
    if chunk_type == CHUNK_JSON:
      json_bytes = payload
    elif chunk_type == CHUNK_BIN:
      bin_bytes = bytearray(payload)

  gltf = json.loads(json_bytes.decode("utf-8"))
  added_count = 0

  for mesh in gltf.get("meshes", []):
    for prim in mesh.get("primitives", []):
      attrs = prim.setdefault("attributes", {})
      if "TEXCOORD_0" in attrs or "POSITION" not in attrs:
        continue
      positions = _read_accessor_vec3(gltf, bin_bytes, attrs["POSITION"])
      normals = (
          _read_accessor_vec3(gltf, bin_bytes, attrs["NORMAL"])
          if "NORMAL" in attrs
          else None
      )
      uvs = _compute_box_uvs(positions, normals, uv_scale)

      # 4-byte align buffer append
      while len(bin_bytes) % 4 != 0:
        bin_bytes.append(0)
      byte_offset = len(bin_bytes)
      u_min = min(u for u, _ in uvs) if uvs else 0.0
      u_max = max(u for u, _ in uvs) if uvs else 0.0
      v_min = min(v for _, v in uvs) if uvs else 0.0
      v_max = max(v for _, v in uvs) if uvs else 0.0
      for u, v in uvs:
        bin_bytes.extend(struct.pack("<ff", u, v))
      byte_length = len(bin_bytes) - byte_offset

      bv_idx = len(gltf.setdefault("bufferViews", []))
      gltf["bufferViews"].append({
          "buffer": 0,
          "byteOffset": byte_offset,
          "byteLength": byte_length,
          "target": 34962,
      })
      acc_idx = len(gltf.setdefault("accessors", []))
      gltf["accessors"].append({
          "bufferView": bv_idx,
          "componentType": COMPONENT_FLOAT,
          "count": len(uvs),
          "type": "VEC2",
          "min": [u_min, v_min],
          "max": [u_max, v_max],
      })
      attrs["TEXCOORD_0"] = acc_idx
      added_count += 1

  if added_count == 0:
    return 0

  while len(bin_bytes) % 4 != 0:
    bin_bytes.append(0)
  gltf["buffers"][0]["byteLength"] = len(bin_bytes)

  new_json = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
  while len(new_json) % 4 != 0:
    new_json += b" "

  total_len = 12 + 8 + len(new_json) + 8 + len(bin_bytes)
  out = bytearray()
  out.extend(struct.pack("<III", GLB_MAGIC, 2, total_len))
  out.extend(struct.pack("<II", len(new_json), CHUNK_JSON))
  out.extend(new_json)
  out.extend(struct.pack("<II", len(bin_bytes), CHUNK_BIN))
  out.extend(bin_bytes)
  path.write_bytes(bytes(out))
  return added_count


if __name__ == "__main__":
  target = Path(sys.argv[1])
  count = add_uvs_to_glb(target)
  print(f"{target.name}: added TEXCOORD_0 to {count} primitive(s)")
