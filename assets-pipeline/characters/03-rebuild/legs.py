"""03. Thigh arc, inward knee and two off-axis calf heads."""
from math import cos,exp,pi,sin
from drafting import Curve,SIDE,along,drawing,ease,mix,outline,part,pigment,surface
from body import LINER,cross,rings,warm

LEG=Curve([
  (446,43.6,31,2.1,44,-31),(460,44.35,37,3,52,-42),
  (480,45,40.6,4.75,57,-44.61),(501,46.16,41.83,6.8,60.1,-44),
  (516,46.92,41.83,8.1,60.66,-41.7),(534,47.29,40.62,9.21,59,-38.41),
  (555,47.27,38.3,10.86,55.9,-34.22),(581,46.01,34.42,11.19,50.84,-30.63),
  (606,45.97,29.2,9.74,44.16,-25.21),(622,46.21,26.6,7.32,38.37,-22.2),
  (637,46.52,26.24,6.14,37.51,-23.6),(646,47.09,25.6,4.84,36.6,-25.2),
  (663,50.02,23.22,-1.66,28.64,-27.12),(677,54.31,22.79,-6.41,21.2,-33.96),
  (692,56.82,25.13,-10.06,19.53,-40.52),(712,58.73,28.7,-13.36,17.92,-47.58),
  (735,59.1,29.42,-15.25,15.25,-51.68),(750,60.01,28.22,-15.21,13.87,-50.17),
  (770,62.34,24.5,-14.69,12.2,-46.05),(794,66.17,20.38,-14.11,9.88,-41.8),
  (813,67.36,17.86,-13.41,8.5,-36.87),(854,67.24,14.28,-11.9,6.2,-30.9),
  (878,67.26,13.11,-10.23,6.8,-27.9),(893,67.06,14.32,-10.04,8.11,-29.81),
  (907,67.04,16.65,-9.95,11.6,-32.71),(922,67.1,16.11,-7.22,14.61,-30.07),
])


def contour(y,t,j,extra=0):
  axis,w,d,f,b=LEG(y)
  u=j*sin(t)
  v=cos(t)
  kneecap=exp(-((y-645.1)/13)**2)*max(0,v)**6
  wide=exp(-((y-593)/44)**2)*max(0,u)**3
  vastus=exp(-((y-623)/18)**2)*max(0,-u)**3
  medial=exp(-((y-716)/39)**2)*max(0,-u)**2
  return (j*(axis+(w+extra)*u+.83*wide-1.03*vastus-2.2*medial),
          y,cross(d,f,b,t)+extra*v+2.47*kneecap-2.88*medial)


def legs():
  for side,j in SIDE.items():
    g=part('03Z'+('12' if j==1 else '13')+' Leg '+side)
    # Leave enough overlap for the sock cuff on the inside of each calf.
    rows=rings(446,818,84,48,lambda y,t:contour(y,t,j))
    obj=surface(g,'Pace.'+side,rows,warm(),True,True,zone='leg',side=side)
    outline(g,obj,lambda v:mix(-.16,.67,ease(499,519,drawing(v.co)[1])),LINER)

    patella(g,side,j)


def patella(g,side,j):
  def band(label,guides,color):
    fn=Curve([(k,*r) for k,r in enumerate(guides)])
    strip=[]
    for t in along(21):
      y,a,b=fn(t*(len(guides)-1))
      strip.append([contour(y,j*mix(a,b,f),j,.48) for f in along(9)])
    surface(g,label+'.'+side,strip,color,flip=j<0,zone='leg',side=side)
  band('Knee edge',[(627,-.91,-.89),(638,-.89,-.69),(648,-.76,-.49),
       (656,-.53,-.36),(667,-.31,-.29)],pigment('#F6BE99','#E39771'))
  band('Knee light',[(644,-.029,.05),(646,-.14,.26),(648,-.11,.19),
       (650,.02,.05)],'#FFE1C3')
  band('Runner light',[(534,.27,.28),(545,.2,.46),(570,.24,.39),
       (599,.29,.31)],pigment('#FFE0C1','#EDAA86'))
  band('Tibia light',[(671,.2,.22),(695,.05,.23),(722,.017,.19),
       (744,.012,.025)],pigment('#FFE0C1','#ECAA85'))
  band('Back fold',[(631,2.48,2.51),(648,2.54,2.75),(662,2.6,2.74),
       (670,2.59,2.62)],pigment('#F6C09F','#DF9676'))
