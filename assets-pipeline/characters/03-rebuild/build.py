"""Review one new body part in Mina's own coordinates."""
from pathlib import Path
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from drafting import BASE,reset
from studio import print_page,save
import body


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
  spec=SETTINGS['full' if 'full' in options else name]
  print_page(folder/(name+'.png'),*spec,clay='clay' in options)


if __name__=='__main__':
  dest,stage,*opts=sys.argv[sys.argv.index('--')+1:]
  review(stage,opts,Path(dest))
