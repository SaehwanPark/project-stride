"""Fit individual body sections to 06. The neutral training forms are temporary."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from tracing import start
from table import record,layout,wear
import plumb


def draw(stop):
  plumb.throat()
  if stop=='column':
    return
  plumb.trunk()
  if stop=='ribs':
    return
  import seat
  seat.cut()
  if stop=='waist':
    return
  import spring
  spring.lower()
  if stop=='knees':
    return
  plumb.reach()
  if stop=='arms':
    return
  import paddle
  paddle.hands()
  if stop=='palms':
    return
  paddle.digit(0)
  if stop=='thumb':
    return
  paddle.digit(1)
  if stop=='index':
    return
  paddle.digit(2)
  if stop=='middle':
    return
  paddle.digit(3)
  if stop=='ring':
    return
  paddle.digit(4)
  if stop=='little':
    return
  paddle.nails()
  if stop=='form':
    return
  raise KeyError(stop)


def run(path,stop,*args):
  start()
  draw(stop)
  record(path,stop,'parts' in args)
  if 'hands' in args:
    import bpy
    for o in bpy.context.scene.objects:
      if o.get('section','')[:3]!='06A' or ' R' in o.name:
        o.hide_render=True
    place=(157,445,30)
    size=(125,162)
    views=[0,51,100,-110]
  elif 'legs' in args:
    place=(0,587,3)
    size=(314,493)
    views=[0,51,90,-166]
  else:
    wear('face')
    wear('braids')
    place=(0,109,1)
    size=(278,233)
    views=[0,43,90,145]
    if 'upper' in args:
      place,size=(0,264,0),(391,552)
    if 'all' in args:
      place,size=(0,411,2),(437,854)
      views=[0,-38,90,180]
  layout(path/(stop+'.png'),place,size,views,382)


if __name__=='__main__':
  path,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(path),*args)
