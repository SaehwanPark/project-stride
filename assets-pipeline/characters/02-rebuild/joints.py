"""Landmarks from Aoi's five-view S32 reconstruction in the neutral stance."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
import bpy
from mathutils import Vector
from track_tools.bind import Layout
from atelier import paper
from palm import DIGITS

SIDES={'L':1,'R':-1}


def body():
  p=paper
  rig=Layout()
  rig.add('Pelvis',p(0,445,20),p(0,379,29))
  rig.add('Core',p(0,379,29),p(0,302,28),'Pelvis')
  rig.add('Rib',p(0,302,28),p(0,184,1),'Core')
  rig.add('Neck',p(0,184,1),p(0,134,2),'Rib')
  rig.add('Head',p(0,134,2),p(0,43,7),'Neck')
  for side,s in SIDES.items():
    def add(name,a,b,parent,n=1):
      rig.add(name+side,p(a[0]*s,*a[1:]),p(b[0]*s,*b[1:]),parent,n)
    add('Collar',(16,203,1),(80,218,4),'Rib')
    add('Upper',(80,218,4),(111,332,7),'Collar'+side,4)
    add('Radius',(111,332,7),(151,453,24),'Upper'+side,5)
    add('Hand',(151,453,24),(161,502,25),'Radius'+side,2)
    for name,path in DIGITS:
      def key(index):
        y,x,z=path[index][:3]
        return x,y,z
      parent='Hand'+side
      for i,(a,b) in enumerate(((1,3),(3,5),(5,9))):
        joint=name+str(i+1)
        add(joint,key(a),key(b),parent)
        parent=joint+side
    add('Thigh',(48,445,20),(66,654,26),'Pelvis',4)
    add('Shin',(66,654,26),(102,886,4),'Thigh'+side,6)
    add('Foot',(102,886,4),(107,962,72),'Shin'+side,3)
    add('Toe',(107,962,72),(102,947,120),'Foot'+side)
    add('Hem',(64,365,21),(79,406,19),'Pelvis')
    add('Back',(42,370,-5),(52,403,-15),'Pelvis')
    add('Fold',(48,370,68),(61,400,68),'Pelvis')
  return rig


def hair(layout):
  """Follow each lock's underlying path. Highlights share its deformation."""
  guides={}
  for ob in bpy.context.scene.objects:
    if 'guide' in ob:
      points=ob['guide']
      guides[ob['lock']]=[Vector(points[i:i+3]) for i in range(0,len(points),3)]
  chains={}
  for number,(name,guide) in enumerate(sorted(guides.items())):
    prefix=f'Bob{number:02d}'
    root=max(1,int((len(guide)-1)*.43))
    bend=min(len(guide)-2,max(root+1,round((len(guide)-1)*.72)))
    layout.add(prefix+'A',guide[root],guide[bend],'Head')
    layout.add(prefix+'B',guide[bend],guide[-1],prefix+'A')
    chains[name]=(prefix,guide,root,bend)
  return chains
