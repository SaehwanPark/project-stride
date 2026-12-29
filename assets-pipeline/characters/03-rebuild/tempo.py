"""S117. The calf, shoe and tread of the balanced runner."""
from pathlib import Path
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from drafting import reset
from studio import print_page,save
from build import attach
import sock


STEPS={'sock':sock.socks}
SIDE=((0,49,90,180),(0,934,14),259,156,381)
SETTINGS={'sock':((0,90,180,-43),(0,820,0),244,264,292)}


def inspect(stage,dest,options):
  reset()
  for key,fn in STEPS.items():
    fn()
    if key==stage:
      break
  else:
    raise KeyError(stage)
  dest.mkdir(exist_ok=True,parents=True)
  save(dest/(stage+'.blend'),'parts' in options)
  if 'legs' in options:
    attach('athlete')
  print_page(dest/(stage+'.png'),*SETTINGS[stage])


if __name__=='__main__':
  folder,stage,*opts=sys.argv[sys.argv.index('--')+1:]
  inspect(stage,Path(folder),opts)
