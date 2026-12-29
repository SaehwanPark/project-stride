"""07 anatomy review with a training top and leggings."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from mountain import begin
from porch import archive,board,include,confirm,task
import ridge


def make(stage):
  ridge.neck()
  if stage=='pass':return
  ridge.drill()
  if stage=='top':return
  import grades
  grades.base()
  if stage=='seat':return
  grades.legs()
  if stage=='knee':return
  grades.stocking()
  if stage=='stocking':return
  import elbow
  elbow.sleeves()
  if stage=='arms':return
  import grip
  grip.hands()
  if stage=='palm':return
  grip.fingers()
  if stage=='fingers':return
  grip.nails()
  if stage in ('nails','body'):return
  raise KeyError(stage)


def build(path,stage,what=''):
  begin()
  make(stage)
  if what=='parts':archive(path,stage,True)
  confirm(149)
  include('face')
  file=path/(stage+'.png')
  if stage=='pass':
    board(file,[0.,41.,90.,164.],(0.,122.,-6.),(156.,178.),px=274)
  elif stage=='top':
    board(file,[0.,44.,90.,180.],(0.,217.,0.),(234.,416.),px=298)
  elif stage in ('seat','knee','stocking'):
    low=dict(seat=575.,knee=774.,stocking=930.)[stage]
    board(file,[0.,56.,90.,180.],(0.,(low+144.)/2.,0.),(288.,low-129.),px=291)
  elif stage in ('palm','fingers','nails'):
    import bpy
    for ob in bpy.context.scene.objects:
      label=ob.get('edgeOf',ob.name)
      if not label.endswith('L'):ob.hide_render=True
      if ob.get('seam') not in ('Z','ZA','ZB'):ob.hide_render=True
    board(file,[0.,54.,92.,145.,-50.],(158.,504.,3.),(87.,128.),px=239)
  else:
    board(file,[0.,44.,90.,180.],(0.,465.,3.),(403.,947.),px=344)


if __name__=='__main__':task(build)
