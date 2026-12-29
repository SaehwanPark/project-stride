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
  passage.studs()
  if stage=='lugs':return
  passage.cushion()
  if stage=='foam':return
  import graphite
  graphite.shell()
  if stage=='shell':return
  graphite.collar()
  if stage=='collar':return
  graphite.caps()
  if stage=='caps':return
  graphite.flashes()
  if stage=='flash':return
  graphite.tongue()
  if stage=='tongue':return
  import knots
  knots.stays()
  if stage=='stay':return
  knots.laces()
  if stage=='cross':return
  knots.bows()
  if stage=='shoes':return
  raise KeyError(stage)


def build(path,stage,what=''):
  import bpy
  begin()
  confirm(152)
  make(stage)
  if what=='parts':
    from mountain import drawing
    floor=-1.
    for ob in bpy.context.scene.objects:
      if not ob.get('rubber'):continue
      floor=max(floor,max(drawing(v.co).y for v in ob.data.vertices))
      if ob.get('contact'):
        pos=drawing(ob.data.vertices[ob['soleIndex']].co)
        print('CONTACT',ob['contact'],tuple(round(c,3) for c in pos))
    print('LOWEST',floor)
    archive(path,stage,True)
  if stage not in ('rail','lugs','foam'):
    include('kit',[f'A{x}' for x in 'ABCDEFGHILMNO'])
  for ob in bpy.context.scene.objects:
    if ob.data.vertices[0].co.x<0:
      ob.hide_render=True
    elif ob.get('seam') in ('AJ','AK'):
      # Clip only the review copy so the calf above it cannot cover another view.
      import bmesh
      m=bmesh.new()
      m.from_mesh(ob.data)
      bmesh.ops.delete(m,geom=[p for p in m.verts if p.co.z>.184],context='VERTS')
      m.to_mesh(ob.data)
      m.free()
  if stage in ('rail','lugs','foam'):
    board(path/(stage+'.png'),[90.,-24.,(90.,-90.)],(94.,976.,20.),(196.,101.),px=410)
  else:
    board(path/(stage+'.png'),[0.,55.,90.,-90.,145.,(90.,-90.)],
          (95.,940.,20.),(196.,129.),px=399,cols=3)


if __name__=='__main__':task(build)
