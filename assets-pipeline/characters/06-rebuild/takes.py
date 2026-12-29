"""Editable action curves. Time in 100ths of a full left–right exchange."""
from functools import partial
import bpy
from track_tools.keys import write_take
from pace import pitch,BEATS
from lineup import ready,start,READY
from changes import run
from chase import race
from floatstep import hang,spent,REST

FIRST=[0,3,6,8,10,13,17,21,23,25,27,28,29,31,33,36,40,44,47,49,50,52,55,
       57,60,64,66,68,71,76,80,86,91,97,100]
LAPS=sorted(set(BEATS+[j+s for j in (4,8,10,12,14,28,32,43,48) for s in (0,50)]))
STEPS={
 'Ready':(ready,READY.x,5.2,False),
 'Pounce':(start,FIRST,.64,False),
 'Tap':(partial(run,name='Tap'),LAPS,.62,True),
 'SettleIn':(partial(run,name='SettleIn'),LAPS,.487,True),
 'Pitch':(pitch,LAPS,4.32/10.14,True),
 'Dash':(partial(race,mode='Dash'),LAPS,.407,True),
 'BlockL':(partial(race,mode='BlockL'),LAPS,.437,True),
 'BlockR':(partial(race,mode='BlockR'),LAPS,.437,True),
 'Air':(hang,LAPS,.457,True),
 'Spent':(partial(race,mode='Spent'),LAPS,.476,True),
 'CheckStep':(partial(run,name='CheckStep'),LAPS,.587,True),
 'RestL':(partial(spent,side=1),REST.x,2.18,True),
 'RestR':(partial(spent,side=-1),REST.x,2.18,True)
}


def write(track):
  rig=track.actor
  for name,(key,samples,seconds,loop) in STEPS.items():
    keys=[]
    for f in samples:
      print('KEY',name,f)
      keys.append((f,key(track,f)))
    if loop:
      a,b=keys[0][1],keys[-1][1]
      assert (a.root-b.root).length<1e-6
      for bone in rig.data.bones:
        assert abs(a.local(bone.name).dot(b.local(bone.name)))>.99999,(name,bone.name)
    write_take(rig,name,keys,seconds,loop)
    print('TAKE',name,len(samples),round(seconds,3))
  scene=bpy.context.scene
  scene.frame_start=0
  scene.frame_end=100
  select(rig,'Pitch',0)


def select(rig,name,f):
  action=bpy.data.actions[name]
  rig.animation_data.action=action
  rig.animation_data.action_slot=action.slots[0]
  bpy.context.scene.frame_set(f)
