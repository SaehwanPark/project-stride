"""S115. The stationary runner, fitted with an opaque training set.

Contours are drawn against 03 Y, with positive X on the watch side.
"""
from math import cos, exp, pi, sin
from drafting import Curve,SIDE,along,drawing,ease,mix,outline,part,pigment,surface

LINER='#733F3B'


def warm():
  return pigment('#FFD5B5','#EAA181')


def rings(lo,hi,count,res,point):
  return [[point(mix(lo,hi,u),k*2*pi/res) for k in range(res)] for u in along(count)]


NECK=Curve([
  (88,16.1,-10,13,-28),(102,19.9,-8,13.4,-32.4),
  (118,20.8,-9,17.4,-31.9),(132,19.4,-10.4,14.7,-32.3),
  (144,19.22,-11.1,11.79,-33.2),(151,19.9,-11.1,10.06,-34.1),
  (157,22.5,-11.51,9.07,-36.1),(163,34.2,-12.1,10.7,-41.8),
  (169,50.7,-13.5,16.2,-45.3),(176,68.4,-15,23.3,-48.7),
  (181,72.8,-15.45,27.2,-50.3),(190,73.52,-14.6,29.6,-52.4),
  (202,72.6,-14.2,33.3,-51.7),(219,66,-13,31.4,-50.8),
  (241,54,-10,32,-37)
])


def cross(d,f,b,t):
  return d+(f-d if cos(t)>=0 else d-b)*cos(t)


def collar(y,t):
  w,d,f,b=NECK(y)
  tendon=exp(-((abs(sin(t))-.61+.19*ease(123,164,y))/.165)**2)
  return w*sin(t),y,cross(d,f,b,t)+tendon*max(0,cos(t))*ease(181,153,y)*1.37


def neck():
  g=part('03Z01 Neck')
  ob=surface(g,'Nape',rings(88,241,58,60,collar),warm(),True,True,zone='collar')
  outline(g,ob,lambda v:.54*ease(108,122,drawing(v.co)[1])*ease(182,167,drawing(v.co)[1]),LINER)
  def under(a,u):
    end=151.9-29*(1-cos(a))**.75-15*ease(1.16,1.39,abs(a))
    x,y,d=collar(mix(103,end,u),a)
    return x+.146*sin(a),y,d+.146*cos(a)
  surface(g,'Under chin',[[under(mix(-1.39,1.39,k),v) for k in along(52)]
                           for v in along(19)],pigment('#EFAA8B','#DD9077'),zone='collar')
