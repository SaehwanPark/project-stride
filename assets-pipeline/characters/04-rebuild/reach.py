"""Separate body sections in a closed training kit, before design and trim."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))

from draft import start
from printroom import save,pull,plate
import clavicle
import stride
import seat
import grasp
import drive
import training


def cut(stage):
  clavicle.draw()
  if stage=='neck':
    return
  training.base()
  if stage=='jersey':
    return
  drive.draw("L",1)
  if stage=='left':
    return
  drive.draw("R",-1)
  if stage=='arms':
    return
  grasp.palm("L",1)
  if stage=='palm':
    return
  grasp.fingers("L",1,True)
  if stage=='thumb':
    return
  grasp.fingers("L",1)
  if stage=='hand':
    return
  grasp.palm("R",-1)
  grasp.fingers("R",-1,True)
  grasp.fingers("R",-1)
  if stage=='hands':
    return
  seat.fit()
  if stage=='fit':
    return
  stride.leg("L",1)
  if stage=='support':
    return
  stride.leg("R",-1)
  if stage=='figure':
    return
  raise KeyError(stage)


def printbuild(img,style):
  if style=='hand':
    import bpy
    for ob in bpy.context.scene.objects:
      ob.hide_render=not ob.get('part','').split()[0].endswith('L')
    plate(img,(128,511,0),127,128,(0,76,-120,180),349)
    return
  pull('head')
  pull('tied')
  if style=='jaw':
    plate(img,(0,169,9),192,164,(0,42,90,-136,180),320)
  elif style=='top':
    plate(img,(0,289,0),267,351,(0,46,90,145,180),305)
  elif style=='arms':
    plate(img,(0,335,0),328,487,(0,37,90,-146,180),329)
  elif style=='pelvis':
    plate(img,(0,421,0),302,287,(0,51,90,137,180),339)
  elif style=='knees':
    plate(img,(0,717,0),281,505,(0,40,90,138,180),303)
  elif style=='total':
    plate(img,(0,491,0),336,1004,(0,45,90,139,180),308)
  else:
    raise KeyError(style)


def run(folder,stage,style,*opts):
  start()
  cut(stage)
  save(folder/(stage+'.blend'),'parts' in opts)
  printbuild(folder/(stage+'.png'),style)


if __name__=='__main__':
  root,*options=sys.argv[sys.argv.index('--')+1:]
  run(Path(root),*options)
