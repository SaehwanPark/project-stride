"""Build the native runner and export a Y-up GLB with the same deformation rig."""

import sys
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "01"
OUTPUT = HERE.parents[1] / "public/assets/characters"
sys.path[:0] = [str(SOURCE), str(HERE)]

import coast
import plan
import power
import pressing
from body import tailor
from drive import race
from fringe import groom
from hair_bind import free_hair
from head import sculpt
from launch import pose
from press import start
from rig import make_rig, save


def build():
  bpy.ops.wm.read_factory_settings(use_empty=True)
  arm = make_rig("Iseol", plan.frame)
  sculpt(arm)
  tailor(arm, plan)
  groom(arm)
  actions = [
    race(arm, "Piston", pressing),
    race(arm, "Drive", coast),
    race(arm, "Sprint", power),
    start(arm, pose),
  ]
  free_hair(arm, actions)
  OUTPUT.mkdir(exist_ok=True, parents=True)
  save(SOURCE / "runner.blend", OUTPUT / "01.glb", True)


if __name__ == "__main__":
  build()
