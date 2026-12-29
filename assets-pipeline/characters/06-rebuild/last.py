"""Horizontal ankle ribbing and longitudinal sections through the water shoe."""
from math import pi,cos,sin,exp
from tracing import TAU,span,BOTH,unit,Rows,mix,ramp,border,weave
from plumb import roundel,bell
from colours import dye,colour,gradient

SLATE='#3A4249'
SEA='#008A86'
DIVE='#00575B'
GUM='#023B41'
PAPER=('#F8F8F6','#C9CECC')
# centre, width, top and back in the frontal stance.
RIBS=Rows([(788.,98.21,16.89,19.84,-24.65),
           (793.,98.32,18.48,21.39,-25.06),
           (802.33,98.4,18.68,23.14,-24.92),
           (809.73,98.42,18.62,24.25,-25.37),
           (817.91,98.56,18.93,28.26,-25.5),
           (824.18,99.01,18.52,32.64,-24.53),
           (831.79,99.22,15.91,41.24,-20.71)])


def sock():
  c=unit('AV Socks')
  for k,j in BOTH:
    rows=[]
    for y,pad in [(789.54,-2.96),(788.87,-1.21),(789.19,.06)]+[
        (mix(790.,830.21,t),0.) for t in span(36)]:
      mid,w,fore,rear=RIBS(y)
      row=[]
      for s in span(112,True):
        a=s*TAU
        h=y-.57*sin(a)+cos(a)*.66
        d=(.141*cos(a*28)+.59*bell(y-790.47,1.49))*ramp(804.,795.,h)+pad
        x,_,z=roundel(a,w+d,fore+d,rear-d,h,mid)
        row.append((j*x,h,z))
      rows.append(row)
    rib=weave(c,'Short sock '+k,rows,dye(*PAPER),circ=True,flip=j<0,ankle=k)
    border(c,rib,.5,SLATE)


# z, centre, radius, top of foam, underside before grip pads, height of upper
SOLE=Rows([(-33.48,98.04,.32,853.,854.24,848.71),
           (-32.67,97.91,6.08,850.61,857.64,837.43),
           (-29.8,97.67,12.6,847.1,860.84,818.24),
           (-23.6,97.64,18.51,845.21,863.78,807.05),
           (-13.,97.76,21.71,845.96,864.34,807.68),
           (0.,98.77,22.52,847.,864.54,810.61),
           (14.71,101.59,21.36,849.21,864.12,806.49),
           (32.,104.17,20.8,849.33,861.24,806.03),
           (46.11,104.22,24.31,851.49,863.62,817.68),
           (59.82,103.71,27.79,853.58,866.16,825.42),
           (72.13,103.46,28.18,854.33,866.2,833.72),
           (84.5,103.88,25.71,853.98,864.72,836.87),
           (95.14,104.06,21.12,852.64,861.21,838.34),
           (102.4,104.26,15.53,850.19,858.19,840.33),
           (106.45,104.2,8.41,847.82,854.72,843.11),
           (107.66,104.21,.32,847.07,849.23,846.46)])


def levels(n):
  return [mix(z1,z2,t) for z1,z2 in zip(SOLE.x,SOLE.x[1:]) for t in span(n,True)]+[SOLE.x[-1]]


def trench(z,u):
  # Two S-shaped drainage channels pressed into the underside.
  wave=.245*sin((z-32.)*.067)-.076-.126*bell(z-65.6,10.71)
  depth=bell(u-wave,.097)+.68*bell(u-wave-.368,.066)
  return 1.82*depth*ramp(-31.,-12.,z)*ramp(105.,91.,z)


def tread(z,u):
  mid,w,top,floor,_=SOLE(z)
  return mid+u*w,floor-1.31*abs(u)**5*ramp(1.,5.,floor-top)-trench(z,u)


def band(k,j,c,label,profile,paints,slots,foam=False):
  rows=[]
  for z in levels(5):
    mid,r,top,floor,_=SOLE(z)
    row=[]
    shoulder=mix(top,floor,.54)
    for u,t in profile:
      v=top if foam else shoulder
      edge=shoulder if foam else floor
      y=mix(v,edge,t)
      x=mid+r*u
      if t>=.94 and not foam:
        x,y=tread(z,u)
      row.append((j*x,y,z))
    rows.append(row)
  shell=weave(c,label+' '+k,rows,paints,index=slots,flip=j>0,circ=True,shoe=k,rubber=not foam)
  for edge,side in [(rows[0],-1),(rows[-1],1)]:
    core=tuple(sum(p[i] for p in edge)/len(edge) for i in range(3))
    tip=[tuple(mix(v,b,.994) for v,b in zip(p,core)) for p in edge]
    weave(c,label+' welt '+str(side)+' '+k,[tip,edge],dye(*PAPER) if foam else dye(SEA,DIVE),
          circ=True,face=(0,0,side),shoe=k,rubber=not foam)
  if not foam:
    tones=[]
    for z in levels(5):
      for u,t in profile:
        depth=trench(z,u) if t>=.94 else .0
        tones.append((mix(colour('#00948B'),colour('#005459'),ramp(.21,1.21,depth)),
                      mix(colour('#00837F'),colour('#004549'),ramp(.21,1.18,depth))))
    gradient(shell,tones)
  border(c,shell,.49,SLATE if foam else GUM)


def outsole():
  c=unit('AW Rubber')
  # Cross-section begins on the ground at the medial edge and returns above it.
  profile=[(mix(-.932,.932,t),1.) for t in span(44)]
  profile+=[(.98,.647),(1.,.216),(1.,-.13),(.87,-.27),(0.,-.33),
            (-.87,-.27),(-1.,-.13),(-1.,.216),(-.98,.647)]
  for k,j in BOTH:
    band(k,j,c,'Channels',profile,dye(SEA,DIVE,'ramp'),None)


def foam():
  c=unit('AX Foam')
  profile=[(-.87,1.),(0.,1.),(.87,1.),(.992,.973),(1.005,.63),
           (.966,.26),(.921,.08),(.844,-.25),(.0,-.51),
           (-.844,-.25),(-.921,.08),(-.966,.26),(-1.005,.63),(-.992,.973)]
  for k,j in BOTH:
    band(k,j,c,'Return',profile,[dye(*PAPER),dye('#D3DAD8','#ADB3B0')],
         lambda i,h:int(h in (3,12)),True)
