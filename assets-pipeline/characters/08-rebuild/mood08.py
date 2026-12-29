"""Aki's independent eyes and mouth keys. The source is her own S158 face."""
import bpy
import numpy as np
from grid08 import gate,spot
from rack08 import prepare
from stare import make,POSES,L,M

KEYS={
  'CheckL':(L(side=.848),M()),
  'CheckR':(L(side=-.848),M()),
  'Shut':POSES['blink'],
  'Line':POSES['set'],
  'Snap':(POSES['snap'][0],M()),
  'Wide':(POSES['caught'][0],M()),
  'Heavy':(L(worn=.81,cut=.11),M()),
  'Cheer':(POSES['cheer'][0],M()),
  'Doubt':(POSES['unsure'][0],M()),
  'Breath':(L(),POSES['breathe'][1]),
  'Exhale':(L(),POSES['purse'][1]),
  'Grit':(L(),POSES['snap'][1]),
  'Smile':(L(),POSES['smile'][1]),
  'Shout':(L(),POSES['cheer'][1]),
  'Twist':(L(),POSES['unsure'][1]),
}


def position(ob):
  buf=np.empty(3*len(ob.data.vertices),dtype=np.float32)
  ob.data.vertices.foreach_get('co',buf)
  return buf


def sample():
  POSES.update(KEYS)
  result={}
  for key in KEYS:
    prepare()
    make('face',key)
    result[key]={o.name:position(o) for o in bpy.context.scene.objects}
  return result


def acting(t):
  def bump(s,w):return spot(t-s,w)
  def pulse(s):return gate(t,s-5.,s)*gate(t,s+5.,s)
  return {
    'CheckR':.82*bump(9.,4.),'Shut':pulse(17.)+pulse(79.),
    'Snap':.83*bump(28.,8.),'Grit':.94*bump(28.,7.8),
    'Line':.601*bump(40.,5.),'CheckL':.662*bump(42.,5.),
    'Exhale':.842*bump(39.,5.6),'Wide':.61*bump(51.,4.),
    'Breath':.637*bump(54.,4.)+.878*bump(73.,4.1),
    'Doubt':.619*bump(61.,5.),'Twist':.827*bump(62.,4.7),
    'Heavy':.716*bump(72.,4.5),'Cheer':.98*bump(92.,3.3),
    'Shout':.938*bump(92.,3.),'Smile':.836*bump(85.,4.7),
  }


def record(samples):
  used=set()
  for ob in bpy.context.scene.objects:
    if ob.get('bundle08')!='face':continue
    base=position(ob)
    for key,parts in samples.items():
      values=parts[ob.name]
      assert values.size==base.size,(key,ob.name)
      if np.max(np.abs(base-values))<1e-7:continue
      if not ob.data.shape_keys:ob.shape_key_add(name='Basis')
      shape=ob.shape_key_add(name=key,from_mix=False)
      shape.data.foreach_set('co',values)
      used.add(key)
      for t in range(0,101,2):
        shape.value=acting(t)[key]
        shape.keyframe_insert('value',frame=t,group='Aki')
      shape.value=.0
    if ob.data.shape_keys:
      ob.data.shape_keys.animation_data.action.name='Acting '+ob.name
  assert used==KEYS.keys(),used^KEYS.keys()
  print('EXPRESSION',len(used),sorted(used))
