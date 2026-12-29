"""S128 artist working scene. The accepted neutral library remains untouched."""
import sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE),str(HERE.parent)]

import bpy
import joints


def load():
  bpy.ops.wm.open_mainfile(filepath=str(HERE/'ren.blend'),load_ui=False)
  scene=bpy.context.scene
  scene.frame_start=0
  scene.frame_end=100
  scene.render.fps=60
  return scene


def run(folder,style,*args):
  scene=load()
  plan=joints.build()
  rig=plan.install('Shirayuki')
  print('BONES',len(plan),len(plan.arcs))
  for name in ['ThighL','ShinL','ArmL','ElbowL','HandL','FootL']:
    print('LINK',name,round(rig.data.bones[name].length,5))
  if style=='base':
    return
  raise KeyError(style)


if __name__=='__main__':
  out,*params=sys.argv[sys.argv.index('--')+1:]
  run(Path(out),*params)
