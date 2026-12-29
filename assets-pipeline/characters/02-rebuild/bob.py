"""Static hair plates. Blender --python bob.py -- DEST STAGE [MOOD] [parts]."""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import FACE, archive, clean, portrait, proof, save
from bang import across, long_side
from bolt import bolt
from cap import roots
from crown import crest, fall, uplift
from nape import curl, nape
from portrait import MOODS, build as head
from temple import flags, tuck
from windward import opposite, turnout

STEPS = [
  ('cap',roots), ('nape',nape), ('returns',curl), ('fall',fall), ('lift',uplift),
  ('crest',crest), ('tuck',tuck), ('flags',flags), ('far',opposite), ('turn',turnout),
  ('fringe',long_side), ('front',across), ('bolt',bolt),
]


def hair(stage='bolt'):
  for name, part in STEPS:
    part()
    if stage == name:
      return
  raise ValueError(stage)


def build(stage='bolt',mood=None):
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
  if 'cast' in opts and not mood:
    head('exhale',reset=False)
  proof(folder / f'{stage}.png', portrait(0,128,0), FACE*383, FACE*278,
        angles, cell=346, clay='clay' in opts)
  if 'parts' in opts:
    archive(folder,stage)
