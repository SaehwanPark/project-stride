"""Ship the accepted 07 performance with its articulated soles and face."""
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
sys.path.insert(1,str(ROOT.parent))
from track_tools.field_glb import load,pack
from harness07 import RIG
from crossing import SECONDS
from acting07 import KEYS

GROUPS={
  'Peach':['A'],
  'TeaEyes':list('CDEFG'),
  'Ink':['H'],
  'Breath':['I','J'],
  'Skin':['B','T','W','Y','Z','ZA','ZB'],
  'Tawny':list('KLMNOP'),
  'Plaits':['QL','QR','SL','SR'],
  'Jade':['R'],
  'Raglan':['AA','AB','AC','AD'],
  'Peaks':['AE'],
  'Mandarin':['AF','AG','AH','AI'],
  'Hike':['AJ','AK'],
  'Mitts':['AL','AM','AN','AO'],
  'trail_spike':['A'+s for s in 'PQRSTUVWXYZ']
}
REGION={code:name for name,seams in GROUPS.items() for code in seams}


if __name__=='__main__':
  filename=sys.argv[sys.argv.index('--')+1]
  source,rig=load(ROOT/'s155.sha256',RIG)
  pack(filename,'Yuzu','07.156.1',source,rig,lambda ob:REGION[ob['seam']],
       'trail_spike',tuple(SECONDS),len(KEYS))
