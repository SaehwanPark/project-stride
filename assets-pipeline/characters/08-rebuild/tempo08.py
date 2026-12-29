"""S162. Aki's tempo hybrid insole, foam, split rubber and upper."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from rack08 import prepare,store,load,verify,page,entrypoint
import cushion08


def make(stage):
  cushion08.draw()
  if stage=='foam':return
  raise KeyError(stage)


def single(k):
  import bpy
  for ob in bpy.context.scene.objects:
    if not ob['piece'].endswith(k):ob.hide_render=True


def build(out,stage,save=''):
  prepare()
  make(stage)
  if save=='parts':store(out,stage,True)
  file=out/(stage+'.png')
  single('L')
  page(file,[90.,(-84.,-4.),(180.,-90.)],(102.,962.,43.),(186.,96.),px=418)


if __name__=='__main__':entrypoint(build)
