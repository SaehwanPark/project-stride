"""04 assembly. Load the accepted files, substitute just the four fitting parts."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
import bpy
from draft import start,point,chart,fade
from printroom import save,pull,plate
from dyes import silk

REPLACED=('04T02','04T04L','04T04R','04T07')


def neckline(ob):
  """Pull only the buried edge of the neckline under the facing.

  Includes the collarbone strokes and contour. Keep the center hollow and
  vertical length of the neck. The hand-fitted source remains editable.
  """
  for v in ob.data.vertices:
    x,h,z=chart(v.co)
    fall=fade(183,199,h)*fade(226,207,h)
    tucked=fall*fade(4.31,15.37,abs(x))*fade(1,17,z)
    v.co=point((x,h,z-5.72*tucked))
  ob.data.update()


def make(expression=''):
  start()
  if expression:
    from head import sculpt
    sculpt('head',expression)
  else:
    pull('head')
  pull('tied')
  pull('figure',REPLACED)
  pull('kit')
  pull('aero')
  objects=list(bpy.context.scene.objects)
  groups=list(bpy.context.scene.collection.children)
  assert len(groups)==72
  tags=set()
  for ob in objects:
    assert ob.type=='MESH' and ob.get('part')==ob.users_collection[0].name,ob.name
    if ob['part'].startswith('04T01 '):
      neckline(ob)
    if ob.get('ink'):
      assert ob.get('ink') in bpy.context.scene.objects,ob.name
    if ob.get('contact'):
      tags.add(ob['contact'])
  assert len(tags)==12
  print('ASSEMBLY',len(groups),'parts',len(objects),'meshes')
  for attr in ('Satin','SatinDark','FaceLight'):
    print(attr,sum(attr in m.data.color_attributes for m in objects))
  return objects


def hide(objects):
  gray=silk('#BBBECA','#6E6C75')
  for ob in objects:
    tag=ob['part'].split()[0]
    ob.hide_render=tag[2] in 'ABCDEFGHIJKLMNOPQRS' or tag in ('04U04','04U05')
    if not ob.hide_render:
      for slot in ob.material_slots:
        slot.material=gray


def run(folder,style):
  if style=='ren':
    objects=make()
    save(folder/'ren.blend',False)
    left=min(v.co.z for m in objects if m.get('rubber') for v in m.data.vertices)
    top=max(v.co.z for m in objects if not m.get('ink') for v in m.data.vertices)
    print('FLOOR',left,'HEIGHT',top-left)
    plate(folder/'ren.png',(0,506,0),327,1036,(0,44,90,141,180),327)
  elif style=='shape':
    hide(make())
    plate(folder/'shape.png',(0,575,0),311,887,(138,180,228),276)
  elif style=='seam':
    make()
    plate(folder/'seam.png',(0,206,28),202,116,(0,39,-66,75),381)
  elif style in ('still','effort','smile','joy','winded'):
    make(style)
    plate(folder/(style+'.png'),(0,117,-8),223,230,(0,34.45,90,-44,146),333)
  else:
    raise KeyError(style)


if __name__=='__main__':
  path,style=sys.argv[sys.argv.index('--')+1:]
  run(Path(path),style)
