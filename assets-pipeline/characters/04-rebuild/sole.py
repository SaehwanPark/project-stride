"""04X01. A split outsole. Each contact is the centre of an exposed rubber lug."""
from math import pi,sin,cos,copysign
from draft import PAIR,fade,item,grid,ink,chart,ticks,mix,patch
from dyes import silk
from last import track

# Rear and toe units each have separate longitudinal flex grooves.
PADS=[
  (-52.81,-39.21,''),(-37.99,-20.45,'Heel'),(-19.06,-4.97,''),
  (23.83,38.49,''),(39.86,55.86,'Ball'),(57.19,69.61,''),(70.81,85.08,'Tip')]


def lug(g,k,j,i,num,a,b,tag):
  middle=mix(a,b,.5)
  s=1 if i=='Lateral' else -1
  word=(tag if tag else 'Ridge'+str(num))+i+k
  rows=[]
  # Draw the pad as a rolled rectangular section with two shallow channels.
  for t in ticks(14):
    row=[]
    for f in ticks(14):
      w=2*f-1
      l=2*t-1
      u=s*(.511+.453*w*(1-.157*abs(l)**4))
      d=middle+l*(b-a)*.5*(1-.143*abs(w)**5)
      slot=.791 if abs(7*f-3.5)>1.92 and abs(t-.5)<.108 else 0
      chamfer=.55*fade(.81,1,max(abs(w),abs(l)))
      row.append(track(j,d,u,chamfer+slot))
    rows.append(row)
  ob=grid(g,word,rows,silk('#742A6A','#441339'),reverse=j*s<0,rubber=True)
  if tag:
    ob['contact']=word
    ob['soleIndex']=7*15+7
  # The top quads run in the opposite direction from the connected side.
  ring=[*rows[0],*[r[-1] for r in rows[1:]],*rows[-1][-2::-1],*[r[0] for r in rows[-2:0:-1]]]
  if j*s<0:
    ring.reverse()
  inner=[]
  for height,inset in [(1.34,1.013),(3.92,.985),(5.14,.968)]:
    x,y,d=rows[7][7]
    inner.append([(x+(a-x)*inset,h-height,d+(b-d)*inset) for a,h,b in ring])
  grid(g,word+'Side',[ring]+inner,silk('#612158','#381133'),
       join=True,reverse=True,rubber=True)


def sole(k,j):
  g=item('X01'+k+' Rubber')
  for i in ('Medial','Lateral'):
    for n,(a,b,tag) in enumerate(PADS):
      lug(g,k,j,i,n,a,b,tag)
