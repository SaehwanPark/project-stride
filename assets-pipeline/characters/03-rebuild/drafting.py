"""Mina. Source drawing is 1536 x 1024, centred at 231 in front, 577 in profile.
Draft coordinates (across, down, ahead) put the sole at y=986. One unit is 1/978
of the complete figure. Blender is metric, with +X at the athlete's left.
"""
from bisect import bisect_right
from functools import lru_cache
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

UNIT=1.69/978
BASE=Path(__file__).resolve().parent
DARK='#172039'
SIDE={'L':1,'R':-1}


def world(p):
  x,y,d=p
  return Vector((x*UNIT,-d*UNIT,(986-y)*UNIT))


def drawing(p):
  return p.x/UNIT,986-p.z/UNIT,-p.y/UNIT


def mix(a,b,u):
  return a+(b-a)*u


def ease(a,b,t):
  w=max(0.,min(1.,(t-a)/(b-a)))
  return w*w*(3-2*w)


def along(n):
  return [index/n for index in range(n+1)]


class Curve:
  """Independent cubic Hermite channels with shape-preserving tangents."""
  def __init__(self,rows):
    axes=list(zip(*rows))
    self.stops=axes[0]
    lengths=[b-a for a,b in zip(self.stops,self.stops[1:])]
    assert lengths and min(lengths)>0
    self.guides=list(axes[1:])
    def speeds(values):
      secant=[(b-a)/length for a,b,length in zip(values,values[1:],lengths)]
      def rate(a,b):
        return 0 if a*b<=0 else 2*a*b/(a+b)
      return [secant[0]]+[rate(a,b) for a,b in zip(secant,secant[1:])]+[secant[-1]]
    self.tangent=[speeds(v) for v in self.guides]

  def __call__(self,t):
    i=bisect_right(self.stops,t)-1
    if i<0 or i+1==len(self.stops):
      return tuple(v[0 if i<0 else -1] for v in self.guides)
    length=self.stops[i+1]-self.stops[i]
    u=(t-self.stops[i])/length
    return tuple(mix(v[i],v[i+1],u*u*(3-2*u))+
                 u*(1-u)*length*((1-u)*s[i]-u*s[i+1])
                 for v,s in zip(self.guides,self.tangent))


def linear(code):
  def decode(b):
    c=int(b,16)/255
    return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
  return tuple(decode(code[i:i+2]) for i in (1,3,5))+(1,)


@lru_cache(maxsize=None)
def pigment(paint,shade=None,face=False,opacity=1.):
  mat=bpy.data.materials.new(paint+' '+(shade or ''))
  mat['paint']=paint
  mat['shade']=shade or paint
  mat['opacity']=opacity
  mat.diffuse_color=linear(paint)
  mat.use_backface_culling=True
  mat.use_nodes=True
  ns=mat.node_tree.nodes
  ns.clear()
  def add(kind,column,row=0):
    node=ns.new('ShaderNode'+kind)
    node.location=(column*215,row*165)
    return node
  wire=mat.node_tree.links.new
  geo=add('NewGeometry',-7)
  flat=add('Emission',-1)
  flat.inputs[0].default_value=linear(paint)
  if shade:
    sun=add('VectorMath',-6)
    sun.operation='DOT_PRODUCT'
    wire(geo.outputs['Normal'],sun.inputs[0])
    sun.inputs[1].default_value=(.28,-.61,.74)
    band=add('MapRange',-5)
    band.interpolation_type='SMOOTHSTEP'
    band.inputs[1].default_value=0 if face else -.13
    band.inputs[2].default_value=.46 if face else .24
    wire(sun.outputs['Value'],band.inputs['Value'])
    blend=add('MixRGB',-2)
    blend.inputs[1].default_value=linear(shade)
    blend.inputs[2].default_value=linear(paint)
    wire(blend.outputs[0],flat.inputs[0])
    if face:
      mask=add('VertexColor',-5,-2)
      mask.layer_name='FaceLight'
      lift=add('Math',-3)
      lift.operation='MULTIPLY_ADD'
      neg=add('Math',-4,-1)
      neg.operation='SUBTRACT'
      neg.inputs[0].default_value=1
      wire(band.outputs[0],neg.inputs[1])
      wire(neg.outputs[0],lift.inputs[0])
      wire(mask.outputs[0],lift.inputs[1])
      wire(band.outputs[0],lift.inputs[2])
      wire(lift.outputs[0],blend.inputs[0])
    else:
      wire(band.outputs[0],blend.inputs[0])
  hide=add('BsdfTransparent',-1,-1)
  shell=add('MixShader',0)
  if opacity==1:
    wire(geo.outputs['Backfacing'],shell.inputs[0])
  else:
    veil=add('Math',-2,2)
    veil.operation='MAXIMUM'
    veil.inputs[1].default_value=1-opacity
    wire(geo.outputs['Backfacing'],veil.inputs[0])
    wire(veil.outputs[0],shell.inputs[0])
  wire(flat.outputs[0],shell.inputs[1])
  wire(hide.outputs[0],shell.inputs[2])
  wire(shell.outputs[0],add('OutputMaterial',1).inputs[0])
  return mat


def reset():
  pigment.cache_clear()
  bpy.ops.wm.read_factory_settings(use_empty=True)
  bpy.context.scene.view_settings.view_transform='Standard'


def part(name):
  assert name not in bpy.data.collections,name
  group=bpy.data.collections.new(name)
  bpy.context.scene.collection.children.link(group)
  return group


def model(group,name,points,faces,paint,flip=False,**tags):
  assert name not in bpy.data.objects,name
  data=bpy.data.meshes.new(name)
  data.from_pydata([world(p) for p in points],[],[f[::-1] for f in faces] if flip else faces)
  data.update()
  assert not data.validate(),name
  for poly in data.polygons:
    poly.use_smooth=True
  data.materials.append(pigment(paint) if isinstance(paint,str) else paint)
  ob=bpy.data.objects.new(name,data)
  group.objects.link(ob)
  ob['part']=group.name
  for k,v in tags.items():
    ob[k]=v
  return ob


def surface(group,name,rows,paint,wrap=False,cap=False,**tags):
  """Rows point screen right and run down in drawing order."""
  n=len(rows[0])
  assert all(len(row)==n for row in rows)
  quads=[]
  for r in range(len(rows)-1):
    for c in range(n if wrap else n-1):
      a=r*n+c
      b=r*n+(c+1)%n
      quads.append((a,a+n,b+n,b))
  if cap:
    top=(len(rows)-1)*n
    quads.extend([tuple(range(n)),tuple(range(top+n-1,top-1,-1))])
  return model(group,name,[p for row in rows for p in row],quads,paint,**tags)


def outline(group,ob,amount,paint=DARK):
  mesh=ob.data
  points=[drawing(v.co+v.normal*(amount(v) if callable(amount) else amount)*UNIT)
          for v in mesh.vertices]
  obj=model(group,ob.name+'.line',points,[list(f.vertices) for f in mesh.polygons],
            paint,flip=True,ink=ob.name)
  return obj


def oval(group,name,location,radius,paint,segments=24,bands=14,**tags):
  x,y,d=location
  w,h,f=radius
  layers=[]
  for v in range(bands+1):
    t=pi*(v+.055)/(bands+.11)
    layers.append([(x+w*sin(t)*sin(2*pi*k/segments),y-h*cos(t),
                    d+f*sin(t)*cos(2*pi*k/segments)) for k in range(segments)])
  return surface(group,name,layers,paint,True,True,**tags)


def stroke(g,name,path,project,color,reverse=False,n=32):
  """Vary the ink radius across a smooth trajectory in the drawing plane."""
  fn=Curve([(i,*row) for i,row in enumerate(path)])
  rows=[[],[],[]]
  for t in along(n):
    a=(len(path)-1)*t
    x,y,r=fn(a)
    u,v,_=fn(a-.018)
    c,d,_=fn(a+.018)
    factor=max(.001,r)/max(1e-5,((d-v)**2+(c-u)**2)**.5)
    for row,q in zip(rows,(-1,0,1)):
      row.append(project(x-(d-v)*factor*q,y+(c-u)*factor*q))
  return surface(g,name,rows,color,flip=reverse)
