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
  raise KeyError(stage)


if __name__=='__main__':task(build)
