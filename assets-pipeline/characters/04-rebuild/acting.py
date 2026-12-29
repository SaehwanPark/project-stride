"""04. Alternate drawings sampled on identical topology. Keep the jaw and ink."""
import bpy
import numpy as np
import draft
from head import E,M,TAKES,sculpt

SPECIAL={
  'left':(E(across=1),M()),'right':(E(across=-1),M()),
  'up':(E(below=-1),M()),'down':(E(below=1),M()),
  'inhale':(E(),M(6.14,3.16,-.31,.113,.39,.19,.92)),
  'aim':(E(focus=.864,below=-.45),M())}


def positions(o):
  raw=np.empty(len(o.data.vertices)*3,dtype='f')
  o.data.vertices.foreach_get('co',raw)
  return raw


def atlas():
  result={}
  TAKES.update(SPECIAL)
  for word in TAKES:
    draft.start()
    sculpt('head',word)
    result[word]={o.name:positions(o) for o in bpy.context.scene.objects}
  return result


def draw(atlas,objects):
  neutral=atlas['still']
  pending={o.name:o for o in objects if o['part'][2]<='J'}
  assert set(pending)==set(neutral),set(neutral)^set(pending)
  held=set()
  targets=0
  rows=[k for k in atlas if k!='still']
  for name,ob in pending.items():
    base=neutral[name]
    assert np.allclose(positions(ob),base,atol=.000001),name
    for i,word in enumerate(rows):
      vertices=atlas[word][name]
      if np.max(np.abs(vertices-base))<.0000005:
        continue
      held.add(word)
      targets+=1
      if not ob.data.shape_keys:
        ob.shape_key_add(name='Basis',from_mix=False)
      key=ob.shape_key_add(name=word,from_mix=False)
      key.data.foreach_set('co',vertices)
      focus=5+6*i
      for t,v in [(0,0),(focus-5,0),(focus,1),(focus+5,0),(100,0)]:
        key.value=v
        key.keyframe_insert(data_path='value',frame=t)
    if ob.data.shape_keys:
      bag=ob.data.shape_keys.animation_data.action.layers[0].strips[0].channelbags[0]
      for c in bag.fcurves:
        for p in c.keyframe_points:
          p.interpolation='LINEAR'
  assert held==set(rows)
  print('EXPRESSIONS',len(held),targets,sum(o.data.shape_keys is not None for o in pending.values()))
  print('WORDS',list(enumerate(rows)))


def expression(word):
  for ob in bpy.context.scene.objects:
    if ob.type!='MESH':
      continue
    keys=ob.data.shape_keys
    if keys:
      for key in list(keys.key_blocks)[1:]:
        key.value=float(key.name==word)
