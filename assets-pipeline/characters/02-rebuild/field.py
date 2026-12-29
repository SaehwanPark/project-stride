"""Deliver only the accepted Aoi rig and its own Aero Carbon sole to the race."""
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT.parent))
import bpy
import numpy as np

from track_tools.container_glb import Package
from track_tools.panels_glb import panel
from track_tools.skeleton_glb import actions,expressions,joints

RIG='4c48bcb5497337e0430594701bcd0fa32610f15cc5476d715dc1f650df21cc24'
EDITION='02.111.1'
UNIT=1.67/969


def region(ob):
  tag=ob['part'].split()[0][2:]
  if len(tag)>1:
    if tag=='A1':
      return 'Shoulders'
    if tag=='G1':
      return 'Socks'
    return dict(A='CoreSuit',B='Hands',C='Quads',D='Racerback',
                E='Shorts',F='Bands',G='aero_carbon')[tag[0]]
  if tag=='A':
    return 'Face'
  if tag in 'BH':
    return 'Profile'
  if tag in 'CDEFG':
    return 'Gaze'
  if tag in 'IJ':
    return 'Mouth'
  return 'Lightning' if tag=='W' else 'Bob'


def marks(data):
  xyz=data['POSITION'][data['TEXCOORD_0'][:,1]>.95]
  pads={}
  for side,s in [('L',1),('R',-1)]:
    for label,centre,depth,h in [('Heel',103,-15,0),('Ball',107,72,0),('Tip',106,100,4)]:
      for edge,offset in [('Medial',-9),('Lateral',9)]:
        aim=np.array([(centre+offset)*s,h,depth])*UNIT
        deltas=(xyz-aim)*[1,3,1]
        point=xyz[np.argmin(np.linalg.norm(deltas,axis=1))]
        assert np.linalg.norm(point-aim)<.009,(point,aim)
        pads[label+edge+side]=point.tolist()
  print('BALL',pads['BallMedialL'],pads['BallLateralL'])
  return pads


def rubber(ob):
  return ob['part']=='02G3 Rubber' and not ob.get('edgeOf')


def export(path):
  source=ROOT/'runner.blend'
  assert sha256(source.read_bytes()).hexdigest()==RIG
  bpy.ops.wm.open_mainfile(filepath=str(source))
  rig=bpy.data.objects['Aoi']
  package=Package('Aoi',dict(slot='02',revision=EDITION,source=RIG))
  mapping=joints(package,rig)
  groups=defaultdict(list)
  for ob in rig.children:
    if ob.type=='MESH':
      groups[region(ob)].append(ob)
  targets=[]
  for name,objects in sorted(groups.items()):
    targets.append(panel(package,name,objects,mapping,rubber,marks if name=='aero_carbon' else None))
  actions(package,rig,[a for a in bpy.data.actions if a.get('seconds')])
  expressions(package,targets,'Scan',4.43/10.5)
  package.save(path)
  print('EXPORTED',path,sha256(path.read_bytes()).hexdigest())


if __name__=='__main__':
  (dest,)=sys.argv[sys.argv.index('--')+1:]
  export(Path(dest).resolve())
