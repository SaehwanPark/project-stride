"""S119. Named editable performances. The runtime samples world phases."""
from math import pi,sin
import bpy
from track_tools.keys import write_take
from track_tools.puppet import point,ry
from entrance import leave,settle
from balance import ready
from cycle import pace
from gears import EASY,CRUISE,HUNT,SPENT,BRAKE,QUIET,shifted
from limbs import swing
from trailing import follow


def curve(rig,v,direction):
  p=pace(rig,v)
  p.root+=point(direction*.084,0,-.041)
  # The inside arm shortens while the outer elbow balances the bank.
  for name,q in list(p.delta.items()):
    if name in ('Head','Neck'):
      p.set(name,ry(direction*6.3) @ q)
    elif name.startswith(('Rib','Core','Shoulder','Upper','Lower','Hand',
                          'Index','Thumb','Middle','Ring','Little')):
      sign=1 if name.endswith('L') else -1
      amount=16.1 if name in ('Rib','Core') else (11.1 if sign==direction else 18.9)
      p.set(name,ry(direction*amount) @ q)
  return follow(p,v,.94)


def crest(rig,t):
  p=pace(rig,.156+.369*t)
  air=sin(pi*t)
  p.root+=point(.06*air,-.04*air,-.062*air)
  swing(p,'L',-19-12*air,-98,18+24*air,3-21*air,15,.64-.5*air)
  swing(p,'R',59*air,12*air-39,19+16*air,-3-18*air,21,.6-.52*air)
  return follow(p,t,.81,-.33*air)


# key, time in seconds, frame span, function, function range, cyclic
TAKES=[
  ('Idle',3.4,340,settle,1,True),
  ('Watch',5.2,520,ready,5.2,False),
  ('First',.84,84,leave,.84,False),
  ('Jog',.59,59,lambda r,t:shifted(r,t,EASY),1,True),
  ('Cruise',.48,48,lambda r,t:shifted(r,t,CRUISE),1,True),
  ('Balance',.45,45,pace,1,True),
  ('Surge',.44,44,lambda r,t:shifted(r,t,HUNT),1,True),
  ('Spend',.5,50,lambda r,t:shifted(r,t,SPENT),1,True),
  ('Brake',.51,51,lambda r,t:shifted(r,t,BRAKE),1,True),
  ('Release',.61,61,lambda r,t:shifted(r,t,QUIET),1,True),
  ('ArcL',.45,45,lambda r,t:curve(r,t,1),1,True),
  ('ArcR',.45,45,lambda r,t:curve(r,t,-1),1,True),
  ('Crest',.32,32,crest,1,False),
]


def write(rig):
  scene=bpy.context.scene
  scene.render.fps=100
  scene.render.fps_base=1
  for label,seconds,steps,make,length,loop in TAKES:
    print('ACTION',label)
    skip=9 if label=='Watch' else 20 if label=='Idle' else 2
    keys=[(i,make(rig,i*length/steps)) for i in range(0,steps,skip)]
    keys.append((steps,make(rig,length)))
    write_take(rig,label,keys,seconds,loop)
  scene.frame_start=0
  scene.frame_end=45
  rig.animation_data.action=bpy.data.actions['Balance']
  scene.frame_set(0)
