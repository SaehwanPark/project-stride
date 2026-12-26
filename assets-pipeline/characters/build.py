"""Build the native runner and export a Y-up GLB with the same deformation rig."""

import sys
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "01"
OUTPUT = HERE.parents[1] / "public/assets/characters"
sys.path[:0] = [str(SOURCE), str(HERE)]

from body import tailor  # noqa: E402
from face import sculpt  # noqa: E402
from flex import key  # noqa: E402
from fringe import groom  # noqa: E402
from launch import pose  # noqa: E402
from press import start  # noqa: E402
from rig import make_rig, save  # noqa: E402


def trial_action(arm):
  scene = bpy.context.scene
  with bpy.data.libraries.load(str(SOURCE / "silhouette.blend")) as (_, assets):
    assets.actions = ["Rake"]
  action = assets.actions[0]
  player = arm.animation_data_create()
  player.action = action
  player.action_slot = action.slots[0]
  scene.frame_start = 1
  scene.frame_end = 73
  scene.render.fps = 198
  key(arm)


def build():
  bpy.ops.wm.read_factory_settings(use_empty=True)
  arm = make_rig("Iseol")
  sculpt(arm)
  tailor(arm)
  groom(arm)
  trial_action(arm)
  start(arm, pose)
  OUTPUT.mkdir(exist_ok=True, parents=True)
  save(SOURCE / "runner.blend", OUTPUT / "01.glb", True)


if __name__ == "__main__":
  build()
