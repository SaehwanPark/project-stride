"""Aki's landmarks in the S163 drawing. Articulated through ball and toe."""
from grid08 import world,BOTH
from tips08 import FINGERS
from track_tools.bind import Layout

PELVIS=(.0,440.,5.8)
HEAD=(.0,126.,3.8)
SHOULDERS=(.0,191.4,.0)
RIG='Aki08'
CROWN=(126.-9.6)*.00170


def frame():
  rig=Layout()
  def bone(name,a,b,parent='',n=1):
    rig.add(name,world(a),world(b),parent,n)

  waist=(.0,368.,18.2)
  ribs=(.0,305.,21.33)
  bone('Pelvis',PELVIS,waist)
  bone('Core',waist,ribs,'Pelvis')
  bone('Rib',ribs,SHOULDERS,'Core')
  bone('Neck',SHOULDERS,HEAD,'Rib')
  bone('Head',HEAD,(.0,15.,.0),'Neck')
  bone('Fringe',(.0,34.,51.),(.0,82.,73.),'Head')
  bone('Nape',(.0,92.,-45.),(.0,135.,-21.),'Head')
  for k,j in BOTH:
    def p(x,t,d):
      return j*x,t,d
    def link(name,a,b,parent,n=1):
      stem=parent if parent in ('Pelvis','Rib','Head','Core') else parent+k
      bone(name+k,p(*a),p(*b),stem,n)

    hip=(48.7,440.3,4.63)
    kneecap=(69.2,654.24,14.17)
    ankle=(97.42,908.75,4.66)
    flex=(106.8,966.17,71.02)
    link('Thigh',hip,kneecap,'Pelvis',4)
    link('Shin',kneecap,ankle,'Thigh',6)
    link('Foot',ankle,flex,'Shin',3)
    link('Toe',flex,(109.1,963.47,120.8),'Foot')
    shoulder=(84.47,204.62,-1.86)
    hinge=(105.97,329.4,-4.89)
    wrist=(153.06,464.89,21.17)
    link('Clavicle',(25.,190.,2.69),shoulder,'Rib')
    link('Arm',shoulder,hinge,'Clavicle',4)
    link('Elbow',hinge,wrist,'Arm',5)
    link('Hand',wrist,(161.54,516.7,26.91),'Elbow',3)
    for name,joints in FINGERS.items():
      prev='Hand'
      for n,(a,b) in enumerate(zip(joints,joints[1:]),1):
        now=name+str(n)
        link(now,a,b,prev)
        prev=now
    link('Wing',(43.,60.,-35.),(57.,127.,-27.),'Head')
    link('Tip',(48.,71.,31.),(37.,142.,35.),'Head')
    link('Vent',(39.,349.,-8.4),(64.,396.,-22.),'Core')
  return rig
