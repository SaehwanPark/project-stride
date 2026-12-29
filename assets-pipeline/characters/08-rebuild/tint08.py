"""Opaque dual swatches for 08. Shade the face through its own lighting mask."""
import bpy
import numpy as np


def rgb(code):
  s=np.frombuffer(bytes.fromhex(code.lstrip('#')),dtype=np.uint8)/255.
  return np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4)


def field(ob,name,colours):
  size=len(ob.data.vertices)
  points=np.ones((size,4),dtype=np.float32)
  points[:,:3]=np.array(colours).reshape(size,-1)
  channel=ob.data.color_attributes.new(name,'FLOAT_COLOR','POINT')
  channel.data.foreach_set('color',points.flatten())


def tints(ob,light,dark):
  field(ob,'Satin',light)
  field(ob,'SatinDark',dark)


def cell(day,night='',kind='solid'):
  night=night or day
  name=f'08 {day} {night} {kind}'
  if name in bpy.data.materials:return bpy.data.materials[name]
  ink=bpy.data.materials.new(name)
  ink['paint']=day
  ink['shade']=night
  ink.diffuse_color=(*rgb(day),1.)
  ink.use_backface_culling=True
  ink.use_nodes=True
  graph=ink.node_tree
  graph.nodes.clear()
  link=graph.links.new

  def node(factory,x,y):
    n=graph.nodes.new('ShaderNode'+factory)
    n.location=(x,y)
    return n

  def attribute(label,x,y):
    n=node('VertexColor',x,y)
    n.layer_name=label
    return n.outputs['Color']

  def fade(a,b,w,x,y):
    n=node('MixRGB',x,y)
    for slot,value in enumerate([w,a,b]):
      if isinstance(value,bpy.types.NodeSocket):link(value,n.inputs[slot])
      else:n.inputs[slot].default_value=(*rgb(value),1.)
    return n.outputs[0]

  view=node('NewGeometry',-1010,70)
  dot=node('VectorMath',-803,134)
  dot.operation='DOT_PRODUCT'
  dot.inputs[1].default_value=(.409,-.488,.771)
  link(view.outputs['Normal'],dot.inputs[0])
  light=node('MapRange',-591,194)
  light.interpolation_type='SMOOTHSTEP'
  light.inputs[1].default_value=.0 if kind=='head' else -.145
  light.inputs[2].default_value=.46 if kind=='head' else .205
  link(dot.outputs['Value'],light.inputs[0])
  w=light.outputs[0]
  if kind=='head':
    white=attribute('FaceLight',-540,483)
    w=fade(w,'#FFFFFF',white,-277,230)
  a,b=night,day
  if kind in ('wash','head'):
    a=attribute('SatinDark',-292,-82)
    b=attribute('Satin',-292,-264)
  tint=fade(a,b,w,6,34)
  emit=node('Emission',220,90)
  link(tint,emit.inputs[0])
  single=node('MixShader',444,85)
  link(view.outputs['Backfacing'],single.inputs[0])
  link(emit.outputs[0],single.inputs[1])
  link(node('BsdfTransparent',182,-150).outputs[0],single.inputs[2])
  link(single.outputs[0],node('OutputMaterial',680,100).inputs[0])
  return ink
