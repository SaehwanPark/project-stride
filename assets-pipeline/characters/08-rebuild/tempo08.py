"""S162. Aki's tempo hybrid insole, foam, split rubber and upper."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from rack08 import prepare,store,load,verify,page,entrypoint
import cushion08


def make(stage):
  cushion08.draw()
  if stage=='foam':return
  cushion08.caps()
  if stage=='foamtop':return
  import traction08
  traction08.draw()
  if stage=='deck':return
  import pads08
  pads08.draw()
  if stage=='heel':return
  pads08.push()
  if stage=='push':return
  import vamp08
  vamp08.draw()
  if stage=='upper':return
  vamp08.lining_band()
  if stage=='lined':return
  import tiptoe08
  tiptoe08.draw()
  if stage=='bumper':return
  import panel08
  panel08.draw()
  if stage=='quarter':return
  panel08.ribbon()
  if stage=='stripe':return
  import tongue08
  tongue08.draw()
  if stage=='tongue':return
  import eyelet08
  eyelet08.draw()
  if stage=='laceguard':return
  eyelet08.rings()
  if stage=='loops':return
  import lace08
  lace08.draw()
  if stage=='cross':return
  lace08.bow()
  if stage in ('bow','fit','shoe','underside','opening'):return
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
  if stage in ('fit','shoe','opening'):
    import bpy
    verify(161)
    load('kit')
    import seat08
    seat08.fit()
    for ob in bpy.context.scene.objects:
      if not ob['piece'].startswith(('D','S1')):ob.hide_render=True
    if stage=='opening':
      for ob in bpy.context.scene.objects:
        if not ob['piece'].endswith('L'):ob.hide_render=True
      return page(file,[.0,(-32.,22.),(67.,38.),(144.,38.)],(101.,911.,29.),(155.,127.),px=326)
    return page(file,[0.,(38.,20.),180.,(139.,12.)],(0.,927.,43.),(368.,242.),px=373)
  single('L')
  if stage=='underside':
    return page(file,[(90.,-90.),90.,-90.],(102.,938.,42.),(188.,131.),px=401)
  if stage in ('foam','foamtop','deck','heel','push'):
    return page(file,[90.,(-84.,-4.),(90.,-90.)],(102.,962.,43.),(186.,96.),px=418)
  if stage=='stripe':
    return page(file,[90.,-90.,180.,(134.,14.)],(102.,937.,43.),(187.,130.),px=351)
  page(file,[90.,-90.,(90.,90.),(21.,27.)],(102.,937.,43.),(187.,156.),px=354)


if __name__=='__main__':entrypoint(build)
