"""02 track kit. Blender --python kit.py -- DEST STAGE [fit] [parts]."""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import UNIT, archive, clean, paper, proof, save
from jersey import panels


def uniform(stage):
  panels()
  if stage == 'vest':
    return
  raise ValueError(stage)


def show(folder,stage,opts):
  focus,width,height = paper(0,289,15),295,280
  if 'fit' in opts:
    from upper import torso
    from arms import sleeve
    from waist import waist
    torso(sleeve)
    waist()
  proof(folder/f'{stage}.png',focus,UNIT*width,UNIT*height,[0,39,90,140,180],
        cell=317,clay='clay' in opts)


if __name__ == '__main__':
  dest,stage,*opts = sys.argv[sys.argv.index('--')+1:]
  folder=Path(dest).resolve()
  folder.mkdir(parents=True,exist_ok=True)
  clean()
  uniform(stage)
  save(folder/f'{stage}.blend')
  show(folder,stage,opts)
  if 'parts' in opts:
    archive(folder,stage)
