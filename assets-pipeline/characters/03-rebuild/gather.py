"""Check the locks on the accepted head. Save editable hair only."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))

import bpy
from drafting import BASE,reset
from studio import print_page,save
from tresses import base,mantle
from temple import tucked,gather,comb
from fringe import left,cheek,centre,traces
from barrette import clip,tie
from estuary import sweep,hook,returning,ripples

LAYERS={
  'crown':base, 'nape':mantle, 'tucked':tucked, 'neck':gather, 'comb':comb,
  'left':left, 'side':cheek, 'centre':centre, 'thread':traces, 'pin':clip,
  'tie':tie, 'outside':sweep, 'hook':hook, 'low':returning, 'tied':ripples,
}


def load_head():
  with bpy.data.libraries.load(str(BASE/'ready.blend')) as (source,target):
    target.collections=[s for s in source.collections if s.startswith('03')]
  assert len(target.collections)==10
  for collection in target.collections:
    bpy.context.scene.collection.children.link(collection)


if __name__=='__main__':
  dest,stage,*opts=sys.argv[sys.argv.index('--')+1:]
  folder=Path(dest)
  folder.mkdir(exist_ok=True,parents=True)
  reset()
  for name,draw in LAYERS.items():
    draw()
    if name==stage:
      break
  else:
    raise KeyError(stage)
  save(folder/(stage+'.blend'),'parts' in opts)
  load_head()
  angles=(0,40,90,-43) if 'brow' in opts else (0,90,180,-90)
  if 'turn' in opts:
    angles=(49,126,-147,-28)
  print_page(folder/(stage+'.png'),angles,(0,93,-11),206,194,386)
