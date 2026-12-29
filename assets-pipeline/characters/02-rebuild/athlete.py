"""Aoi's body, independently of the running kit and the rig."""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import UNIT, archive, clean, paper, proof, save
from upper import torso
from paint import nail
from palm import DIGITS, finger, palm
import bpy
from waist import training, waist
from arms import shoulders, sleeve


def anatomy(stage):
  torso({'cage':None,'arms':shoulders}.get(stage,sleeve))
  if stage in ('cage','arms','wrist'):
    training()
    return
  waist()
  training()
  if stage == 'waist':
    return
  for side in (-1,1):
    palm(side)
  if stage == 'palm':
    return
  for i,(name,_) in enumerate(DIGITS):
    for side in (-1,1):
      ob = finger(side,i)
      if stage not in [tag.lower() for tag,_ in DIGITS]:
        nail(side,i,ob,DIGITS[i][1])
    if stage == name.lower():
      return
  if stage == 'hand':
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
