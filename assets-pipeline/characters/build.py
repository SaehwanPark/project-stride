"""Build the native runner and export a Y-up GLB with the same deformation rig."""

import sys
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "01"
OUTPUT = HERE.parents[1] / "public/assets/characters"
sys.path[:0] = [str(SOURCE), str(HERE)]

import coast  # noqa: E402
import plan  # noqa: E402
import power  # noqa: E402
import pressing  # noqa: E402
from body import tailor  # noqa: E402
from drive import race  # noqa: E402
from face import sculpt  # noqa: E402
from fringe import groom  # noqa: E402
from launch import pose  # noqa: E402
from press import start  # noqa: E402
from rig import make_rig, save  # noqa: E402


def build():
  bpy.ops.wm.read_factory_settings(use_empty=True)
  arm = make_rig("Iseol", plan.frame)
  sculpt(arm)
  tailor(arm, plan)
  groom(arm)
  race(arm, "Piston", pressing)
  race(arm, "Drive", coast)
  race(arm, "Sprint", power)
  start(arm, pose)
  OUTPUT.mkdir(exist_ok=True, parents=True)
  save(SOURCE / "runner.blend", OUTPUT / "01.glb", True)


if __name__ == "__main__":
  build()
