"""Drawn compression at the outer knee, below the patella, and behind the joint."""
from math import pi,sin,cos
from grid08 import BOTH,group,fabric,mix,gate,steps,Rail
from leg08 import limb
from tint08 import cell,tints,rgb


def veil(block,k,j,name,profile,faint,light,dark,back=False):
  path=Rail(*profile)
  active=[]
  day=[]
  night=[]
  for v in steps(7):
    ribbon=[]
    for a,hi,lo in path.sample(30):
      t=mix(hi,lo,v)
      x,d=limb(a,t,.261)
      ribbon.append((j*x,t,d))
      p=faint(v)
      day.append(mix(rgb(light),rgb('#EF9766'),p))
      night.append(mix(rgb(dark),rgb('#BC6045'),p))
    active.append(ribbon)
  mark=fabric(block,name+' '+k,active,cell(light,dark,'wash'),
              aim=(.0,.0,-1. if back else 1.),side08=k)
  tints(mark,day,night)


def draw():
  for k,j in BOTH:
    c=group('H3'+k,'Patella '+k)
    veil(c,k,j,'Tendon',[(.0,.13,617.,617.1),(.52,.598,625.6,640.5),
         (.67,.734,623.94,637.8),(1.,1.131,610.,610.09)],lambda v:.194+.79*(1.-v)**1.46,
         '#B36042','#8F452F')
    veil(c,k,j,'Cup',[(.0,-1.37,632.,632.14),(.26,-.83,648.8,666.41),
         (.67,-.59,644.8,660.),(1.,-.29,639.,639.15)],lambda v:.147+.79*v**1.38,
         '#B05A40','#9B452F')
    veil(c,k,j,'Outside knee',[(.0,.28,656.,656.1),(.22,.444,664.14,670.56),
         (.53,.63,670.,684.83),(.86,.902,667.,675.),(1.,.98,667.1,667.14)],
         lambda v:.21+.74*(1.-v),'#C36A44','#994336')
    veil(c,k,j,'Fold',[(.0,2.29,632.7,632.78),(.48,2.87,640.4,648.6),
         (.72,3.4,645.4,655.7),(1.,3.96,660.,660.03)],lambda v:.236+.71*v,
         '#BC6145','#904534',True)
