"""07 trail spike. Draw the shoe around the actual sock at rest."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from mountain import begin
from porch import archive,include,board,task,confirm
import passage


def make(stage):
  passage.road()
  if stage=='rail':return
  raise KeyError(stage)


def build(path,stage,what=''):
  import bpy
  begin()
  confirm(152)
  make(stage)
  if what=='parts':archive(path,stage,True)
  if stage not in ('rail','lugs','foam'):
    include('kit',[f'A{x}' for x in 'ABCDEFGHILMNO'])
  for ob in bpy.context.scene.objects:
    if ob.data.vertices[0].co.x<0:ob.hide_render=True
  if stage in ('rail','lugs','foam'):
    board(path/(stage+'.png'),[90.,-24.,(90.,-90.)],(94.,976.,20.),(196.,101.),px=410)
  else:
    board(path/(stage+'.png'),[0.,55.,90.,-90.,145.,(90.,-90.)],
          (95.,940.,20.),(196.,129.),px=399,cols=3)


if __name__=='__main__':task(build)
