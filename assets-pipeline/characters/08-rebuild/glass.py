"""Aki's bob and single clasp. Store the hair before bringing in the head."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from rack08 import prepare,store,verify,load,page,entrypoint
import bob08


def make(stage):
  bob08.draw()
  if stage=='cap':return
  bob08.nape()
  if stage=='nape':return
  import cup08
  cup08.fall()
  if stage=='rear':return
  cup08.light()
  if stage=='gleam':return
  import blunt08
  blunt08.fringe()
  if stage=='bang':return
  blunt08.lights()
  if stage=='light':return
  import curl08
  curl08.draw()
  if stage=='temple':return
  curl08.arch()
  if stage=='arch':return
  curl08.shine()
  if stage=='satin':return
  import air08
  air08.draw()
  if stage=='wisps':return
  import bar08
  bar08.draw()
  if stage in ('clasp','hair'):return
  raise KeyError(stage)


def build(out,stage,save=''):
  prepare()
  make('hair' if stage in ('back','drive') else stage)
  if save=='parts':store(out,stage,True)
  verify(158)
  if stage=='drive':
    import stare
    stare.make('face','snap')
    return page(out/'drive.png',[(.0,-16.),(54.,4.),(-34.45,2.),(-79.,11.)],
                (.0,83.,.0),(180.,179.),px=339)
  load('face')
  if stage=='back':
    return page(out/'back.png',[(-90.,.0),(-133.,8.),(162.,24.),(120.,-21.)],
                (.0,81.,.0),(192.,189.),px=342)
  page(out/(stage+'.png'),[.0,34.45,90.,180.],(.0,82.,.0),(181.,175.),px=343)


if __name__=='__main__':entrypoint(build)
