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
  import bibshort08
  bibshort08.draw()
  if stage=='shorts':return
  bibshort08.seams()
  if stage=='join':return
  bibshort08.sides()
  if stage=='edge':return
  bibshort08.bands()
  if stage=='grip':return
  import glove08
  glove08.draw()
  if stage=='gauntlet':return
  glove08.back()
  if stage=='dorsum':return
  glove08.fingers()
  if stage=='cover':return
  glove08.palms()
  if stage=='palm':return
  glove08.pads()
  if stage=='padding':return
  import sock08
  sock08.draw()
  if stage=='plum':return
  sock08.draw_leg('R',-1)
  if stage=='white':return
  sock08.welt()
  if stage=='welt':return
  sock08.pink()
  if stage=='pink':return
  sock08.mint()
  if stage in ('mint','kit'):return
  raise KeyError(stage)


def build(out,stage,save=''):
  prepare()
  make(stage)
  if save=='parts':store(out,stage,True)
  skip=[] if stage=='neck' else TOP
  top=stage in ('neck','shell','hem','yoke','inserts','tape','sleeve','gusset','stitch','front','back')
  if not top:skip=skip+BOTTOM
  bottoms=stage in ('shorts','join','edge','grip')
  if not (top or bottoms):skip=skip+GLOVE
  socks=stage in ('plum','white','welt','pink','mint','kit')
  if socks:skip=skip+(['H5L'] if stage=='plum' else SOCK)
  fit(skip,stage not in ('neck','shell','hem','yoke','inserts','tape'))
  verify(159)
  verify(158)
  load('hair')
  load('face')
  file=out/(stage+'.png')
  if stage=='neck':return page(file,[0.,(42.,-16.),90.,180.],(0.,114.,0.),(208.,200.),px=319)
  if top:return page(file,[0.,34.45,90.,180.],(0.,283.,.0),(317.,306.),px=348)
  if bottoms:return page(file,[0.,34.45,90.,180.],(0.,461.,.0),(392.,260.),px=358)
  if stage=='kit':return page(file,[0.,34.45,90.,180.],(0.,474.,.0),(412.,965.),px=349)
  if socks:return page(file,[0.,34.45,145.,180.],(0.,781.,.0),(292.,322.),px=345)
  import bpy
  for ob in bpy.context.scene.objects:
    if ob['piece'] not in ('G1L','G2L','G3L','G4L','G5L','YL'):ob.hide_render=True
  page(file,[.0,55.,90.,147.,-84.],(156.,508.,26.),(109.,144.),px=234)


if __name__=='__main__':entrypoint(build)
