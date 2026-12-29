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
  (181,70.8,-15.45,27.2,-50.3),(190,70.45,-14.6,29.6,-52.4),
  (202,68.4,-14.2,31.3,-51.7),(219,65.5,-13,31.4,-48.2),
  (241,59.55,-6,32,-37),(253,58.66,-3,29,-35),(261,52,0,25,-31)
])


def cross(d,f,b,t):
  return d+(f-d if cos(t)>=0 else d-b)*cos(t)


def collar(y,t):
  w,d,f,b=NECK(y)
  tendon=exp(-((abs(sin(t))-.61+.19*ease(123,164,y))/.165)**2)
  return w*sin(t),y,cross(d,f,b,t)+tendon*max(0,cos(t))*ease(181,153,y)*1.37


def neck():
  g=part('03Z01 Neck')
  ob=surface(g,'Nape',rings(88,261,67,60,collar),warm(),True,True,zone='collar')
  outline(g,ob,lambda v:-.23+.77*ease(108,122,drawing(v.co)[1])*ease(182,167,drawing(v.co)[1]),LINER)
  def under(a,u):
    end=151.9-29*(1-cos(a))**.75-15*ease(1.16,1.39,abs(a))
    x,y,d=collar(mix(103,end,u),a)
    return x+.146*sin(a),y,d+.146*cos(a)
  surface(g,'Under chin',[[under(mix(-1.39,1.39,k),v) for k in along(52)]
                           for v in along(19)],pigment('#EFAA8B','#DD9077'),zone='collar')

# Sleeveless pattern block. The v axis goes from the neck opening over
# each shoulder to the armhole base then down to the curved lower edge.
# Jersey and side panels are cut on this one surface.
SHIRT=Curve([
  (157,24,-12,12,-37),(163,36,-13,16,-44),(171,53,-15,21,-50),
  (180,74.9,-15,33.1,-54.8),(195,74.89,-13,42,-55.6),
  (218,64.12,-7,61,-54.7),(238,61.3,-1,70.8,-51.4),
  (249,61.7,0,72,-48),(262,60.2,1,69.3,-43.7),
  (275,56.66,1.5,64.1,-38.2),(298,52.1,3.2,63,-35),
  (319,47.4,4.2,61.3,-35.1),(330,49.35,3.4,61.5,-36.8),
  (338,48.63,2.77,61.2,-37.8),(358,57.67,.5,62.1,-42.8),
  (376,66.88,-.6,63.2,-48.5),(395,73.34,-1,62.21,-54.2),
  (411,73.66,-3,60,-55.8)
])
CUT=Curve([(157,0),(165,0),(170,.22),(178,.542),(189,.681),(207,.492),
           (222,.378),(237,.294),(247,.16),(251,0),(412,0)])


def top_y(t):
  return 159.6+20.6*max(0,cos(t))**2.6+2.12*max(0,-cos(t))**2


def hem_y(t):
  return 393+17.53*max(0,cos(t))**2.1-8.17*max(0,-cos(t))**2


def knit(y,t,pad=0):
  w,d,f,b=SHIRT(y)
  c=cos(t)
  s=sin(t)
  # Slight tension on the two front panels, eased into the waist.
  force=exp(-((y-249)/24)**2)*max(0,c)**2
  fold=.94*ease(304,333,y)*ease(355,330,y)*sin(2*t-.47*y)
  x=w*s
  z=cross(d,f,b,t)+force*(3.45*exp(-((abs(s)-.43)/.35)**2)-2.89)
  blend=ease(top_y(t)+14,top_y(t),y)
  xn,_,zn=collar(y,t)
  # The yoke follows the exposed shoulder. Its armhole is open on both sides.
  return (mix(x,xn,blend)+(pad+fold+1.27*blend+2.04*ease(205,183,y))*s,y,
          mix(z,zn,blend)+(pad+fold+1.27*blend+2.04*ease(205,183,y))*c)


def armhole(v,q,rear):
  # q runs outwards from the middle in each quadrant.
  t=pi/2*q
  if rear:
    t=pi-t
  y=mix(top_y(t),251,v)
  t=pi/2-CUT(y)[0]
  t=pi-q*t if rear else q*t
  return y,t


def block(g,coat,color):
  for rear in (False,True):
    for side in (1,-1):
      def join(u,v):
        if v<=.5:
          y,t=armhole(v*2,u,rear)
        else:
          t=pi*.5*(2-u if rear else u)
          y=mix(251,hem_y(t),v*2-1)
        return knit(y,t*side)
      rows=[[join(u,v) for u in along(27)] for v in along(68)]
      suffix=('Back' if rear else 'Front')+('L' if side==1 else 'R')
      ob=surface(g,coat+suffix,rows,color,flip=(side<0)!=rear,zone='tank')
      outline(g,ob,.59)


def shirt():
  block(part('03Z02 Jersey block'),'Fitting.',pigment('#2948A5','#192E6C'))

# x-axis, thickness, wrist axis, front and back. Keep an elbow point on
# the trailing edge. The inside of each forearm turns toward the palm.
ARM=Curve([
  (177.36,64.2,2.4,-18.2,-14.5,-20.6),(178.5,65.7,8.4,-18,-5,-29),
  (182,67.6,12.9,-18.2,1,-35),(191,69.4,18.1,-18.8,5.1,-43),
  (204,70.98,19.68,-18.4,7.8,-48),(219,72,19.7,-18.7,7.9,-48.9),
  (239,73.4,18.1,-18.9,4,-45.6),(251,76.35,16.25,-19.26,1.1,-42.1),
  (272,79.55,16,-20.42,-1.8,-41.02),(291,83.92,14.84,-21.83,-4.7,-39.87),
  (306,86.74,13.46,-23.46,-7.1,-40.2),(318,88.76,13.47,-25.12,-6.24,-42.6),
  (327,91.85,14.25,-24.87,-3.37,-43.1),(341,95.41,17.32,-21,.66,-40.23),
  (358,100.56,18.48,-17,3.6,-34.3),(378,107.03,16.4,-11.43,7.65,-27.4),
  (400,114.62,13.1,-4.52,11,-19.48),(424,122.86,10.66,3.46,16.5,-9.92),
  (439,127.7,9.49,8.45,20.2,-3.52),(445,129.89,9.74,9.78,21.55,-2.27),
  (452,131.37,9.47,11.34,23.22,-.13),(459,132.41,8.58,11.55,22.1,1.01)
])


def reach(y,t,side,pad=0):
  x,w,d,f,b=ARM(y)
  s=sin(t)*side
  c=cos(t)
  rear=exp(-((y-323)/9)**2)*max(0,-c)**4
  roll=.91*exp(-((y-352)/25)**2)*max(0,s+c)**2
  wrist=exp(-((y-446)/4)**2)*max(0,s)**4
  return ((x+(w+pad)*s+roll*.33+wrist*.68)*side,y,
          cross(d,f,b,t)+pad*c-2.23*rear+roll*.51)


def arms():
  for name,j in SIDE.items():
    g=part('03Z0'+('3' if name=='L' else '4')+' Arm '+name)
    rows=rings(177.36,459,69,40,lambda y,t:reach(y,t,j))
    ob=surface(g,'Relaxed arm.'+name,rows,warm(),True,True,zone='arm',side=name)
    def edge(v):
      x,y,d=drawing(v.co)
      opening=ease(58,81,j*x)+ease(200,254,y)
      return mix(-.31,.58,min(1.,opening)*ease(455,444,y))
    outline(g,ob,edge,LINER)
    # A small satin highlight high on the deltoid, diagonal elbow crease.
    def fleck(token,curve,color):
      strip=Curve([(i,*r) for i,r in enumerate(curve)])
      rows=[]
      for v in along(23):
        y,a,b=strip(v*(len(curve)-1))
        rows.append([reach(y,j*mix(a,b,k),j,.41) for k in along(6)])
      surface(g,token+'.'+name,rows,color,flip=j<0,zone='arm',side=name)
    fleck('Shoulder light',[(183.8,.11,.13),(186,-.07,.31),(188.6,-.05,.33),
          (190,.14,.18)],'#FFE6CE')
    fleck('Inside elbow',[(308,-.59,-.55),(319,-.34,-.12),(325,-.15,.019),
          (332,.034,.06)],pigment('#E99E7D','#DA8C69'))
    fleck('Forearm light',[(339,.38,.4),(355,.38,.54),(373,.435,.47)],'#FFDFC0')
