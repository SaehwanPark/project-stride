"""Ren's raised, three-loop hair. Store only the newly made parts."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))

from draft import start
from printroom import save,plate,pull
import crown
import fringe


def shape(stage):
  crown.build()
  if stage=='swept':
    return
  crown.fans()
  if stage=='nape':
    return
  fringe.build()
  if stage=='brow':
    return
  fringe.trail("L",1)
  if stage=='left':
    return
  fringe.trail("R",-1)
  if stage=='frame':
    return
  raise KeyError(stage)


def run(out,stage,opts):
  start()
  shape(stage)
  save(out/(stage+'.blend'),'parts' in opts)
  pull('head')
  if 'high' in opts:
    plate(out/(stage+'.png'),(0,99,0),193,220,(0,98,180,-47),361,tilt=38)
  elif 'wide' in opts:
    plate(out/(stage+'.png'),(0,98,-9),173,201,(0,43,90,137,180),350)
  else:
    plate(out/(stage+'.png'),(0,127,9),129,144,(0,42,90,140,180),291)


if __name__=='__main__':
  root,stage,*opts=sys.argv[sys.argv.index('--')+1:]
  run(Path(root),stage,opts)
