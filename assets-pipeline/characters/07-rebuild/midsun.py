"""Two cel colours per surface, with a local light floor on the cheeks."""
import bpy
import numpy as np


def tone(hexcode):
  a=[int(hexcode[i:i+2],16)/255. for i in (1,3,5)]
  return np.array([x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in a])


def layer(obj,name,values):
  data=obj.data.color_attributes.new(name,'FLOAT_COLOR','POINT').data
  array=np.ones((len(data),4),dtype='f')
  array[:,:3]=np.asarray(values).reshape(len(data),-1)
  data.foreach_set('color',array.ravel())


def hues(obj,rows):
  day,night=zip(*rows)
  layer(obj,'Satin',day)
  layer(obj,'SatinDark',night)


def paint(light,dark=None,style='matte'):
  dark=dark or light
  label=' '.join((style,light,dark))
  if library:=bpy.data.materials.get(label):return library
  m=bpy.data.materials.new(label)
  m['paint']=light
  m['shade']=dark
  m.diffuse_color=(*tone(light),1.)
  m.use_nodes=True
  m.use_backface_culling=True
  tree=m.node_tree
  tree.nodes.clear()
  connect=tree.links.new
  def make(kind,x,y):
    n=tree.nodes.new(kind)
    n.location=(x,y)
    return n
  def vertex(key,y):
    attr=make('ShaderNodeVertexColor',-450,y)
    attr.layer_name=key
    return attr.outputs[0]
  geo=make('ShaderNodeNewGeometry',-920,450)
  sun=make('ShaderNodeVectorMath',-700,500)
  sun.operation='DOT_PRODUCT'
  sun.inputs[1].default_value=(.397,-.41,.821)
  connect(geo.outputs['Normal'],sun.inputs[0])
  fall=make('ShaderNodeMapRange',-442,493)
  fall.interpolation_type='SMOOTHSTEP'
  fall.inputs['From Min'].default_value=.0 if style=='cheek' else -.145
  fall.inputs['From Max'].default_value=.46 if style=='cheek' else .205
  connect(sun.outputs['Value'],fall.inputs[0])
  blend=make('ShaderNodeMixRGB',39,143)
  if style=='cheek':
    minimum=make('ShaderNodeMixRGB',-192,474)
    minimum.inputs[2].default_value=(1.,1.,1.,1.)
    connect(vertex('FaceLight',720),minimum.inputs[0])
    connect(fall.outputs[0],minimum.inputs[1])
    connect(minimum.outputs[0],blend.inputs[0])
  else:
    connect(fall.outputs[0],blend.inputs[0])
  if style in ('wash','cheek'):
    connect(vertex('Satin',-165),blend.inputs[2])
    connect(vertex('SatinDark',22),blend.inputs[1])
  else:
    blend.inputs[2].default_value=(*tone(light),1.)
    blend.inputs[1].default_value=(*tone(dark),1.)
  lightnode=make('ShaderNodeEmission',246,115)
  connect(blend.outputs[0],lightnode.inputs[0])
  mix=make('ShaderNodeMixShader',486,215)
  connect(geo.outputs['Backfacing'],mix.inputs[0])
  connect(lightnode.outputs[0],mix.inputs[1])
  connect(make('ShaderNodeBsdfTransparent',250,-64).outputs[0],mix.inputs[2])
  connect(mix.outputs[0],make('ShaderNodeOutputMaterial',705,217).inputs[0])
  return m
