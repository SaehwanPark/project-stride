"""Anatomy proofs and practice kit, before the competition layers."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from rack08 import entrypoint,prepare,verify,load,page,store
import throat08


def make(stage):
  throat08.draw()
  if stage=='neck':return
  raise KeyError(stage)


def portrait():
  verify(158)
  verify(159)
  load('face')
  load('hair')


def build(out,stage,save=''):
  prepare()
  make(stage)
  if save=='parts':store(out,stage,True)
  portrait()
  file=out/(stage+'.png')
  if stage=='neck':
    return page(file,[.0,90.,(120.,-19.),180.],(0.,111.,.0),(200.,216.),px=309)
  page(file,[.0,34.45,90.,180.],(0.,218.,.0),(334.,435.),px=342)


if __name__=='__main__':entrypoint(build)
