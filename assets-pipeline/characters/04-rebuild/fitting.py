"""S128 artist working scene. The accepted neutral library remains untouched."""
import sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE),str(HERE.parent)]

import bpy
import joints
import tailoring
from draft import PAIR
from roll import Outsole
import attack
from study import contact_sheet


def load():
  bpy.ops.wm.open_mainfile(filepath=str(HERE/'ren.blend'),load_ui=False)
  scene=bpy.context.scene
  scene.frame_start=0
  scene.frame_end=100
  scene.render.fps=60
  return scene


def run(folder,style,*args):
  scene=load()
  pieces=list(scene.objects)
  plan=joints.build()
  rig=plan.install('Shirayuki')
  print('BONES',len(plan),len(plan.arcs))
  for name in ['ThighL','ShinL','ArmL','ElbowL','HandL','FootL']:
    print('LINK',name,round(rig.data.bones[name].length,5))
  if style=='base':
    return
  tailoring.bind(pieces,plan,rig)
  if style=='skin':
    return
  pads={k:Outsole(rig,pieces,k) for k in PAIR}
  if style in ('run','stride'):
    keys=dict(attack.solve(rig,pads,'Long',attack.plan()))
    poses=[(keys[t],90) for t in (0,9,16,26,38,47)] if style=='run' else [
      (keys[t],a) for t,a in [(0,0),(9,157),(16,37),(32,180),(38,-39),(47,128)]]
    return contact_sheet(folder/(style+'.png'),rig,poses,6,width=1.286,px=287)
  raise KeyError(style)


if __name__=='__main__':
  out,*params=sys.argv[sys.argv.index('--')+1:]
  run(Path(out),*params)
