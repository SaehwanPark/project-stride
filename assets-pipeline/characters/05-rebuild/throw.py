"""05W/X. Deltoid, biceps, triceps and the muscles of the forearm."""
from math import pi,sin,cos,exp
from marks import Rail,piece,even,cloth,keyline,ease,blend
from lacquer import paint,tone,stroke
from power import SKIN,SHADE,EDGE

# Lateral centre, depth, width and sagittal thickness in the source pose.
ARM=Rail([(204.49,80,-8,2,4),(207,83,-8,14.61,16.33),
          (214,86.21,-8,21.65,23.07),(227,89.54,-8.12,26.46,29.99),
          (242,93.32,-8.45,28.26,33.27),(255,95.68,-8.91,28.11,32.64),
          (269,98.02,-9.43,25.07,28.89),(282,101.68,-10.58,23.74,26.97),
          (301,105.63,-12.68,23.88,27.23),(318,111.32,-14.77,21.56,25.42),
          (336,118.87,-16.57,17.82,20.07),(347,122.82,-17.21,16.09,18.64),
          (357,126.3,-16.14,16.91,18.71),(367,130.32,-14.08,18.92,20.56),
          (383,136.77,-10.96,20.17,22.68),(399,144.16,-8.76,18.92,21.25),
          (419,151.48,-6.44,16.84,18.31),(437,160.43,-3.02,13.63,15.97),
          (456,166.37,.076,11.46,13.87),(470,170.49,1.44,10.81,13.09),
          (478,172.21,2.72,11.14,13.46),(484,172.81,3.2,10.81,12.72)])


def volume(a,y):
  u=sin(a)
  v=cos(a)
  def oval(height,width):
    return exp(-((y-height)/width)**2)
  def stripe(centre,width):
    return exp(-((u-centre)/width)**2)
  deltoid=1.33*oval(243+4*v,19.7)*u*u
  cut=oval(270.31-16*v+6*u,6.18)*ease(u,-1,.33)
  flexor=2.18*stripe(-.06,.49)*oval(299-10*u,27.12)
  extensor=1.78*stripe(.461-.01*(y-302),.322)*oval(310,24.11)
  channel=oval(328,22.41)*stripe(.424-.009*(y-312),.147)
  cubit=oval(347.12+8.72*u,5.29)*ease(v,-.37,.57)
  ulna=oval(353,7.39)*ease(v,-.56,-.9)
  palm=oval(382.11,29.23)*stripe(-.199-.0131*(y-387),.473)
  radius=oval(406,42.3)*stripe(.441-.006*(y-384),.219)
  arm=blend(ease(v,-.58,.38),extensor,flexor-channel*.94)
  r=deltoid-1.47*cut+arm-1.64*cubit+1.46*ulna+palm*1.83+radius
  lit=flexor*.41+deltoid*.52+palm*.65+radius*.43
  shadow=max(cut*.8,cubit*.82,channel*.68*ease(v,-.03,.71),ulna*.43)
  return r,lit,shadow


def limb(j,a,y,extra=0):
  x,z,w,d=ARM(y)
  r=volume(a,y)[0]+extra
  return (x+(w+r)*sin(a))*j,y,z+(d+r)*cos(a)


def build(side,j,code):
  c=piece(code+' Arm '+side)
  rows=[]
  angles=[2*pi*k/53 for k in range(53)]
  for f in even(121):
    rows.append([limb(j,a,204.49+(484-204.49)*f) for a in angles])
  o=cloth(c,'Drive'+side,rows,paint(SKIN,SHADE,'brush'),wrap=True,seal=True,inward=j>0,arm=side)
  def pigment(i,k,p):
    _,lit,s=volume(angles[k],p[1])
    sun=tone(SKIN).lerp(tone('#D7814E'),ease(lit,.45,1.34))
    return sun.lerp(tone('#87361B'),s),tone(SHADE).lerp(tone('#602314'),s)
  stroke(o,rows,pigment)
  line=keyline(c,o,.613,EDGE)
  from marks import drawing
  for v in line.data.vertices:
    x,y,z=drawing(v.co)
    blend_in=ease(y,268,220)*ease(abs(x),104,85)
    v.co=v.co.lerp(o.data.vertices[v.index].co,.89*blend_in)
