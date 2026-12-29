"""Road shoes and socks for the rival_1 preset. Blender --python shoes.py -- DEST STAGE."""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
import bpy

from atelier import UNIT, archive, clean, paper, proof, save
from socks import sock
from laces import crossed, eyelets, tongue
from panels import detail, toe
from road import foam
from tread import pads
from vamp import binding, vamp


def shoe(stage,s):
  sock(s)
  if stage == 'sock':
    return
  foam(s)
  if stage == 'foam':
    return
  pads(s)
  if stage == 'rubber':
    return
  vamp(s)
  if stage == 'upper':
    return
  binding(s)
  if stage == 'collar':
    return
  detail(s)
  if stage == 'flash':
    return
  toe(s)
  if stage == 'tip':
    return
  tongue(s)
  if stage == 'tongue':
    return
  eyelets(s)
  if stage == 'eyes':
    return
  crossed(s)
  if stage == 'aero':
    return
  raise ValueError(stage)


def show(folder,stage,opts):
  from foot import feet
  from legs import legs
  for ob in list(bpy.context.scene.objects):
    if ob.name.endswith('.R') or '.R.' in ob.name:
      bpy.data.objects.remove(ob,do_unlink=True)
  if 'fit' in opts:
    legs(1,'calf')
    feet(1)
    for ob in list(bpy.context.scene.objects):
      if ob.name.startswith('Quadriceps'):
        # Limit the print to the ankle so the leg cannot hide the outsole inset.
        import bmesh
        mesh=bmesh.new()
        mesh.from_mesh(ob.data)
        bmesh.ops.delete(mesh,geom=[v for v in mesh.verts if v.co.z>UNIT*155],context='VERTS')
        mesh.to_mesh(ob.data)
        mesh.free()
  angles=[0,42,90,180,-90,(90,-90)]
  if 'bottom' in opts:
    angles=[(90,-90),(90,-31),90,180]
  proof(folder/f'{stage}.png',paper(104,912,39),UNIT*194,UNIT*164,
        angles,cell=287,clay='clay' in opts)


if __name__ == '__main__':
  dest,stage,*opts = sys.argv[sys.argv.index('--')+1:]
  folder=Path(dest).resolve()
  folder.mkdir(parents=True,exist_ok=True)
  clean()
  for s in (-1,1):
    shoe(stage,s)
  if stage == 'aero':
    for prefix in ('Push','Heel','Medial'):
      points = [v.co for ob in bpy.data.collections['02G3 Rubber'].objects
                if ob.name.startswith(prefix) for v in ob.data.vertices
                if abs(v.co.z)<1e-7 and v.co.x>0]
      assert points
      print('PATCH',prefix,tuple(round(min(v[i] for v in points)/UNIT,2) for i in (0,1)),
            tuple(round(max(v[i] for v in points)/UNIT,2) for i in (0,1)))
    assert min(v.co.z for ob in bpy.context.scene.objects for v in ob.data.vertices)>=-1e-7
  save(folder/f'{stage}.blend')
  show(folder,stage,opts)
  if 'parts' in opts:
    archive(folder,stage)
