"""04 / S122. A head study from front, left three-quarter, side and reverse."""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from draft import start
from printroom import plate,save
import planes


def sculpt(stage,expression='still'):
  planes.build()
  if stage=='jaw':
    return
  raise KeyError(stage)


def run(path,stage,opts):
  start()
  sculpt(stage,opts[0] if opts else 'still')
  save(path/(stage+'.blend'),'parts' in opts)
  plate(path/(stage+'.png'),(0,121,12),121,125,(0,42,90,-42),359)


if __name__=='__main__':
  target,name,*settings=sys.argv[sys.argv.index('--')+1:]
  run(Path(target),name,settings)
