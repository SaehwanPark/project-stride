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
  raise KeyError(stage)


def build(out,stage,save=''):
  prepare()
  make(stage)
  if save=='parts':store(out,stage,True)
  verify(158)
  load('face')
  page(out/(stage+'.png'),[.0,34.45,90.,180.],(.0,82.,.0),(181.,175.),px=343)


if __name__=='__main__':entrypoint(build)
