"""Motion source and pose review for 07. Never store review copies with the armature."""
from pathlib import Path
import sys,bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.path.insert(1,str(Path(__file__).resolve().parent.parent))
from mountain import ROOT
from porch import confirm,archive,task
from harness07 import RIG


def rig_up(path):
  from harness07 import skeleton,assign
  import numpy as np
  confirm(154)
  bpy.ops.wm.open_mainfile(filepath=str(ROOT/'stance.blend'),load_ui=False)
  scene=bpy.context.scene
  bones=skeleton()
  rig=bones.install(RIG)
  assign(scene,bones,rig)
  # The authoring space can hold specular colour above white.
  # The game's linear vertex colour contract ends at white.
  for ob in scene.objects:
    if ob.type!='MESH':continue
    for layer in ob.data.color_attributes:
      values=np.empty(len(layer.data)*4,dtype='f')
      layer.data.foreach_get('color',values)
      if values.max()>1. or values.min()<0.:
        print('GAMUT',ob.name,layer.name,float(values.max()))
        layer.data.foreach_set('color',np.clip(values,.0,1.))
  print('LINKS',len(rig.data.bones))
  archive(path,'bind')


def build(path,stage,source=''):
  if stage=='bind':return rig_up(path)
  if stage in ('launch','stride','finish','spark'):
    import crossing
    bpy.ops.wm.open_mainfile(filepath=str((path.parent/source/'runner.blend').resolve()),load_ui=False)
    return crossing.screen(path,stage,bpy.context.scene.objects[RIG])
  from trailroll import Sole,LINES
  from climbing import run
  import expose
  bpy.ops.wm.open_mainfile(filepath=str((path.parent/source/'bind.blend').resolve()),load_ui=False)
  scene=bpy.context.scene
  rig=scene.objects[RIG]
  feet={k:Sole(scene,rig,k) for k in 'LR'}
  if stage=='step':
    shots=[('Race'+str(t),run(rig,feet,LINES['Race'],t/100.),90.)
           for t in (0,6,12,16,24,32,41,48)]
    return expose.board(path/'step.png',rig,shots,4)
  if stage=='drive':
    shots=[(way+str(t),run(rig,feet,LINES[way],t/100.),yaw)
           for way,t,yaw in [('Race',0,90.),('Race',6,-27.),('Race',24,65.),('Race',48,90.),
                             ('Climb',0,31.),('Climb',16,90.),('Climb',34,0.),('Climb',75,140.)]]
    return expose.board(path/'drive.png',rig,shots,4)
  if stage=='foot':
    shots=[(way+str(t),run(rig,feet,LINES[way],t/100.),yaw)
           for way,t,yaw in [('Race',0,90.),('Race',5,90.),('Race',12,90.),('Race',16,90.),
                            ('Race',24,90.),('Race',33,90.),('Race',42,90.),('Race',48,90.),
                            ('Climb',0,33.),('Climb',16,90.),('Climb',26,156.),('Climb',82,-32.)]]
    return expose.board(path/'foot.png',rig,shots,4)
  if stage=='fabric':
    shots=[('Climb'+str(t),run(rig,feet,LINES['Climb'],t/100.),yaw)
           for t,yaw in [(0,90.),(12,65.),(23,-90.),(31,-53.),(74,174.),(82,0.)]]
    return expose.board(path/'fabric.png',rig,shots,6,(1.26,.93),(.0,-.039,.874),px=293)
  if stage=='push':
    import trailhead
    shots=[(name+str(t),getattr(trailhead,name)(rig,feet,t/100.),yaw)
           for name,t,yaw in [('grid',0,12.),('grid',24,59.),('grid',60,-60.),('grid',100,90.),
              ('start',9,68.),('start',16,90.),('start',24,90.),('start',29,90.),
              ('start',37,68.),('start',49,90.),('start',56,90.),('start',64,6.)]]
    return expose.board(path/'push.png',rig,shots,4)
  if stage=='field':
    import trailhead
    shots=[('Ready',trailhead.grid(rig,feet,1.),-42.),
           ('Out',trailhead.start(rig,feet,.09),0.)]
    shots.extend((name+str(t),run(rig,feet,LINES[name],t/100.),yaw)
         for name,t,yaw in [('Easy',12,-34.),('Level',42,51.),('ClearL',37,0.),
         ('ClearR',89,-23.),('Jump',91,90.),('Tired',6,-65.),('Brake',0,90.),('Brake',22,0.)])
    shots.extend(('Rest'+str(j),trailhead.rest(rig,feet,t,j),yaw)
         for j,t,yaw in [(1,.24,21.),(-1,.67,-90.)])
    return expose.board(path/'field.png',rig,shots,4)
  if stage=='runner':
    import crossing
    crossing.record(rig,feet)
    return archive(path,'runner')
  raise KeyError(stage)


if __name__=='__main__':task(build)
