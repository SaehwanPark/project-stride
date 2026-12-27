"""Export one native rival with its own rest lengths, costume and four actions.

blender -b --factory-startup --python-exit-code 1 -P assets-pipeline/characters/build_cast.py -- 02
"""

import sys
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parents[1] / "public/assets/characters"
ATHLETES = {
  "02": "Aoi",
  "03": "Mina",
  "04": "Ren",
  "05": "Kai",
  "06": "Sora",
  "07": "Yuzu",
  "08": "Aki",
}


def build(number):
  name = ATHLETES[number]
  source = HERE / number
  # Each Blender process imports one pose sheet and one set of local artwork.
  sys.path[:0] = [str(source), str(HERE), str(HERE / "01")]
  import crown
  import kit
  import plan
  import portrait
  import strides
  from body import figure
  from cloth import finish
  from rig import make_rig, save

  bpy.ops.wm.read_factory_settings(use_empty=True)
  arm = make_rig(name, plan.frame)
  portrait.paint(arm, plan.frame)
  body = figure(arm)
  pattern = kit if number == "02" else kit.uniform
  if number != "02":
    pattern.label(body)
  finish(body, arm, plan.frame, pattern, plan.tailor, kit.jacket)
  crown.hair(arm, plan.frame)
  strides.record(arm)
  OUTPUT.mkdir(exist_ok=True, parents=True)
  save(source / "runner.blend", OUTPUT / (number + ".glb"), True)


if __name__ == "__main__":
  build(sys.argv[sys.argv.index("--") + 1])
