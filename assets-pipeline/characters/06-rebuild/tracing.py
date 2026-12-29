"""Sora. Measurements on the 1774 by 887 drawing, with positive x to her left."""
from math import cos,sin,pi,sqrt
from pathlib import Path
import bpy
from mathutils import Vector

HOME=Path(__file__).resolve().parent
UNIT=.001955
SOLE=869.62
TAU=2*pi
BOTH=(('R',-1),('L',1))


def loc(v):
  x,y,lead=v
  return Vector((x,-lead,SOLE-y))*UNIT


def cast(v):
  x,y,z=v/UNIT
  return Vector((x,SOLE-z,-y))


def axis(x,y,lead):
  return Vector((x,-lead,-y))


def mix(a,b,t):
  return a+(b-a)*t


def clamp(t):
  return max(0.,min(1.,t))


def ramp(lo,hi,x):
  fraction=clamp((x-lo)/(hi-lo))
  return fraction*fraction*(3-2*fraction)


def span(n,loop=False):
  return [j/n for j in range(n+int(not loop))]


class Rows:
  """A pen path sampled by height, length or angle. Non-uniform knot spacing."""
  def __init__(self,knots):
    self.x=[p[0] for p in knots]
    self.values=[tuple(p[1:]) for p in knots]
    assert all(a<b for a,b in zip(self.x,self.x[1:]))
    assert len(set(map(len,self.values)))==1
    self.slopes=[]
    for i in range(len(knots)):
      back=max(0,i-1)
      right=min(len(knots)-1,i+1)
      self.slopes.append(tuple((b-a)/(self.x[right]-self.x[back])
             for a,b in zip(self.values[back],self.values[right])))

  def __call__(self,x):
    k=0
    while k+2<len(self.x) and x>self.x[k+1]:
      k+=1
    d=self.x[k+1]-self.x[k]
    u=clamp((x-self.x[k])/d)
    w=u*u*(3-2*u)
    return tuple(mix(a,b,w)+d*u*(1-u)*(g*(1-u)-h*u)
           for a,b,g,h in zip(self.values[k],self.values[k+1],self.slopes[k],self.slopes[k+1]))

  def at(self,n):
    return [self(mix(self.x[0],self.x[-1],t)) for t in span(n)]


def start():
  bpy.ops.wm.read_factory_settings(use_empty=True)
  bpy.context.scene.unit_settings.system='METRIC'


def unit(label):
  c=bpy.data.collections.new('06'+label)
  assert c.name=='06'+label
  bpy.context.scene.collection.children.link(c)
  return c


def build(c,title,draw,faces,colours,indices=None,**flags):
  m=bpy.data.meshes.new(title)
  m.from_pydata([loc(v) for v in draw],[],faces)
  for col in colours if isinstance(colours,(list,tuple)) else [colours]:
    m.materials.append(col)
  if indices is not None:
    assert len(indices)==len(m.polygons)
    m.polygons.foreach_set('material_index',indices)
  m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
  m.update()
  o=bpy.data.objects.new(title,m)
  o['section']=c.name
  for key,value in flags.items():
    o[key]=value
  c.objects.link(o)
  return o


def weave(c,title,rows,colours,*,circ=False,join=False,flip=False,index=None,
          face=None,**flags):
  w=len(rows[0])
  h=len(rows)
  assert all(len(r)==w for r in rows),title
  faces=[]
  slots=[] if index else None
  for y in range(h if join else h-1):
    a=y*w
    b=(y+1)%h*w
    for x in range(w if circ else w-1):
      f=(x+1)%w
      faces.append((a+x,b+x,b+f,a+f))
      if index:
        slots.append(index(y,x))
  o=build(c,title,[p for row in rows for p in row],faces,colours,slots,**flags)
  if face:
    # For an open applique we know which way the visible side must face.
    direction=axis(*face)
    flip=sum(p.normal.dot(direction)*p.area for p in o.data.polygons)<0
  if flip:
    o.data.flip_normals()
    o.data.update()
  return o


def ring(rx,ry,n=56):
  return [(rx*cos(TAU*t),ry*sin(TAU*t)) for t in span(n,True)]


def border(c,o,width,pigment):
  from colours import dye
  m=o.data
  draw=[cast(v.co+v.normal*(width*UNIT)) for v in m.vertices]
  out=build(c,o.name+' line',draw,[tuple(reversed(p.vertices[:])) for p in m.polygons],
            dye(pigment),outline=o.name)
  return out


def ball(c,title,centre,radii,ink,n=36,steps=20,**flags):
  x,y,z=centre
  a,b,d=radii
  grid=[]
  for t in span(steps):
    u=pi*(t-.5)*.9999
    grid.append([(x+a*p*cos(u),y+b*sin(u),z+d*q*cos(u)) for p,q in ring(1,1,n)])
  return weave(c,title,grid,ink,circ=True,flip=True,**flags)


def brush(group,title,curve,warp,dye,n=28,facing=(0,0,1),**flags):
  # Variable-width calligraphic ribbon in a local drawing.
  rows=[]
  points=Rows(curve).at(n)
  for i,(x,y,r) in enumerate(points):
    prev=points[max(0,i-1)]
    nxt=points[min(i+1,n)]
    tx,ty=nxt[0]-prev[0],nxt[1]-prev[1]
    scale=r/max(.00001,sqrt(tx*tx+ty*ty))
    rows.append([warp(x+t*ty*scale,y-t*tx*scale) for t in [-1,0,1]])
  return weave(group,title,rows,dye,face=facing,**flags)
