"""07. Draw in the four-view artwork's coordinates before going to metres.

Horizontal distance from column 244 towards the runner's left, row of drawing,
distance forward from the profile at column 579. The tread is on row 991.
"""
from bisect import bisect_right
from pathlib import Path
from math import pi,exp,sin,cos
import bpy
from mathutils import Vector

ROOT=Path(__file__).resolve().parent
SCALE=.00169
GROUND=991.
LR=(('L',1),('R',-1))
FULL=2.*pi


def xyz(p):
  u,v,f=p
  return Vector((u,-f,GROUND-v))*SCALE


def drawing(p):
  return Vector((p.x/SCALE,GROUND-p.z/SCALE,-p.y/SCALE))


def delta(u,v,f):
  return Vector((u,-f,-v))


def unit(x):
  return min(1.,max(0.,x))


def ease(x,a,b):
  t=unit((x-a)/(b-a))
  return (3.-2.*t)*t*t


def shade(x,r):
  return exp(-(x/r)**2)


def lerp(a,b,t):
  return a+(b-a)*t


def sweep(steps,open_end=False):
  return [s/steps for s in range(steps+int(not open_end))]


class Stroke:
  """Componentwise monotone Hermite curves between hand-placed landmarks."""
  def __init__(self,*points):
    self.x=[p[0] for p in points]
    assert len(self.x)>1 and all(p<q for p,q in zip(self.x,self.x[1:]))
    assert len(set(map(len,points)))==1
    self.coords=[p[1:] for p in points]
    self.slope=[]
    ds=[[(v-u)/(b[0]-a[0]) for u,v in zip(a[1:],b[1:])] for a,b in zip(points,points[1:])]
    self.slope.append(ds[0])
    for a,b in zip(ds,ds[1:]):
      self.slope.append([(2.*u*v/(u+v) if u*v>0 else 0.) for u,v in zip(a,b)])
    self.slope.append(ds[-1])

  def __call__(self,x):
    index=min(len(self.x)-2,max(0,bisect_right(self.x,x)-1))
    gap=self.x[index+1]-self.x[index]
    t=unit((x-self.x[index])/gap)
    h=t*t*(3.-2.*t)
    m=gap*t*(1.-t)
    return tuple(lerp(p,q,h)+m*((1.-t)*s-t*e)
      for p,q,s,e in zip(self.coords[index],self.coords[index+1],self.slope[index],self.slope[index+1]))

  def by(self,n):
    return [self(lerp(self.x[0],self.x[-1],t)) for t in sweep(n)]


def begin():
  bpy.ops.wm.read_factory_settings(use_empty=True)
  bpy.context.scene.unit_settings.system='METRIC'


def part(code,title):
  c=bpy.data.collections.new('07'+code+' '+title)
  bpy.context.scene.collection.children.link(c)
  return c


def piece(c,name,v,polygons,ink,**fields):
  assert not bpy.data.objects.get(name),name
  m=bpy.data.meshes.new(name)
  m.from_pydata(v,[],polygons,shade_flat=False)
  m.materials.append(ink)
  m.update()
  ob=bpy.data.objects.new(name,m)
  c.objects.link(ob)
  ob['seam']=c.name.split()[0][2:]
  for label,value in fields.items():
    ob[label]=value
  return ob


def net(c,name,rows,ink,*,ring=False,reverse=False,normal=None,**fields):
  w=len(rows[0])
  assert all(len(line)==w for line in rows),name
  verts=[xyz(p) for line in rows for p in line]
  faces=[]
  for i in range(len(rows)-1):
    for j in range(w-int(not ring)):
      a=i*w+j
      b=i*w+(j+1)%w
      faces.append((a,a+w,b+w,b))
  if normal is not None:
    aim=delta(*normal)
    n=sum(((verts[b]-verts[a]).cross(verts[d]-verts[a]) for a,b,_,d in faces),Vector())
    reverse=n.dot(aim)<0
  if reverse:faces=[face[::-1] for face in faces]
  return piece(c,name,verts,faces,ink,**fields)


def trace(c,ob,width,colour='#471F16'):
  from midsun import paint
  m=ob.data
  nodes=[]
  for v in m.vertices:
    w=width(drawing(v.co)) if callable(width) else width
    nodes.append(v.co+v.normal*w*SCALE)
  return piece(c,ob.name+' ink',nodes,[p.vertices[:][::-1] for p in m.polygons],
               paint(colour),edgeOf=ob.name)


def oval(c,name,p,radii,ink,h=14,w=22,**fields):
  x,y,z=p
  u,v,d=radii
  rings=[]
  for t in sweep(h):
    a=pi*(t-.5)*.99998
    rings.append([(x+u*cos(a)*sin(FULL*s),y+v*sin(a),z+d*cos(a)*cos(FULL*s))
      for s in sweep(w,True)])
  return net(c,name,rings,ink,ring=True,**fields)
