"""Build a shared shoe library against the ankle rest transform of the race rig."""

import sys
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
LASTS = HERE / "footwear"
sys.path[:0] = [str(LASTS), str(HERE)]

from footwear import make  # noqa: E402
from rig import make_rig, save  # noqa: E402


def build():
  bpy.ops.wm.read_factory_settings(use_empty=True)
  arm = make_rig("Trainers")
  bpy.ops.object.mode_set(mode="EDIT")
  bones = arm.data.edit_bones
  for bone in list(bones):
    if not bone.name.startswith(("Shin", "Foot", "Toe")):
      bones.remove(bone)
  bpy.ops.object.mode_set(mode="OBJECT")
  make(arm)
  save(LASTS / "shoes.blend", HERE.parents[1] / "public/assets/characters/shoes.glb")


if __name__ == "__main__":
  build()
