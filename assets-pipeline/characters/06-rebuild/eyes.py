"""Shape channels from the unchanged Sora face layouts. No remeshing between expressions."""
import bpy
import numpy as np
from feature import EXPRESSIONS,L,M,draw

EXTRA={
 'blink':(L(shut=1),M()),
 'left':(L(glance=1),M()),
 'right':(L(glance=-1),M()),
 'heels':(L(vertical=-.97),M()),
 'intent':(L(narrow=.28,vertical=.51),M(13.13,116.84,.93,2.41,.56,.11,.0,.51,.91,.38)),
}
NAMES=tuple(name for name in {**EXPRESSIONS,**EXTRA} if name!='still')
PHRASE={
 'smile':(0,5,12),'grin':(7,14,22),'blink':(18,21,25),'left':(23,28,34),
 'heels':(24,30,35),'intent':(24,33,39),'rush':(34,43,53),
 'puff':(45,55,65),'right':(58,66,73),'shock':(60,68,73),
 'stern':(69,74,81),'pant':(76,84,90),'joy':(86,92,97),'wink':(94,98,100)
}


def capture():
  EXPRESSIONS.update(EXTRA)
  layers=[c for c in bpy.context.scene.collection.children if c.name[2:3] in 'ABCDEFGHIJK' and c.name[3]==' ']
  originals={o.name:o for c in layers for o in c.objects}
  assert len(layers)==11
  def coords(obj):
    result=np.empty(3*len(obj.data.vertices),dtype=np.float32)
    obj.data.vertices.foreach_get('co',result)
    return result
  neutral={k:coords(o) for k,o in originals.items()}
  for item in [*layers,*originals.values()]:
    item.name='Hold '+item.name
  for name in NAMES:
    draw('face',name)
    targets=0
    for label,ob in originals.items():
      photo=bpy.data.objects[label]
      stroke=coords(photo)
      assert stroke.shape==neutral[label].shape,(label,name)
      if np.max(abs(stroke-neutral[label]))>1e-7:
        if not ob.data.shape_keys:
          ob.shape_key_add(name='Basis')
        channel=ob.shape_key_add(name=name,from_mix=False)
        channel.data.foreach_set('co',stroke)
        if name in PHRASE:
          for t,value in zip(PHRASE[name],(0.,1.,0.)):
            channel.value=value
            channel.keyframe_insert(data_path='value',frame=t)
        targets+=1
      work=photo.data
      bpy.data.objects.remove(photo,do_unlink=True)
      if not work.users:
        bpy.data.meshes.remove(work)
    for coll in layers:
      draft=bpy.data.collections[coll.name[5:]]
      assert not draft.objects
      bpy.data.collections.remove(draft)
    assert targets>0,name
    print('SHAPE',name,targets)
  for item in [*layers,*originals.values()]:
    item.name=item.name[5:]
  for obj in originals.values():
    keys=obj.data.shape_keys
    if keys and keys.animation_data:
      keys.animation_data.action.name='Signal '+obj.name


def turn(off=False):
  for obj in bpy.context.scene.objects:
    if obj.type!='MESH' or not obj.data.shape_keys:
      continue
    keys=obj.data.shape_keys
    if off and keys.animation_data:
      keys.animation_data_clear()
    for key in keys.key_blocks:
      if key.name!='Basis':
        key.value=0.


def show(**values):
  for obj in bpy.context.scene.objects:
    if obj.type=='MESH' and obj.data.shape_keys:
      for key in obj.data.shape_keys.key_blocks:
        if key.name!='Basis':
          key.value=values.get(key.name,0.)
