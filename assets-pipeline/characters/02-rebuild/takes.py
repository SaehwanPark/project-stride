"""Hand-keyed takes and support timing for Aoi."""
from atelier import rail
from air import fabric, follow_hair,locks_of
from launch import LAUNCH,READY
from contact_keys import contact_marks
from pace import SHORT,TEMPO
from pitch import RACE,cycle
from strike import posture
from track_tools.keys import write_take

# Frame, bob pitch, opposed roll, lateral lag, end overshoot, shirt lift, asymmetric tug.
AIR = [(0,6.7,1.6,-1.5,1.2,1.5,.4),(6,3.1,.3,-2.6,-1.4,.4,-.9),
       (12,2.1,-.6,-1.6,-1.9,.3,-1.3),(18,4.3,.5,.1,-.6,1.2,-.6),
       (26,8.3,2.3,1.7,2.2,3.2,.8),(36,10.3,2.6,2.4,2.8,3.6,1.4),
       (45,8.6,2.,.4,2.2,2.5,1.2),(50,6.7,1.6,1.5,1.2,1.5,-.4)]
BEGIN = [(0,1,.3,.3,0,.45,.2),(6,-3,-1,.4,-1.9,.2,.2),
         (15,-.8,-.4,1.1,-.2,.1,.8),(25,5,1.6,2.2,1.7,1.3,.3),
         (36,9,2.4,1.9,3.1,2.4,.7),(44,6.3,1,.3,.8,1.6,.5),
         (55,1.2,.2,-1.6,-1.7,.2,-.81),(65,3.6,.4,-.8,-1,1.4,.4),
         (75,6.6,1.9,-1.2,1.8,2.3,.9),(84,6,2,-1.4,2.5,1.7,-1.)]

BASE={'Set':(READY,5.2,False,.1),'Break':(LAUNCH,.7,False,1),
      'Short':(cycle(SHORT),1/1.7,True,.35),'Tempo':(cycle(TEMPO),1/2.1,True,.71),
      'Pitch':(cycle(RACE),4.43/10.5,True,1.)}


def play(rig,name,config):
  rows,duration,loop,exposure=config
  locks=locks_of(rig)
  keys=[]
  for t,k,l,r,a,b in contact_marks(rows,name):
    p=posture(rig,k,(l,r),(a,b))
    flip=-1 if 50<=t<100 else 1
    flow=rail(BEGIN,t) if name=='Break' else rail(AIR,t%50)
    x,y,z,lag,lift,tilt=[v*exposure for v in flow]
    follow_hair(p,locks,(x,y,z*flip,lag))
    fabric(p,lift,tilt*flip)
    keys.append((t,p))
  take=write_take(rig,name,keys,duration,loop)
  take['support']=.16
  return take
