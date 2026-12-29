"""Editable Blender Actions for the eighth lane. No handles depend on playback."""
from dataclasses import replace
import bpy
from pad08 import shoes
from snap08 import stride,Pace,MARCH,DRIVE,JOG,RACE,BREAK
from start08 import idle,grid,release
from track_tools.keys import write_take

GAITS={
  'Easy':(JOG,1./1.7),
  'Drive':(DRIVE,.9628/2.1),
  'Pitch':(RACE,.9628/2.28),
  'Apex':(BREAK,.9628/2.28),
  'GuardL':(replace(BREAK,rival=1.),.9628/2.28),
  'GuardR':(replace(BREAK,rival=-1.),.9628/2.28),
  'Reach':(Pace(3.59,.769,airborne=1.),.448),
  'Heavy':(Pace(3.65,.628,drag=1.),.483),
  'Gather':(Pace(3.3,.474,brake=1.),.486),
  'Coast':(Pace(MARCH,.037,brake=.857,drag=.196),MARCH/3.2)
}
NAMES=('Breathe','LineUp','Leave',*GAITS)


def take(rig,name):
  action=bpy.data.actions[name]
  data=rig.animation_data_create()
  data.action=action
  data.action_slot=action.slots[0]


def paint(rig):
  soles=shoes(rig)
  def write(name,f,frames,seconds,loop):
    poses=[(i,f(i/100.)) for i in frames]
    write_take(rig,name,poses,seconds,loop)
    print('ACTION',name,len(poses),seconds,loop)
  write('Breathe',lambda t:idle(rig,soles,t),range(0,101,5),2.56,True)
  write('LineUp',lambda t:grid(rig,soles,t),range(0,101,2),5.2,False)
  write('Leave',release(rig,soles),range(0,101,2),1.,False)
  for name,(pace,seconds) in GAITS.items():
    write(name,stride(rig,soles,pace),range(0,101,2),seconds,True)
  take(rig,'Pitch')
  scene=bpy.context.scene
  scene.frame_start,scene.frame_end=0,100
  scene.frame_set(0)
  scene.render.fps=237
  rig['takes08']=','.join(NAMES)
  rig['firstStep']='integrated phase 2t² up to t=.5, then phase t'
