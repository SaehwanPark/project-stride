"""Aoi's body, independently of the running kit and the rig."""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import UNIT, archive, clean, paper, proof, save
from arms import shoulders, sleeve
from foot import feet
from hips import fork
from legs import hem, legs
from paint import highlights, nail
from palm import DIGITS, finger, palm
from upper import torso
from waist import training, waist
import bpy


def anatomy(stage='stance',practice=True):
  torso({'cage':None,'arms':shoulders}.get(stage,sleeve))
  if stage in ('cage','arms','wrist'):
    training()
    return
  waist()
  if practice:
    training()
  if stage == 'waist':
    return
  for side in (-1,1):
    palm(side)
  if stage == 'palm':
    return
  for i,(name,sections) in enumerate(DIGITS):
    for side in (-1,1):
      ob = finger(side,i)
      if stage not in [tag.lower() for tag,_ in DIGITS]:
        nail(side,i,ob,sections)
    if stage == name.lower():
      return
  if stage == 'hand':
    return
  if stage == 'hips':
    fork()
    return
  if practice:
    fork(1.75,hem)
  for side in (-1,1):
    legs(side,stage)
  if stage in ('thigh','knee','calf'):
    return
  if practice:
    for side in (-1,1):
      feet(side)
  if stage == 'foot':
    return
  if stage == 'stance':
    highlights()
    return
  raise ValueError(stage)


def render(folder,stage,opts):
  x,y,z,w,h = (0,215,20,260,230)
  cell = 300
  angles = [0,39,90,135,180]
  if stage == 'arms':
    x,y,z,w,h = (0,235,18,290,250)
  if stage in ('wrist','waist'):
    x,y,z,w,h = (0,294,20,355,375)
  if 'lower' in opts:
    for ob in list(bpy.context.scene.objects):
      if not ob.get('part','').startswith('02C'):
        bpy.data.objects.remove(ob,do_unlink=True)
    x,y,z,w,h = (0,438,25,242,162)
    if stage == 'thigh':
      x,y,z,w,h = (0,511,25,242,305)
    if stage == 'knee':
      x,y,z,w,h = (0,628,27,248,160)
    if stage == 'calf':
      x,y,z,w,h = (0,744,18,275,350)
  if 'ankle' in opts:
    for ob in list(bpy.context.scene.objects):
      if '.R' in ob.name:
        bpy.data.objects.remove(ob,do_unlink=True)
    x,y,z,w,h = (103,910,38,190,150)
    angles = [0,39,90,180,-90]
    cell = 248
  if 'fingers' in opts:
    for ob in list(bpy.context.scene.objects):
      if not (ob.get('part','').startswith('02B') and '.L' in ob.name):
        bpy.data.objects.remove(ob,do_unlink=True)
    x,y,z,w,h = (156,508,25,91,128)
    angles = [0,54,90,160,-90]
    cell = 242
  if 'cast' in opts:
    from bob import hair
    from portrait import build
    build('ready',reset=False)
    hair()
    x,y,z,w,h = (0,501,12,416,1022)
    cell = 319
  proof(folder / f'{stage}.png',paper(x,y,z),UNIT*w,UNIT*h,angles,
        cell=cell,clay='clay' in opts)


if __name__ == '__main__':
  dest,stage,*opts = sys.argv[sys.argv.index('--')+1:]
  folder = Path(dest).resolve()
  folder.mkdir(parents=True,exist_ok=True)
  clean()
  anatomy(stage)
  save(folder / f'{stage}.blend')
  render(folder,stage,opts)
  if 'parts' in opts:
    archive(folder,stage)
