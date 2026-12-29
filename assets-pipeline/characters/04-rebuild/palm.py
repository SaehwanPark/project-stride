"""04V01–03. The wrist stripe, individual finger stalls and grip pads."""
from math import pi,cos,sin
from draft import Profile,fade,grid,ink,item,line,mix,ticks
from dyes import silk
from grasp import cup,digit,RAYS
from stripe import PEARL,DOVE

def binding(group,name,tube,j,size=.42):
  rows=[]
  for t in [0,.014,.057,.137,.244,.311,.571,.648,.686,.779,.914,.986,1]:
    rows.append([tube(t,s*2*pi,0) for s in ticks(44,True)])
  rows.append([tube(1,s*2*pi,-1.44) for s in ticks(44,True)])
  ob=grid(group,name,rows,silk('#68255E','#39183B'),join=True,reverse=j>0)
  ob.data.materials.append(silk(PEARL,DOVE))
  ob.data.materials.append(silk('#411638','#2D102B'))
  for f in ob.data.polygons:
    r=f.index//44
    if 5<=r<8:
      f.material_index=1
    if not r or r>=11:
      f.material_index=2
  ink(group,ob,size,'#3C1733')
  return ob


def wrist(k,j):
  g=item('V01'+k+' Cuff')
  def band(t,a,d):
    x=mix(118.61,121.37,t)
    h=mix(446.46,473.58,t)-2.49*sin(a)
    z=mix(-1.3,2.49,t)
    out=.749+.385*cos(pi*2*t)
    return (j*(x+(13.81+out+d)*sin(a)),h,z+(16.02+out+d)*cos(a))
  binding(g,'Band'+k,band,j)


def glove(k,j):
  g=item('V02'+k+' Back')
  rows=[[cup(j,mix(465,514,t),2*pi*a,.21+1.06*fade(469,483,mix(465,514,t))) for a in ticks(44,True)] for t in ticks(26)]
  ob=grid(g,'Palm'+k,rows,silk('#672663','#3E1A3E'),join=True,reverse=j>0,caps=True)
  ink(g,ob,.429,'#30132C')
  for i,(tag,marks) in enumerate(RAYS.items()):
    stop=marks[2][0]+(-1.38 if not i else -7.01)
    begin=marks[0][0]
    rows=[]
    for h,d in [(begin,1.23),((begin+stop)/2,1.09),(stop-3.41,1.177),
                (stop-.73,1.18),(stop,1.03),(stop,.18),(stop-1.67,-.423)]:
      rows.append([digit(j,tag,h,s*2*pi,d) for s in ticks(24,True)])
    strip=grid(g,'Stall'+tag+k,rows,silk('#672663','#3F1640'),join=True,reverse=j>0)
    ink(g,strip,.331,'#261329')
    line(g,'Rib'+tag+k,rows[2]+rows[2][:1],.313,silk('#431437'),count=6)


def shield(k,j):
  g=item('V03'+k+' Grip')
  for tag,a,c,h,deep in [('Bar',3.1,1.16,503.13,4.96),
                         ('Base',3.51,.425,488.15,9.31),('Ball',2.49,.43,488.41,9.24)]:
    rows=[]
    for t in ticks(12):
      v=2*t-1
      bent=(1-.937*v**4)**.5
      row=[]
      for s in ticks(12):
        u=2*s-1
        row.append(cup(j,h+v*deep+.6*s,a+c*u*bent,1.94+.375*(1-u*u)))
      rows.append(row)
    grip=grid(g,'Pad'+tag+k,rows,silk('#4F1849','#35132F'),reverse=j>0)
    ink(g,grip,.34,'#321129')
    perimeter=rows[0]+[r[-1] for r in rows[1:]]+rows[-1][-2::-1]+[r[0] for r in rows[-2::-1]]
    line(g,'Welting'+tag+k,perimeter,.235,silk('#3B1939'),count=5)
