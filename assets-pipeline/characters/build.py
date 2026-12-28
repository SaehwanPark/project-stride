"""Deploy the accepted 01 without rebuilding or overwriting any native part."""

from pathlib import Path
from runpy import run_path


def build():
  here = Path(__file__).resolve().parent
  export = run_path(str(here / "01-rebuild" / "export.py"))
  target = here.parents[1] / "public/assets/characters/01.glb"
  target.parent.mkdir(exist_ok=True, parents=True)
  export["main"](target)


if __name__ == "__main__":
  build()
