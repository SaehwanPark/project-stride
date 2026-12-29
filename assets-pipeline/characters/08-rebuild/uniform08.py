"""Build the competition layers separately and proof them on the athlete."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from rack08 import prepare,verify,store,load,page,entrypoint
import collar08

TOP=['W']
BOTTOM=['H0']
SOCK=['H5L','H5R']
GLOVE=[name+k for name in ('Z','F0','F1','F2','F3','F4','Nail') for k in ('L','R')]
EXCLUDE=TOP+BOTTOM+GLOVE+SOCK


def make(stage):
  collar08.draw()
  if stage=='neck':return
  raise KeyError(stage)


def build(out,stage,save=''):
  prepare()
  make(stage)
  if save=='parts':store(out,stage,True)
  verify(160)
  skip=[] if stage=='neck' else TOP
  load('body',skip)
  verify(159)
  verify(158)
  load('hair')
  load('face')
  file=out/(stage+'.png')
  if stage=='neck':return page(file,[0.,(42.,-16.),90.,180.],(0.,114.,0.),(208.,200.),px=319)
  page(file,[0.,34.45,90.,180.],(0.,283.,.0),(317.,306.),px=348)


if __name__=='__main__':entrypoint(build)
