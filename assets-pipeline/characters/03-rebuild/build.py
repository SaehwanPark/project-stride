"""Review one new body part in Mina's own coordinates."""
from pathlib import Path
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from drafting import BASE,reset
from studio import print_page,save
import body
import hands
import shorts
import legs


def attach(basename):
  with bpy.data.libraries.load(str(BASE/(basename+'.blend'))) as (src,dst):
    dst.collections=[s for s in src.collections if s.startswith('03')]
  for group in dst.collections:
    bpy.context.scene.collection.children.link(group)


STEPS={'neck':body.neck}
SETTINGS={'neck':((0,90,180,-37,-90),(0,131,0),241,251,311)}


STEPS['tops']=body.shirt
SETTINGS['tops']=((0,41,90,180,-112),(0,265,0),251,335,317)


STEPS['arms']=body.arms
SETTINGS['arms']=((0,90,180,-51),(0,272,0),356,436,362)


STEPS['palm']=hands.palms
SETTINGS['palm']=((0,38,90,157,-93),(134,477,12),82,115,227)


STEPS['thumb']=hands.thumbs
SETTINGS['thumb']=((0,46,93,-30),(134,489,12),81,106,230)


STEPS['digits']=hands.fingers
SETTINGS['digits']=((0,47,87,151,-79),(134,495,12),88,131,247)


STEPS['shorts']=shorts.shorts
SETTINGS['shorts']=((0,47,90,180,-143),(0,439,0),334,251,341)


STEPS['legs']=legs.legs
SETTINGS['legs']=((0,90,180,-46),(0,610,0),292,451,342)


STEPS['athlete']=lambda:None
SETTINGS['athlete']=((0,90,180,-35),(0,413,0),399,867,383)


def review(name,options,folder):
  reset()
  for key,fn in STEPS.items():
    fn()
    if key==name:
      break
  assert key==name,name
  folder.mkdir(parents=True,exist_ok=True)
  save(folder/(name+'.blend'),'parts' in options)
  if 'fit' in options:
    attach('ready')
    attach('tied')
  if 'hand' in options:
    for ob in tuple(bpy.context.scene.objects):
      zone=bpy.data.objects[ob['ink']] if ob.get('ink') else ob
      if zone.get('side')!='L':
        for group in tuple(ob.users_collection):
          group.objects.unlink(ob)
  spec=SETTINGS[name]
  print_page(folder/(name+'.png'),*spec,clay='clay' in options)


if __name__=='__main__':
  dest,stage,*opts=sys.argv[sys.argv.index('--')+1:]
  review(stage,opts,Path(dest))
