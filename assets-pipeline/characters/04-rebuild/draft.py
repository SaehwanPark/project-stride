"""04 drawing space. Read front X relative to 244, profile depth from 570.
Rows descend from the top edge of S34 X. Only the floor origin is shifted.
"""
from bisect import bisect_left
from math import cos,pi,sin
from pathlib import Path

import bpy
from mathutils import Vector

ROOT=Path(__file__).resolve().parent
MM=1.84
U=MM*.001
PAIR={'L':1,'R':-1}


def point(triple):
  x,h,ahead=triple
  return Vector((x,-ahead,1004-h))*U


def chart(v):
  return v.x/U,1004-v.z/U,-v.y/U


def mix(a,b,k):
  return (1-k)*a+k*b


def bound(v):
  return min(1,max(0,v))


def fade(a,b,k):
  f=bound((k-a)/(b-a))
  return f*f*f*(10+f*(-15+6*f))


def ticks(count,loop=False):
  return [i/count for i in range(count+(not loop))]


def bezier(controls,t):
  while len(controls)>1:
    controls=[tuple(mix(x,y,t) for x,y in zip(a,b))
              for a,b in zip(controls,controls[1:])]
  return controls[0]


class Profile:
  """Nonuniform section stations with constrained central tangents."""
  def __init__(self,*rows):
    self.x,*self.y=list(zip(*rows))
    assert len(self.x)>1 and len(self.y)>0
    steps=[b-a for a,b in zip(self.x,self.x[1:])]
    assert min(steps)>0
    def collect(values):
      sec=[(b-a)/d for a,b,d in zip(values,values[1:],steps)]
      rates=[sec[0]]
      for i,(a,b) in enumerate(zip(sec,sec[1:])):
        slope=(a*steps[i+1]+b*steps[i])/(steps[i]+steps[i+1])
        cap=1.78*min(abs(a),abs(b))
        rates.append(0 if a*b<=0 else max(-cap,min(cap,slope)))
      return rates+[sec[-1]]
    self.d=[collect(y) for y in self.y]

  def __call__(self,v):
    r=min(len(self.x)-1,max(1,bisect_left(self.x,v)))
    l=r-1
    step=self.x[r]-self.x[l]
    t=bound((v-self.x[l])/step)
    return tuple((1-t)**2*((1+2*t)*y[l]+step*t*d[l])+
                 t*t*((3-2*t)*y[r]-(1-t)*step*d[r])
                 for y,d in zip(self.y,self.d))


def start():
  bpy.ops.wm.read_factory_settings(use_empty=True)
  bpy.context.scene.unit_settings.system='METRIC'
  from dyes import silk
  silk.cache_clear()


def item(label):
  coll=bpy.data.collections.new('04'+label)
  bpy.context.scene.collection.children.link(coll)
  return coll


def patch(collection,name,points,faces,colour,**metadata):
  mesh=bpy.data.meshes.new(name)
  mesh.from_pydata([point(p) for p in points],[],faces)
  mesh.materials.append(colour)
  for poly in mesh.polygons:
    poly.use_smooth=True
  mesh.update()
  ob=bpy.data.objects.new(name,mesh)
  collection.objects.link(ob)
  ob['part']=collection.name
  for k,v in metadata.items():
    ob[k]=v
  return ob


def grid(collection,name,rows,colour,*,join=False,reverse=False,caps=False,**meta):
  """A horizontal first direction, then a row direction. Explicit winding."""
  m=len(rows[0])
  assert all(len(row)==m for row in rows)
  cells=[]
  for r in range(len(rows)-1):
    for c in range(m-1+int(join)):
      i=r*m+c
      j=r*m+(c+1)%m
      cells.append((i,j,j+m,i+m))
  if caps:
    assert join
    cells.append(tuple(reversed(range(m))))
    cells.append(tuple(range((len(rows)-1)*m,len(rows)*m)))
  if reverse:
    cells=[cell[::-1] for cell in cells]
  return patch(collection,name,[p for row in rows for p in row],cells,colour,**meta)


def line(coll,name,pts,radius,material,*,widths=None,count=8,**meta):
  """Parallel-transport the cross section rather than twisting at a corner."""
  spine=[Vector(p) for p in pts]
  rows=[]
  radial=None
  for i,at in enumerate(spine):
    direction=(spine[min(i+1,len(pts)-1)]-spine[max(i-1,0)]).normalized()
    if radial is None:
      radial=direction.orthogonal().normalized()
    second=direction.cross(radial).normalized()
    radial=second.cross(direction).normalized()
    width=radius if widths is None else radius*widths[i]
    rows.append([tuple(at+width*(cos(2*pi*t)*radial+sin(2*pi*t)*second))
                 for t in ticks(count,True)])
  # The switch from (x,down,ahead) to Blender (x,-ahead,-down) reverses winding.
  return grid(coll,name,rows,material,join=True,caps=True,reverse=True,**meta)


def ink(coll,src,amount,shade='#311936',*,scale=None):
  from dyes import silk
  mesh=src.data
  width=amount*U
  pts=[chart(v.co+v.normal*width*(scale(v) if scale else 1)) for v in mesh.vertices]
  faces=[tuple(reversed(f.vertices)) for f in mesh.polygons]
  return patch(coll,src.name+'.ink',pts,faces,silk(shade),ink=src.name)
