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
  if style in ('measure','long','race'):
    import takes
    return takes.plate(folder,style,args[0])
  if style=='record':
    import acting
    atlas=acting.atlas()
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
  if style=='record':
    import takes
    return takes.record(folder,rig,pads,pieces,atlas)
  if style in ('eyes','push','check'):
    import measure
    from clearance import collisions
    wait=dict(attack.solve(rig,pads,'Measure',measure.grid(),False))
    start=dict(attack.solve(rig,pads,'Pitch',measure.first(),False))
    if style=='check':
      import effort
      stream=[(('Measure',t),p) for t,p in wait.items()]
      stream.extend([(('Pitch',t),p) for t,p in start.items()])
      for key in ['Brace','Break','Long']:
        stream.extend([((key,t),p) for t,p in attack.solve(rig,pads,key,effort.PACES[key][0]()) if t<50])
      return collisions(pieces,stream)
    poses=[(wait[t],a) for t,a in [(0,0),(22,0),(41,40),(66,87),(100,0)]] if style=='eyes' else [
      (start[t],90) for t in (0,20,34,48,59.52,78.57)]
    return contact_sheet(folder/(style+'.png'),rig,poses,len(poses),width=1.234,px=292)
  if style in ('modes','clear'):
    import effort
    from clearance import collisions
    samples=[]
    proof=[]
    for i,(name,(generate,_)) in enumerate(effort.PACES.items()):
      keys=dict(attack.solve(rig,pads,name,generate()))
      t=[43,9,38,32,26,0,16,0,21,13][i]
      proof.append((keys[t],[90,90,90,70,-67,90,30,0,-34,-60][i]))
      if style=='clear':
        samples.extend([((name,k),p) for k,p in keys.items() if k<50 or name=='CarveL' and k<100])
    if style=='clear':
      return collisions(pieces,samples)
    return contact_sheet(folder/'modes.png',rig,proof,5,width=1.27,px=269)
  if style=='arm':
    from clearance import collisions
    keys=attack.solve(rig,pads,'Long',attack.plan())
    return collisions(pieces,keys[:11])
  if style in ('run','stride'):
    keys=dict(attack.solve(rig,pads,'Long',attack.plan()))
    poses=[(keys[t],90) for t in (0,9,16,26,38,47)] if style=='run' else [
      (keys[t],a) for t,a in [(0,0),(9,157),(16,37),(32,180),(38,-39),(47,128)]]
    return contact_sheet(folder/(style+'.png'),rig,poses,6,width=1.286,px=287)
  raise KeyError(style)


if __name__=='__main__':
  out,*params=sys.argv[sys.argv.index('--')+1:]
  run(Path(out),*params)
