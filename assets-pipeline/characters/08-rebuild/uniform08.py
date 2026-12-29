"""Build the competition layers separately and proof them on the athlete."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from rack08 import prepare,verify,store,load,page,entrypoint
import collar08

from wear08 import fit,TOP,BOTTOM,GLOVE,SOCK,EXCLUDE


def make(stage):
  collar08.draw()
  if stage=='neck':return
  import jersey08
  jersey08.draw()
  if stage=='shell':return
  jersey08.hem()
  if stage=='hem':return
  import raglan08
  raglan08.draw()
  if stage=='yoke':return
  raglan08.sides()
  if stage=='inserts':return
  raglan08.tape()
  if stage=='tape':return
  import sleeve08
  sleeve08.draw()
  if stage=='sleeve':return
  sleeve08.gusset()
  if stage=='gusset':return
  sleeve08.bound()
  if stage=='stitch':return
  import bib08
  bib08.draw()
  if stage=='front':return
  bib08.print_kit(-1)
  if stage=='back':return
  raise KeyError(stage)


def build(out,stage,save=''):
  prepare()
  make(stage)
  if save=='parts':store(out,stage,True)
  skip=[] if stage=='neck' else TOP
  fit(skip,stage not in ('neck','shell','hem','yoke','inserts','tape'))
  verify(159)
  verify(158)
  load('hair')
  load('face')
  file=out/(stage+'.png')
  if stage=='neck':return page(file,[0.,(42.,-16.),90.,180.],(0.,114.,0.),(208.,200.),px=319)
  page(file,[0.,34.45,90.,180.],(0.,283.,.0),(317.,306.),px=348)


if __name__=='__main__':entrypoint(build)
