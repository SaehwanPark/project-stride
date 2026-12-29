"""06. Assemble only the new uniform, then review it on Sora."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from table import layout,record,wear
from tracing import start
import raglan


def draw(stop):
  raglan.panels()
  if stop=='panels':
    return
  raglan.collar()
  if stop=='neck':
    return
  raglan.darts()
  if stop=='darts':
    return
  import racer
  racer.roll()
  if stop=='sleeve':
    return
  racer.cuff()
  if stop=='cuff':
    return
  racer.piping('AM',1)
  if stop=='front':
    return
  racer.piping('AN',-1)
  if stop=='pair':
    return
  import marks
  marks.number(True)
  if stop=='front06':
    return
  marks.number(False)
  if stop=='number':
    return
  import belt
  belt.make()
  if stop=='waist':
    return
  import piping
  piping.panel()
  if stop=='shorts':
    return
  piping.seams()
  if stop=='seams':
    return
  piping.binding()
  if stop=='binding':
    return
  piping.track()
  if stop=='track':
    return
  raise KeyError(stop)


def run(path,stop,*args):
  start()
  draw(stop)
  record(path,stop,'parts' in args)
  wear('form',('W','X','Z'))
  if 'collar' in args:
    wear('face')
    wear('braids')
    props=(0,177,-4),(213,154),[0,37,90,171],356
  elif 'shorts' in args:
    import bpy
    for o in bpy.context.scene.objects:
      if o.get('section','').split()[0][2:] in ('AA','AB','AC','AD','AE','AF','AG','AK','AL','AM','AN'):
        o.hide_render=True
    props=(0,404,0),(272,242),[0,56,90,173],391
  elif 'all' in args:
    wear('face')
    wear('braids')
    props=(0,265,0),(406,553),[0,-35,90,180],426
  elif 'mark' in args:
    props=(0,236,2),(192,161),[0,-39,152,180],355
  else:
    props=(0,276,0),(372,337),[0,-43,90,180],384
  layout(path/(stop+'.png'),*props)


if __name__=='__main__':
  path,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(path),*args)
