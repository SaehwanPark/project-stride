"""Two-tone pigment, vertex fields and a protected facial plane for Kai."""
from functools import cache
from mathutils import Vector

import bpy


@cache
def tone(ink):
  rgb=[int(ink[i:i+2],16)/255 for i in [1,3,5]]
  return Vector([(u/12.92 if u<=.04045 else ((u+.055)/1.055)**2.4) for u in rgb]+[1])


def tint(o,name,colours):
  layer=o.data.color_attributes.new(name=name,type='FLOAT_COLOR',domain='POINT')
  layer.data.foreach_set('color',[x for c in colours for x in c])


def stroke(o,rows,sample):
  light=[]
  dark=[]
  for r,row in enumerate(rows):
    for i,p in enumerate(row):
      lit,shade=sample(r,i,p)
      light.append(lit)
      dark.append(shade)
  tint(o,'Satin',light)
  tint(o,'SatinDark',dark)


@cache
def paint(base,low=None,style='flat'):
  key=base+' '+(low or base)+' '+style
  m=bpy.data.materials.new(key)
  m.diffuse_color=tone(base)
  m['paint']=base
  m['shade']=low or base
  m.use_nodes=True
  nt=m.node_tree
  nt.nodes.clear()
  def block(kind,x,y):
    node=nt.nodes.new('ShaderNode'+kind)
    node.location=(x*231,y*192)
    return node
  wire=nt.links.new
  geo=block('NewGeometry',-6,2)
  fill=block('Emission',-1,1)
  if low:
    sun=block('VectorMath',-5.1,1)
    sun.operation='DOT_PRODUCT'
    sun.inputs[1].default_value=(-.426,-.381,.821)
    wire(geo.outputs['Normal'],sun.inputs[0])
    light=block('MapRange',-4,1)
    light.interpolation_type='SMOOTHSTEP'
    light.inputs[1].default_value=0 if style=='face' else -.145
    light.inputs[2].default_value=.46 if style=='face' else .205
    wire(sun.outputs['Value'],light.inputs[0])
    blend=block('MixRGB',-2,1)
    if style=='face':
      plane=block('VertexColor',-4,3)
      plane.layer_name='FaceLight'
      soft=block('MixRGB',-3,2)
      soft.inputs[2].default_value=(1,1,1,1)
      wire(plane.outputs[0],soft.inputs[0])
      wire(light.outputs[0],soft.inputs[1])
      wire(soft.outputs[0],blend.inputs[0])
    else:
      wire(light.outputs[0],blend.inputs[0])
    if style=='brush':
      for i,k in enumerate(('SatinDark','Satin')):
        prop=block('VertexColor',-3,-i)
        prop.layer_name=k
        wire(prop.outputs[0],blend.inputs[i+1])
    else:
      blend.inputs[1].default_value=tone(low)
      blend.inputs[2].default_value=tone(base)
    wire(blend.outputs[0],fill.inputs[0])
  else:
    fill.inputs[0].default_value=tone(base)
  hollow=block('BsdfTransparent',-1,-1)
  front=block('MixShader',0,0)
  wire(geo.outputs['Backfacing'],front.inputs[0])
  wire(fill.outputs[0],front.inputs[1])
  wire(hollow.outputs[0],front.inputs[2])
  wire(front.outputs[0],block('OutputMaterial',1,0).inputs[0])
  return m
