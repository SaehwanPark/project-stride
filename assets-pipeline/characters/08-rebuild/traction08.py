"""D3. Two low-profile beds, leaving a short uncovered arch."""
from math import sin,pi,cos
from grid08 import group,steps,mix,gate,spot,fabric,BOTH
from tint08 import cell
from cushion08 import deck,HEEL,TIP

REAR=(-37.97,24.1)
FORE=(34.8,123.58)


def floor(u,d):
  x,_,base=deck(u,d)
  spring=max(gate(d,109.,123.54),gate(d,-32.,-38.))
  return x,base,1.-.46*spring


def cutoff(u,r,ends):
  if ends==REAR:
    return mix(ends[0],ends[1]-7.29*abs(u)**2+3.81*u,r)
  return mix(ends[0]+6.76*u*u-5.68*u,ends[1],r)


def bed(c,k,j,label,ends):
  rows=[]
  stations=[(.0,-.156),(.0,-.088),(.0,.0),*((v,.0) for v in steps(48) if 0.<v<1.),
            (1.,.0),(1.,-.088),(1.,-.156)]
  for v,rise in stations:
    line=[]
    for u in [-1.,-.989,*[.946*(2.*r-1.) for r in steps(30)],.989,1.]:
      d=cutoff(u,v,ends)
      x,y,roll=floor(u,d)
      edge=max(-rise*6.41,gate(abs(u),.946,1.))
      line.append((x*j,y-roll*(2.48+4.21*edge),d))
    rows.append(line)
  fabric(c,label+' rubber '+k,rows,cell('#F35458','#CB3B44'),aim=(.0,1.,.0),
         shoe=k,rubber=True)


def draw():
  for k,j in BOTH:
    c=group('D3'+k,'Red sole '+k)
    bed(c,k,j,'Heel',REAR)
    bed(c,k,j,'Push',FORE)
