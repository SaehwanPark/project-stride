"""Static hair plates. Blender --python bob.py -- DEST STAGE [MOOD] [parts]."""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import FACE, archive, clean, portrait, proof, save
from cap import roots
from windward import opposite
from temple import flags
from temple import tuck
from crown import crest
from crown import uplift
from crown import fall
from nape import curl
from nape import nape
from portrait import build as head, MOODS


def hair(stage):
  roots()
  if stage == 'cap':
    return
  nape()
  if stage == 'nape':
    return
  curl()
  if stage == 'returns':
    return
  fall()
  if stage == 'fall':
    return
  uplift()
  if stage == 'lift':
    return
  crest()
  if stage == 'crest':
    return
  tuck()
  if stage == 'tuck':
    return
  flags()
  if stage == 'flags':
    return
  opposite()
  if stage == 'far':
    return
  raise ValueError(stage)


def build(stage,mood):
  clean()
  if mood:
    head(mood,reset=False)
  hair(stage)


if __name__ == '__main__':
  dest,stage,*opts = sys.argv[sys.argv.index('--')+1:]
  folder = Path(dest).resolve()
  folder.mkdir(parents=True,exist_ok=True)
  mood = next((name for name in opts if name in MOODS), None)
  build(stage,mood)
  save(folder / f'{stage}.blend')
  angles = [0,39,90,180,-39] if 'back' not in opts else [90,135,180,-135,-90]
  proof(folder / f'{stage}.png', portrait(0,128,0), FACE*383, FACE*278,
        angles, cell=346, clay='clay' in opts)
  if 'parts' in opts:
    archive(folder,stage)
