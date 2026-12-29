"""Blender --background --factory-startup --python portrait.py -- DEST STAGE [clay]."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier import FACE, clean, portrait, proof, save
from skull import sculpt


def build(stage):
  clean()
  sculpt()
  if stage == 'skull':
    return
  raise ValueError(stage)


if __name__ == '__main__':
  dest, stage, *opts = sys.argv[sys.argv.index('--')+1:]
  folder = Path(dest).resolve()
  folder.mkdir(parents=True, exist_ok=True)
  build(stage)
  save(folder / f'{stage}.blend')
  proof(folder / f'{stage}.png', portrait(0, 130, 12), FACE*260, FACE*265,
        [0, 39, 90, -39], cell=348, clay='clay' in opts)
