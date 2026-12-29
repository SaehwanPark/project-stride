"""Kai's rest pivots from the fitted figure. All lengths come from the drawing."""
from pathlib import Path
from hashlib import sha256
import sys
import bpy
from mathutils import Vector
from marks import world,drawing,SIDES,ease,HERE,blend
from grip import FINGERS
sys.path.insert(0,str(HERE.parent))
from track_tools.bind import Layout,paint,mix,blend as combine

NAME='Kurosaki'


def reopen():
  digest,name=(HERE/'s136.sha256').read_text().splitlines()[0].split()
  source=HERE/name
  assert name=='kai.blend' and sha256(source.read_bytes()).hexdigest()==digest
  bpy.ops.wm.open_mainfile(filepath=str(source),load_ui=False)
  assert len(bpy.context.scene.objects)==800


def joints():
  layout=Layout()
  def span(name,a,b,parent='',steps=1):
    layout.add(name,world(a),world(b),parent,steps)
  span('Pelvis',(0,462,-3.1),(0,411,2))
  span('Core',(0,411,2),(0,326,7),'Pelvis')
  span('Rib',(0,326,7),(0,201,-1.19),'Core')
  span('Neck',(0,201,-1.19),(0,139,4.33),'Rib')
  span('Head',(0,139,4.33),(0,72,4.11),'Neck')
  span('Clasp',(0,65,-44),(0,59,-85),'Head')
  span('Crest',(0,59,-85),(0,89,-109),'Clasp')
  span('Fall',(0,89,-109),(0,152,-116),'Crest')
  for k,j in SIDES:
    def side(name,a,b,parent,n=1):
      def reflect(point):
        x,y,z=point
        return x*j,y,z
      span(name+k,reflect(a),reflect(b),parent,n)
    hip=(49.41,458.37,-2.69)
    knee=(77.28,666,-5.17)
    ankle=(106.52,927,-30.46)
    ball=(116.05,982,45.415)
    side('Thigh',hip,knee,'Pelvis',4)
    side('Shin',knee,ankle,'Thigh'+k,6)
    side('Foot',ankle,ball,'Shin'+k,3)
    side('Toe',ball,(119.28,982,81.13),'Foot'+k)
    shoulder=(87.41,231.15,-7.96)
    elbow=(124.21,350.37,-16.72)
    wrist=(171.91,477.14,2.49)
    side('Blade',(24.91,211.7,-6),shoulder,'Rib')
    side('Upper',shoulder,elbow,'Blade'+k,5)
    side('Fore',elbow,wrist,'Upper'+k,6)
    side('Hand',wrist,(181,525,3.6),'Fore'+k,3)
    for ray,marks in FINGERS.items():
      for i in range(3):
        parent=('Hand' if i==0 else ray+str(i))+k
        side(ray+str(i+1),marks[i][:3],marks[i+1][:3],parent)
    side('Strap',(24,213,-33),(4,247,-45),'Rib')
    side('Tail',(34,372,-9),(50,432,-39),'Core')
    side('Roll',(34,67,-82),(63,132,-93),'Crest')
    side('Button',(31.71,108,37.1),(32,125,30.31),'Head')
    side('Coil',(32,125,30.31),(35,145,23.84),'Button'+k)
    side('Spring',(35,145,23.84),(35,164,22.41),'Coil'+k)
    side('End',(35,164,22.41),(35,181,21.76),'Spring'+k)
  return layout


def rest():
  reopen()
  layout=joints()
  rig=layout.install(NAME)
  print('JOINTS',len(rig.data.bones))
  return rig,layout
