"""Editable cycles for Kai's long rear drive and the run after the line."""
import bpy
from effort import Gear,HUNT,stride
from release import mark,idle,fire,float_over
from track_tools.keys import write_take

# The centre of pressure stays on the forefoot for the first 16 percent.
HALF=(0,2,4,7,9,11,13,14,16,18,20,23,26,29,33,36,39,42,45,47,49)
CYCLE=HALF+tuple(t+50 for t in HALF)+(100,)
GEARS={
  'Jog':(1.7,Gear(2.1,.184,7.21,.568)),
  'Cruise':(2.026,Gear(3.37,.58,11.2,.838)),
  'Hunt':(2.198,HUNT),
  'Overtake':(2.198,Gear(4.77,1.,18.65,1.047,.012)),
  'Spend':(1.96,Gear(3.46,.607,15.74,.793,.026,tired=1)),
  'Settle':(1.7,Gear(2.29,.194,2.3,.535,.019,tired=.52)),
  'HoldL':(2.13,Gear(4.09,.836,14.86,.904,.011,opponent=1)),
  'HoldR':(2.13,Gear(4.09,.836,14.86,.904,.011,opponent=-1)),
}
NOTES={
  'Idle':(idle,2.87,True,range(0,101,5)),
  'Ready':(mark,5.2,False,sorted(set(range(0,101,4))|{13,43,51,63,78,89})),
  'Onset':(fire,.675,False,sorted(set(range(0,101,2))|{7,33,35,59,61,79})),
  'Float':(float_over,.46,False,range(0,101,5)),
}
CLIPS=tuple(NOTES)+tuple(GEARS)


def enact(rig):
  def key(name,frames,pose,duration,loop):
    poses=[(f,pose(rig,0 if loop and f==100 else f)) for f in frames]
    excess=max(getattr(p,'reach',0.) for _,p in poses)
    print('TAKE',name,len(poses),'KEYS','REACH',round(excess*1000,3))
    write_take(rig,name,poses,duration,loop)
  for name,(pose,duration,loop,frames) in NOTES.items():
    key(name,frames,pose,duration,loop)
  for name,(frequency,gear) in GEARS.items():
    key(name,CYCLE,lambda rig,f:stride(rig,f,gear),1/frequency,True)
  scene=bpy.context.scene
  scene.frame_start=0
  scene.frame_end=100
  scene.render.fps=220
  perform(rig,'Hunt',0)


def perform(rig,name,frame):
  anim=rig.animation_data
  action=bpy.data.actions[name]
  anim.action=action
  anim.action_slot=action.slots[0]
  bpy.context.scene.frame_set(frame)
