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
  ob.data.materials.append(silk('#41193F','#32102D'))
  for f in ob.data.polygons:
    r,c=divmod(f.index,14)
    if (r in [6,7] and (c<4 or c>9)) or (c in [3,10] and 3<=r<=10):
      f.material_index=1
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


def bridge(k,j):
  from last import LAST,path
  group=item('X02'+k+' Shank')
  rows=[]
  for t in ticks(60):
    d=mix(-53.49,87.61,t)
    row=[]
    for r in ticks(36,True):
      a=2*pi*r
      u=.968*copysign(abs(sin(a))**.496,sin(a))
      size=copysign(abs(cos(a))**.412,cos(a))
      row.append(track(j,d,u,4.84+1.874*size))
    rows.append(row)
  layer=grid(group,'RubberBed'+k,rows,silk('#63215A','#320F32'),
             reverse=j>0,join=True,caps=True,rubber=True)
  layer.data.materials.append(silk('#D2BDDA','#947D9A'))
  for f in layer.data.polygons:
    if 19<=f.index//36<34:
      f.material_index=1
  # The split in the midsole exposes the shank below the arch.
  rows=[]
  for t in ticks(38):
    d=mix(-8.4,26.67,t)
    width=.154+.269*sin(pi*t)**.69
    row=[]
    for f in ticks(16):
      u=2*f-1
      row.append(track(j,d,.017+u*width,1.25+u*u*.926))
    rows.append(row)
  # Turn both exposed edges back into the opaque footbed.
  for n,edge in enumerate(([q[0] for q in rows],[q[-1] for q in rows])):
    wall=[(x,h-3.12,d) for x,h,d in edge]
    grid(group,'Infill'+str(n)+k,[edge,wall],silk('#736880','#4E3C53'),reverse=(n==1)==(j<0),rubber=True)
  obs=grid(group,'Bridge'+k,rows,silk('#87798F','#544960'),reverse=j<0,rubber=True)
  obs.data.materials.append(silk('#685970','#362F44'))
  for face in obs.data.polygons:
    n,c=divmod(face.index,16)
    if c==0 or c==15 or ((c+n//2)%5==0):
      face.material_index=1


def foam(k,j):
  from last import LAST,path
  from draft import line
  group=item('X03'+k+' Foam')
  cross=[
    (0,0),(.61,.014),(.898,.017),(.963,.028),(.996,.099),(1.028,.174),
    (1.003,.213),(1.022,.344),(1.037,.644),(1.012,.794),(.967,.87),
    (.82,.909),(.59,.955),(0,.955)]
  loop=cross+[(-a,s) for a,s in cross[-2:0:-1]]
  rows=[]
  for t in ticks(92):
    d=mix(-54.5,89.16,t)
    *_,down,lip,top=LAST(d)
    face=down-3.7
    row=[path(j,d,u,mix(lip,face,f)) for u,f in loop]
    rows.append(row)
  ob=grid(group,'AeroFoam'+k,rows,silk('#FFF9FF','#BDA8C6'),
          join=True,caps=True,reverse=j>0)
  ob.data.materials.append(silk('#EDE4F4','#A58BB0'))
  ob.data.materials.append(silk('#B6A2C0','#7F6687'))
  for f in ob.data.polygons:
    c=f.index%len(loop)
    c=min(c,len(loop)-1-c)
    if c==5:
      f.material_index=2
    elif c>=8:
      f.material_index=1
  ink(group,ob,.428,'#483148')
  for s in [1,-1]:
    # Narrow diagonal carbon window at the instep.
    window=[]
    for t in ticks(19):
      row=[]
      for r in ticks(24):
        d=mix(4.49-12*t,21.94+2.46*t,r)
        *_,down,lip,top=LAST(d)
        h=lip+(.402+.461*t+.084*(2*r-1)**2)*(down-3.41-lip)
        row.append(path(j,d,s*(1.063-.036*t*t),h))
      window.append(row)
    grid(group,'CarbonWindow'+k+str(s),window,silk('#83798A','#5E5562'),reverse=s*j<0)
