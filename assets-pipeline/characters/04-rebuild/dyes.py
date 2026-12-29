"""Unlit two-colour cloth, and a hand-specified field of protected face light."""
from functools import cache
import bpy


def linear(hexcode):
  assert len(hexcode)==7 and hexcode.startswith('#')
  def convert(channel):
    a=int(channel,16)/255
    return a/12.92 if a<.04045 else ((a+.055)/1.055)**2.4
  return tuple(convert(hexcode[i:i+2]) for i in range(1,7,2))+(1.,)


@cache
def silk(base,low=None,face=False):
  material=bpy.data.materials.new('Ren '+base+' '+(low or ''))
  material['paint']=base
  material['shade']=low or base
  material.diffuse_color=linear(base)
  material.use_backface_culling=True
  material.use_nodes=True
  tree=material.node_tree
  tree.nodes.clear()
  bind=tree.links.new
  def block(kind,x,y):
    node=tree.nodes.new('ShaderNode'+kind)
    node.location=(216*x,184*y)
    return node
  geo=block('NewGeometry',-6,1)
  flat=block('Emission',1,0)
  flat.inputs['Color'].default_value=linear(base)
  if low:
    light=block('VectorMath',-5,1)
    light.operation='DOT_PRODUCT'
    light.inputs[1].default_value=(.38,-.56,.736)
    bind(geo.outputs['Normal'],light.inputs[0])
    mask=block('MapRange',-4,1)
    mask.interpolation_type='SMOOTHSTEP'
    mask.inputs[1].default_value=.0 if face else -.145
    mask.inputs[2].default_value=.46 if face else .205
    bind(light.outputs['Value'],mask.inputs[0])
    mix=block('MixRGB',0,0)
    mix.inputs[1].default_value=linear(low)
    mix.inputs[2].default_value=linear(base)
    if face:
      painted=block('VertexColor',-4,-1)
      painted.layer_name='FaceLight'
      lift=block('MixRGB',-2,1)
      lift.inputs[2].default_value=(1,1,1,1)
      bind(painted.outputs['Color'],lift.inputs[0])
      bind(mask.outputs['Result'],lift.inputs[1])
      bind(lift.outputs[0],mix.inputs[0])
    else:
      bind(mask.outputs['Result'],mix.inputs[0])
    bind(mix.outputs[0],flat.inputs['Color'])
  clear=block('BsdfTransparent',1,-1)
  gate=block('MixShader',2,0)
  bind(geo.outputs['Backfacing'],gate.inputs[0])
  bind(flat.outputs[0],gate.inputs[1])
  bind(clear.outputs[0],gate.inputs[2])
  bind(gate.outputs[0],block('OutputMaterial',3,0).inputs['Surface'])
  return material
