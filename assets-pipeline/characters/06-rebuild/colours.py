"""Day and shade swatches authored in sRGB. Store linear paint on the surface."""
from functools import cache
import bpy
from mathutils import Vector


@cache
def colour(s):
  raw=(int(s[i:i+2],16)/255 for i in (1,3,5))
  return Vector(tuple(t/12.92 if t<=.04045 else ((t+.055)/1.055)**2.4 for t in raw)+(1.,))


def layer(o,key,inks):
  a=o.data.color_attributes.new(name=key,type='FLOAT_COLOR',domain='POINT')
  a.data.foreach_set('color',[v for sample in inks for v in sample])


def gradient(o,recipe):
  day,shade=zip(*recipe)
  layer(o,'Satin',day)
  layer(o,'SatinDark',shade)


@cache
def dye(base,dark=None,mode='paper'):
  material=bpy.data.materials.new('/'.join([base,dark or base,mode]))
  material['paint']=base
  material['shade']=dark or base
  material.diffuse_color=colour(base)
  material.use_nodes=True
  ink=material.node_tree
  ink.nodes.clear()
  def node(kind,x,y):
    n=ink.nodes.new('ShaderNode'+kind)
    n.location=(200*x,150*y)
    return n
  def paint(source,socket):
    if isinstance(source,str):
      socket.default_value=colour(source)
    else:
      ink.links.new(source,socket)
  def field(name,x,y):
    n=node('VertexColor',x,y)
    n.layer_name=name
    return n.outputs['Color']
  geom=node('NewGeometry',-6,0)
  if dark or mode=='ramp':
    direction=node('VectorMath',-4,1)
    direction.operation='DOT_PRODUCT'
    paint(geom.outputs['Normal'],direction.inputs[0])
    direction.inputs[1].default_value=(-.352,-.381,.856)
    cut=node('MapRange',-3,1)
    cut.interpolation_type='SMOOTHSTEP'
    paint(direction.outputs['Value'],cut.inputs[0])
    cut.inputs[1].default_value=0. if mode=='brow' else -.145
    cut.inputs[2].default_value=.46 if mode=='brow' else .205
    if mode=='brow':
      paint(field('FaceLight',-4,-2),cut.inputs[3])
    blend=node('MixRGB',-1.5,1)
    paint(cut.outputs[0],blend.inputs[0])
    paint(field('SatinDark',-3,-2) if mode=='ramp' else dark,blend.inputs[1])
    paint(field('Satin',-3,-4) if mode=='ramp' else base,blend.inputs[2])
    inked=blend.outputs[0]
  else:
    inked=base
  surface=node('Emission',0,1)
  paint(inked,surface.inputs[0])
  back=node('BsdfTransparent',0,-1)
  sides=node('MixShader',2,0)
  paint(geom.outputs['Backfacing'],sides.inputs[0])
  paint(surface.outputs[0],sides.inputs[1])
  paint(back.outputs[0],sides.inputs[2])
  paint(sides.outputs[0],node('OutputMaterial',3,0).inputs['Surface'])
  return material
