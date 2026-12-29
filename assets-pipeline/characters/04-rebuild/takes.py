"""04. Editable Blender actions plus pose prints from the delivered scene."""
from pathlib import Path
import bpy
from track_tools.keys import write_take
from printroom import save
from study import contact_sheet
from draft import ROOT
from attack import solve
import acting
import effort
import measure


def choose(rig,name):
  action=bpy.data.actions[name]
  data=rig.animation_data
  data.action=None
  for pb in rig.pose.bones:
    pb.rotation_mode='QUATERNION'
    pb.rotation_quaternion.identity()
    pb.location.zero()
  data.action=action
  data.action_slot=action.slots[0]
  rig.update_tag()
  return rig


def record(folder,rig,pads,objects,atlas):
  acting.draw(atlas,objects)
  work={
    'Idle':(measure.idle,3.85),'Measure':(measure.grid,5.2),
    'Pitch':(measure.first,.606),**effort.PACES}
  for name,(make,duration) in work.items():
    loop=name not in ('Measure','Pitch')
    pairs=solve(rig,pads,name,make(),loop)
    write_take(rig,name,pairs,duration,loop)
    print('ACTION',name,len(pairs),duration)
  choose(rig,'Measure')
  scene=bpy.context.scene
  scene.frame_set(0)
  rig.show_in_front=False
  rig.data.display_type='STICK'
  bpy.context.view_layer.objects.active=rig
  rig['source']='S127 ren.blend'
  rig['phase']='Normalized 0-100. Long 4.63 m per pair. Heel release at 16/66.'
  save(folder/'runner.blend',False)


def plate(folder,style,prior):
  import math
  library=(folder.parent/prior/'runner.blend').resolve()
  bpy.ops.wm.open_mainfile(filepath=str(library),load_ui=False)
  rig=bpy.data.objects['Shirayuki']
  for ob in bpy.context.scene.objects:
    if ob.type=='MESH' and ob.data.shape_keys:
      ob.data.shape_keys.animation_data.action=None
  print('RELOAD',library,len(rig.data.bones),len([a for a in bpy.data.actions if a.get('seconds')]))
  class Read:
    def __init__(self,a,t,word):
      self.action=a
      self.t=t
      self.word=word
    def write(self):
      choose(rig,self.action)
      t=math.floor(self.t)
      bpy.context.scene.frame_set(t,subframe=self.t-t)
      acting.expression(self.word)
  if style=='measure':
    poses=[(Read('Measure',t,s),a) for t,s,a in [
      (0,'still',0),(22,'left',0),(41,'blink',-33),(66,'aim',88),(100,'serious',-32)]]
    return contact_sheet(folder/'measure.png',rig,poses,5,width=1.083,px=297,around=(0,-.141,.919))
  if style=='long':
    poses=[(Read('Long',t,'effort'),90) for t in (0,9,16,26,38,47)]
    return contact_sheet(folder/'long.png',rig,poses,6,width=1.34,px=273,around=(0,-.024,.911))
  if style=='race':
    cases=[('Pitch',20,79,'aim'),('Pitch',51,0,'serious'),('Roll',62,169,'inhale'),
           ('CarveR',32,7,'aim'),('Long',0,-42,'effort'),('Break',21,20,'effort'),
           ('Break',26,88,'effort'),('Break',68,145,'effort'),('Heavy',71,53,'winded'),
           ('Brace',48,-51,'uneasy'),('Vault',18,160,'inhale'),('Coast',13,28,'smile')]
    poses=[(Read(a,t,s),angle) for a,t,angle,s in cases]
    return contact_sheet(folder/'race.png',rig,poses,6,width=1.36,px=269,around=(0,-.068,.914))
  raise ValueError(style)
