"""05 drawing units. x across from 263, y down the page, z ahead from 565.
The track is at y=1002. The athlete's left is positive x.
"""
from bisect import bisect_right
from functools import reduce
from math import pi,cos,sin,sqrt
from pathlib import Path
from mathutils import Vector

import bpy

HERE=Path(__file__).resolve().parent
UNIT=.001856
GROUND=1002
SIDES=(('R',-1),('L',1))


def world(p):
  x,y,z=p
  return Vector((x,-z,GROUND-y))*UNIT


def drawing(v):
  return v.x/UNIT,GROUND-v.z/UNIT,-v.y/UNIT


def even(n):
  return [i/n for i in range(n+1)]


def saturate(v):
  return min(1,max(0,v))


def ease(t,a,b):
  f=saturate((t-a)/(b-a))
  return f*f*(3-2*f)


def blend(t,a,b):
  return a+t*(b-a)


def path(control,t):
  q=[Vector(p) for p in control]
  while len(q)>1:
    q=[a.lerp(b,t) for a,b in zip(q,q[1:])]
  return q[0]


def soft(a,p):
  return abs(a)**p if a>=0 else -abs(a)**p


class Rail:
  """A C1 nonuniform curve through the marks. Limit slopes at local extrema."""
  def __init__(self,data):
    self.time=[p[0] for p in data]
    self.control=[p[1:] for p in data]
    self.spans=[b-a for a,b in zip(self.time,self.time[1:])]
    assert min(self.spans)>0
    delta=[[(b-a)/d for a,b in zip(p,q)] for p,q,d in
           zip(self.control,self.control[1:],self.spans)]
    self.rates=[delta[0]]
    for i in range(1,len(delta)):
      r=self.spans[i]/self.spans[i-1]
      self.rates.append([(1+r)/(r/a+1/b) if a*b>0 else 0
                         for a,b in zip(delta[i-1],delta[i])])
    self.rates.append(delta[-1])

  def __call__(self,u):
    k=max(0,min(bisect_right(self.time,u)-1,len(self.spans)-1))
    h=self.spans[k]
    t=saturate((u-self.time[k])/h)
    s=1-t
    return tuple((a*(1+2*t)+d*h*t)*s*s+(b*(1+2*s)-e*h*s)*t*t
                 for a,b,d,e in zip(self.control[k],self.control[k+1],self.rates[k],self.rates[k+1]))


def blank():
  from lacquer import paint
  bpy.ops.wm.read_factory_settings(use_empty=True)
  paint.cache_clear()
  bpy.context.scene.unit_settings.system='METRIC'


def piece(label):
  name='05'+label
  assert bpy.data.collections.get(name) is None,name
  c=bpy.data.collections.new(name)
  bpy.context.scene.collection.children.link(c)
  return c


def mesh(c,name,p,indices,mat,**tags):
  assert bpy.data.objects.get(name) is None,name
  block=bpy.data.meshes.new(name)
  block.from_pydata(p,[],indices,shade_flat=False)
  block.materials.append(mat)
  block.update()
  obj=bpy.data.objects.new(name,block)
  c.objects.link(obj)
  obj['part']=c.name
  for key,value in tags.items():
    obj[key]=value
  return obj


def cloth(c,name,rows,mat,*,wrap=False,seal=False,inward=False,**tags):
  n=len(rows[0])
  assert all(len(row)==n for row in rows),name
  last=(len(rows)-1)*n
  faces=[]
  for r in range(0,last,n):
    for i in range(n if wrap else n-1):
      v=(i+1)%n
      faces.append((r+i,r+v,r+v+n,r+i+n))
  if seal:
    assert wrap
    faces.extend([tuple(reversed(range(n))),tuple(range(last,last+n))])
  if inward:
    faces=[f[::-1] for f in faces]
  return mesh(c,name,[world(p) for row in rows for p in row],faces,mat,**tags)


def keyline(c,obj,size,shade):
  from lacquer import paint
  points=[v.co+v.normal*(size*UNIT) for v in obj.data.vertices]
  faces=[tuple(reversed(f.vertices)) for f in obj.data.polygons]
  return mesh(c,obj.name+'.rim',points,faces,paint(shade),ink=obj.name)


def cord(c,name,spine,width,mat,*,n=9,twist=0,**tags):
  """Parallel-transport a pen nib along the 3D strand. Width may vary per sample."""
  guide=[Vector(p) for p in spine]
  size=[width]*len(spine) if isinstance(width,(int,float)) else width
  assert len(size)==len(guide)
  bands=[]
  for k,p in enumerate(guide):
    along=(guide[min(k+1,len(guide)-1)]-guide[max(0,k-1)]).normalized()
    if k==0:
      axis=along.orthogonal().normalized()
    else:
      axis=last.rotation_difference(along)@axis
    other=along.cross(axis).normalized()
    across,thick=size[k] if isinstance(size[k],tuple) else (size[k],size[k])
    angles=[2*pi*i/n+twist for i in range(n)]
    bands.append([p+axis*(across*cos(a))+other*(thick*sin(a)) for a in angles])
    last=along
  # Drawing x,y,z -> x,-z,-y has reversed orientation.
  return cloth(c,name,bands,mat,wrap=True,seal=True,inward=True,**tags)
