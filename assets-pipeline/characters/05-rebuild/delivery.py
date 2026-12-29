"""05 race asset. Preserve the amber eyes, facial mask and each of the tread stamps."""
from pathlib import Path
import sys

HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE),str(HERE.parent)]
from track_tools.field_glb import load,pack
from bind_kai import NAME,owner,tag
from kicks import CLIPS

SPIKES='trail_spike'


def surface(ob):
  o=owner(ob)
  key=tag(o)
  if o.get('shoe'):
    return SPIKES
  if len(key)==1:
    if key in 'AB':
      return 'Bronze'
    if key in 'CDEFG':
      return 'Honey'
    if key in 'HIJ':
      return 'Smile'
    if key in 'KLMNO':
      return 'Twists'
    if key=='P':
      return 'Ochre'
    if key in 'QRSTU':
      return 'Cinnamon'
    if key=='V':
      return 'Neckline'
    if key in 'WX':
      return 'Arms'
  if o.get('hand'):
    return 'Hands'
  if key in ('AO','AP'):
    return 'Legs'
  if key in ('AX','AY'):
    return 'Cross'
  if key in ('AZ','BA'):
    return 'Number'
  if 'AQ'<=key<='BB':
    return 'Sunflower'
  if 'BC'<=key<='BF':
    return 'Shorts'
  if key in ('BG','BH'):
    return 'Tape'
  if key in ('BI','BJ'):
    return 'Socks'
  raise ValueError((key,ob.name))


def deliver(dest):
  source,rig=load(HERE/'s137.sha256',NAME)
  assert len(rig.children)==800 and len(rig.data.bones)==110
  ramps=[o.data.color_attributes for o in rig.children]
  assert sum('Satin' in r and 'SatinDark' in r for r in ramps)==59
  assert sum('FaceLight' in r for r in ramps)==1
  pack(dest,'Kai','05.138.1',source,rig,surface,SPIKES,CLIPS,16)


if __name__=='__main__':
  deliver(sys.argv[sys.argv.index('--')+1])
