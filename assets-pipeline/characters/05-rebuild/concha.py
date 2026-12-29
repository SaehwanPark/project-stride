"""05B. The upper helix sweeps behind the temple and returns into the ear lobe."""
from math import cos,sin,pi,exp
from marks import SIDES,piece,cloth,keyline,cord,even,blend,path
from lacquer import paint


def ears():
  group=piece('B Ears')
  for side,j in SIDES:
    def point(h,z,d):
      return (j*(34.7+d-.172*z-.121*h-.0085*h*h),130.7+h,z-1.5+.263*h)
    rings=[]
    for rho,rise in [(.02,1),(.26,1.2),(.55,1.88),(.69,2.42),(.75,3.21),
                     (.833,3.7),(.943,3.4),(1,2.42),(1,1.31),(.94,-.24),
                     (.71,-1.92),(.22,-3.24),(.03,-3.49)]:
      ring=[]
      for k in range(48):
        a=2*pi*k/48
        h=sin(a)*rho*12.112
        z=cos(a)*rho*(7.29-.12*h)
        ring.append(point(h,z,rise+.799*exp(-((h-9.5)/3.16)**2)))
      rings.append(ring)
    ear=cloth(group,'Concha'+side,rings,paint('#C27346','#A55434'),wrap=True,
              inward=j>0,seal=True)
    ear.data.materials.append(paint('#914326'))
    for f in ear.data.polygons:
      if f.index//48<=2:
        f.material_index=1
    keyline(group,ear,.56,'#411D10')
    for mark,ink,width,route in [
      ('Crest','#571D16',.55,[(-3,4.51),(-11,-2.17),(-7,-8.01),(5.23,-2.56)]),
      ('Basin','#642919',.68,[(-1.76,4.11),(.6,.25),(.16,-1.95),(4.34,.034)]),
      ('Fold','#EC9C61',.33,[(3.45,4.2),(7.99,2.19),(9.62,-.212),(8.21,-2.07)])]:
      t=even(36)
      arc=[point(*path(route,u),3.31) for u in t]
      cord(group,mark+side,arc,[width*(.038+sin(pi*u)**.58) for u in t],paint(ink))
