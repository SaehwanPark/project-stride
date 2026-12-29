"""05K. Sweep the widow's peak, temple, ear notch and nape up to a common tie."""
from math import pi,sin,cos,acos,exp
from mathutils import Vector
from marks import Rail,blend,ease,even,piece,cloth,keyline
from lacquer import paint,stroke,tone

# The parameter measures locks around each half of the head, not azimuth.
MARGIN=Rail([(0,0,87.95,44.71),(.65,6.23,85.6,43.06),(1.8,15.47,85.35,39.15),
             (2.93,23.39,89.17,32.24),(3.8,28.66,97.63,25.33),
             (4.69,32.31,109.71,21.1),(5.26,34.89,123.32,12.95),
             (5.79,35.95,116.51,2.68),(6.5,34.93,116.63,-6.49),
             (7.03,33.77,133.42,-13.51),(7.7,27.91,146.77,-14.07),
             (8.67,19.89,154.73,-16.87),(10,12.43,157.23,-18.81),
             (11.14,5.93,158.23,-20.63),(12,0,158.4,-20.74)])
ORIGIN=Vector((0,108,-3.9))
RADII=Vector((42.33,47.81,55.64))
POLE=Vector((0,-.699,-.715)).normalized()
HUB=ORIGIN+POLE*RADII
INK='#190F11'


def root(k,t):
  a=abs(k)
  x,y,z=MARGIN(a)
  end=Vector((x if k>0 else -x,y,z))-ORIGIN
  p=Vector([c/w for c,w in zip(end,RADII)])
  length=p.length
  start=p.normalized()
  theta=acos(start.dot(POLE))
  tip=abs(sin(pi*k))
  along=t+.053*ease(a,7.5,9)*tip**.54*(1-t)**5
  along+=.017*tip**.65*ease(a,4,1)*(1-t)**5
  phase=theta*(1-along)
  ray=(start*sin(phase)+POLE*sin(theta-phase))/sin(theta)
  radius=blend(ease(t,-.019,.41),length,1)
  ridge=.042*tip**.68*ease(t,-.097,.147)*ease(t,1,.782)
  return ORIGIN+(ray*RADII)*(radius+ridge)


def cap():
  c=piece('K Pulled hair')
  layers=[.998*(1-u) for u in even(55)]
  angles=[i/11-12 for i in range(264)]
  rows=[[root(k,t) for k in angles] for t in layers]
  rows.append([p.lerp(ORIGIN,.142) for p in rows[-1]])
  o=cloth(c,'Satin cap',rows,paint('#442927','#211618','brush'),wrap=True,inward=True)
  def pigment(i,j,p):
    t=layers[min(i,len(layers)-1)]
    a=angles[j]
    groove=ease(abs(sin(pi*a)),0,.87)
    light=.04+.93*groove*ease(t,.87,.43)
    return tone('#29191A').lerp(tone('#472C2C'),light),tone('#1C1214').lerp(tone('#2C1D21'),light)
  stroke(o,rows,pigment)
  keyline(c,o,.59,INK)
