"""05U. Draw reflection shapes directly in the coordinates of each lock."""
from math import floor,sin,pi,cos
from mathutils import Vector
import bpy
from marks import even,drawing,piece,cloth,UNIT,ease
from lacquer import paint


def ribbons(c,lock,centres,seed):
  m=lock.data.vertices
  n=len(m)//16-1
  def radial(i,j):
    return m[i*16+j%16]
  def seat(i,j):
    a,b=floor(i),floor(j)
    p,q,r,s=radial(a,b),radial(a,b+1),radial(a+1,b),radial(a+1,b+1)
    def interp(f):
      return f(p).lerp(f(q),j-b).lerp(f(r).lerp(f(s),j-b),i-a)
    return drawing(interp(lambda v:v.co)+interp(lambda v:v.normal)*(.19*UNIT))
  for id,t in enumerate(centres):
    mid=int(t*n)
    pivot=sum((radial(mid,j).co for j in range(16)),Vector())/16
    x,y,z=drawing(pivot)
    forward=(z+85)/46
    ray=Vector((x/65+(seed%3-1)*.33,-forward,.87-y/122)).normalized()
    k=max(range(16),key=lambda j:radial(mid,j).normal.dot(ray))
    folded=lock['plume']==3
    width=.79 if folded else .671
    span=5.49 if folded else (8.26 if t<=.4 else 7.65)
    for tail in range(1 if folded or id==2 else 2):
      rows=[]
      for u in even(20):
        a=t*n+span*((2*u-1)*(1-.35*tail)+.28*tail)
        twist=.88*sin(u*pi-.67)+.29*(u-.5)
        peak=(sin(pi*u)**1.33+.001)*width*(1-.551*tail)
        b=k+twist-tail*.91
        rows.append([seat(a,b+(2*v-1)*peak) for v in even(5)])
      name='Nutmeg %s.%d.%d'%(lock.name,id,tail)
      hue=paint('#A04F2D','#613226') if t<.44 and not tail else paint('#7D402D','#512B25')
      cloth(c,name,rows,hue,inward=True,plume=lock['plume'])


def gleam():
  c=piece('U Cinnamon')
  group=[o for o in bpy.context.scene.objects if o.get('plume',0)>0]
  for i,o in enumerate(group):
    if o['plume']==3:
      spots=[.393+.061*sin(i*1.77)]
    else:
      spots=[.212+.031*cos(i),.407+.052*sin(i),.615+.036*cos(i*.72)]
    ribbons(c,o,spots,i)
