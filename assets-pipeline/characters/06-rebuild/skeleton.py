"""Articulation for Sora. Anchors on the S145 bind shape, in drawing units."""
import sys
from tracing import BOTH,HOME,loc
from paddle import FINGERS,point
sys.path.insert(0,str(HOME.parent))
from track_tools.bind import Layout

NAME='Hayase06'


def plan():
  bones=Layout()
  def link(name,a,b,parent='',steps=1):
    bones.add(name,loc(a),loc(b),parent,steps)
  link('Pelvis',(0,354,1),(0,301,16))
  link('Centre',(0,302,16),(0,235,9),'Pelvis')
  link('Rib',(0,235,9),(0,168,-10),'Centre')
  link('Neck',(0,161,-10),(0,110,-7),'Rib')
  link('Head',(0,110,-7),(0,24,-6),'Neck')
  for k,j in BOTH:
    def same(name,a,b,parent,steps=1):
      link(name+k,(j*a[0],*a[1:]),(j*b[0],*b[1:]),parent,steps)
    hip=(48.9,382.41,-4.23)
    knee=(67.83,578.54,6.93)
    ankle=(98.3,801.22,-1.43)
    pad=(103.64,853.41,65.67)
    same('Thigh',hip,knee,'Pelvis',4)
    same('Shin',knee,ankle,'Thigh'+k,6)
    same('Foot',ankle,pad,'Shin'+k,3)
    same('Toe',pad,(104.22,849.4,105.4),'Foot'+k)
    shoulder=(77.03,190.29,-12.41)
    elbow=(101.91,297.94,2.69)
    wrist=(152.98,405.67,21.16)
    same('Collar',(20.9,171.,-12.67),shoulder,'Rib')
    same('Upper',shoulder,elbow,'Collar'+k,5)
    same('Lower',elbow,wrist,'Upper'+k,5)
    same('Hand',wrist,(164.,453.,24.26),'Lower'+k,3)
    for i,(_,name,route) in enumerate(FINGERS):
      def at(index):
        y=route.x[index]
        u,v=route(y)[:2]
        return point(j,u,y,v)
      last='Hand'+k
      for h,(a,b) in enumerate([(1,3),(3,4),(4,-1)]):
        next_bone=name+str(h)+k
        link(next_bone,at(a),at(b),last)
        last=next_bone
    same('Hem',(39.4,311.,15.7),(66.,350.,7.55),'Pelvis')
    same('Draw',(39.4,311.,15.7),(47.,272.,36.),'Centre')
    same('Coil',(40.,81.,-31.),(58.,84.,-56.),'Head')
    same('Fern',(43.,61.,22.),(42.,91.,22.),'Head')
    same('Mint',(42.,91.,22.),(38.,121.,22.),'Fern'+k)
    same('Bud',(38.,121.,22.),(29.,153.,26.),'Mint'+k)
    same('Eye',(20.,87.,33.),(20.,87.,48.),'Head')
  return bones
