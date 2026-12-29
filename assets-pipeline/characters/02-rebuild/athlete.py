"""Aoi's body, independently of the running kit and the rig."""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import UNIT, archive, clean, paper, proof, save
from upper import torso


def anatomy(stage):
  torso()
  if stage == 'cage':
    return
  raise ValueError(stage)


def render(folder,stage,opts):
  x,y,z,w,h = (0,215,20,260,230)
  cell = 300
  angles = [0,39,90,135,180]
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
