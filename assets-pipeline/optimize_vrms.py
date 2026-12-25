"""Optimize embedded textures inside CC0 VRM GLB files while preserving rigs, normals, alpha, and metadata."""

from __future__ import annotations

import io
import json
import struct
import sys
from pathlib import Path
from PIL import Image


def pad4(data: bytes, fill: bytes = b"\x00") -> bytes:
  rem = len(data) % 4
  return data if rem == 0 else data + fill * (4 - rem)


def optimize_vrm(src_path: Path, dst_path: Path, max_dim: int = 1024) -> None:
  raw = src_path.read_bytes()
  if raw[:4] != b"glTF":
    raise ValueError(f"{src_path} is not a GLB/VRM file")

  magic, version, _total_len = struct.unpack("<4sII", raw[:12])
  json_len, json_type = struct.unpack("<II", raw[12:20])
  if json_type != 0x4E4F534A:
    raise ValueError("Expected JSON chunk")
  gltf = json.loads(raw[20 : 20 + json_len].decode("utf-8"))

  bin_hdr_off = 20 + json_len
  bin_len, bin_type = struct.unpack("<II", raw[bin_hdr_off : bin_hdr_off + 8])
  if bin_type != 0x004E4942:
    raise ValueError("Expected BIN chunk")
  bin_data = raw[bin_hdr_off + 8 : bin_hdr_off + 8 + bin_len]

  # Map image bufferView indices -> image names for smart thumbnail / texture sizing
  img_bv_map: dict[int, tuple[int, dict]] = {}
  for idx, im in enumerate(gltf.get("images", [])):
    bv_idx = im.get("bufferView")
    if bv_idx is not None:
      img_bv_map[bv_idx] = (idx, im)

  new_chunks: list[bytes] = []
  cursor = 0
  for bv_idx, bv in enumerate(gltf.get("bufferViews", [])):
    off = bv.get("byteOffset", 0)
    length = bv["byteLength"]
    chunk = bin_data[off : off + length]

    if bv_idx in img_bv_map:
      _img_idx, img_meta = img_bv_map[bv_idx]
      name = str(img_meta.get("name", ""))
      limit = 256 if name.lower() == "thumbnail" else max_dim
      is_normal = "_nml" in name.lower() or "normal" in name.lower()
      try:
        pil_im = Image.open(io.BytesIO(chunk))
        w, h = pil_im.size
        target_limit = 512 if is_normal and limit > 512 else limit
        if max(w, h) > target_limit:
          scale = target_limit / max(w, h)
          pil_im = pil_im.resize(
              (max(1, int(round(w * scale))), max(1, int(round(h * scale)))),
              Image.Resampling.LANCZOS,
          )
        has_alpha = pil_im.mode in ("RGBA", "LA") and pil_im.getextrema()[-1][0] < 255
        buf = io.BytesIO()
        if not is_normal and not has_alpha and name.lower() != "thumbnail":
          pil_im.convert("RGB").save(buf, format="JPEG", quality=88, optimize=True)
          cand = buf.getvalue()
          if len(cand) < len(chunk):
            chunk = cand
            img_meta["mimeType"] = "image/jpeg"
        else:
          pil_im.save(buf, format="PNG", optimize=True)
          cand = buf.getvalue()
          if len(cand) < len(chunk):
            chunk = cand
            img_meta["mimeType"] = "image/png"
      except Exception:
        pass

    # Keep 4-byte GLB alignment on every bufferView
    padded = pad4(chunk, b"\x00")
    bv["byteOffset"] = cursor
    bv["byteLength"] = len(chunk)
    new_chunks.append(padded)
    cursor += len(padded)

  new_bin = b"".join(new_chunks)
  gltf["buffers"][0]["byteLength"] = len(new_bin)

  json_bytes = pad4(json.dumps(gltf, separators=(",", ":")).encode("utf-8"), b" ")
  total_len = 12 + 8 + len(json_bytes) + 8 + len(new_bin)

  out = bytearray()
  out.extend(struct.pack("<4sII", magic, version, total_len))
  out.extend(struct.pack("<II", len(json_bytes), 0x4E4F534A))
  out.extend(json_bytes)
  out.extend(struct.pack("<II", len(new_bin), 0x004E4942))
  out.extend(new_bin)

  dst_path.parent.mkdir(parents=True, exist_ok=True)
  dst_path.write_bytes(out)
  print(f"{src_path.name}: {len(raw)/1e6:.2f} MB -> {len(out)/1e6:.2f} MB")


def main() -> int:
  src_dir = Path(sys.argv[1])
  dst_dir = Path(sys.argv[2])
  names = sys.argv[3:] if len(sys.argv) > 3 else [
      "Sendagaya_Shino",
      "Victoria_Rubin",
      "Vita",
      "Vivi",
  ]
  for n in names:
    optimize_vrm(src_dir / f"{n}.vrm", dst_dir / f"{n}.vrm", max_dim=1024)
  return 0


if __name__ == "__main__":
  raise SystemExit(main())
