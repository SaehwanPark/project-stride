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
  import hip08
  hip08.draw()
  if stage=='pelvis':return
  import leg08
  leg08.draw()
  if stage=='thigh':return
  leg08.knee()
  if stage=='knee':return
  import knee08
  knee08.draw()
  if stage=='fold':return
  leg08.shin()
  if stage=='calf':return
  import last08
  last08.draw()
  if stage in ('foot','body'):return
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
  if stage in ('arm','wrist'):
    return page(file,[.0,34.45,90.,180.],(0.,255.,.0),(385.,514.),px=343)
  if stage=='pelvis':
    return page(file,[.0,34.45,90.,180.],(0.,427.,.0),(398.,351.),px=335)
  if stage=='thigh':
    return page(file,[.0,34.45,90.,180.],(0.,528.,.0),(397.,415.),px=347)
  if stage in ('knee','fold'):
    return page(file,[.0,34.45,90.,180.],(0.,629.,.0),(315.,296.),px=346)
  if stage=='calf':
    return page(file,[.0,34.45,90.,180.],(0.,738.,.0),(304.,438.),px=353)
  if stage=='foot':return page(file,[0.,34.45,90.,180.],(0.,884.,41.),(323.,207.),px=351)
  return page(file,[.0,34.45,90.,180.],(0.,492.,.0),(412.,1011.),px=341)


if __name__=='__main__':entrypoint(build)
