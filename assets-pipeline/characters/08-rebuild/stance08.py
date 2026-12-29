"""Anatomy proofs and practice kit, before the competition layers."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from rack08 import entrypoint,prepare,verify,load,page,store
import throat08


def make(stage):
  throat08.draw()
  if stage=='neck':return
  import top08
  top08.draw()
  if stage=='trunk':return
  import elbow08
  elbow08.draw()
  if stage=='arm':return
  elbow08.lower()
  if stage=='wrist':return
  import palm08
  palm08.draw()
  if stage=='palm':return
  import tips08
  tips08.draw()
  if stage=='one':return
  tips08.add('Index')
  if stage=='two':return
  tips08.add('Middle')
  if stage=='three':return
  tips08.add('Ring')
  if stage=='four':return
  tips08.add('Little')
  if stage=='five':return
  tips08.nails()
  if stage=='nail':return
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
  file=out/(stage+'.png')
  if stage in ('palm','one','two','three','four','five','nail'):
    return page(file,[.0,50.,90.,148.,-90.],(156.,508.,27.),(105.,144.),px=248)
  portrait()
  if stage=='neck':
    return page(file,[.0,90.,(120.,-19.),180.],(0.,111.,.0),(200.,216.),px=309)
  if stage=='trunk':return page(file,[.0,34.45,90.,180.],(0.,218.,.0),(334.,435.),px=342)
  page(file,[.0,34.45,90.,180.],(0.,255.,.0),(385.,514.),px=343)


if __name__=='__main__':entrypoint(build)
