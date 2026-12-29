"""The palms rest obliquely against the line of the arms.
Local coordinates across a palm, down and toward the index finger.
"""
from math import cos,sin
from mathutils import Vector
from tracing import TAU,Rows,unit,weave,mix,ramp,border,span,BOTH
from melon import DERMIS,TAN,INK
from colours import dye
from plumb import bell

ROOT=Rows([(401.2,150.71,20.05,9.14,11.92),
           (411.48,154.57,21.3,9.4,12.7),
           (420.26,157.75,22.24,11.33,16.7),
           (430.43,159.44,23.76,12.53,20.68),
           (439.56,161.82,24.19,11.26,22.42),
           (446.14,163.54,24.57,10.4,22.61),
           (452.81,164.74,24.,9.89,21.92),
           (458.36,164.12,24.17,7.81,19.91),
           (461.92,162.89,24.38,.11,12.36)])


def plane(j,x,y,z):
  return Vector((j*x,y,z))


def basis(j):
  radial=plane(j,.947,0.,.321).normalized()
  first=plane(j,-.321,0.,.947).normalized()
  return radial,first


def point(j,u,y,v):
  across,along=basis(j)
  return plane(j,164.,y,24.26)+u*across+v*along


def hands():
  c=unit('AA Palms')
  for k,j in BOTH:
    a,b=basis(j)
    rows=[]
    for t in span(32):
      y=mix(401.2,461.92,t)
      x,z,w,d=ROOT(y)
      row=[]
      for theta in span(40,True):
        h=sin(TAU*theta)
        q=cos(TAU*theta)
        ball=2.27*bell(y-436,13.27)*bell(q-.62,.33)*min(0.,h)
        bend=1.11*bell(y-452.,8.7)*max(h,0.)*cos(11.6*q)
        spread=.39*bell(y-452.,16.)
        p=plane(j,x,y-7.13*max(-q,0.)*ramp(439.,458.,y),z)
        row.append(p+a*(h*(w+spread)+ball+bend)+b*(q*d))
      rows.append(row)
    palm=weave(c,'Palm '+k,rows,dye(DERMIS,TAN),circ=True,flip=j<0,palm=k)
    border(c,palm,.461,INK)


# Y ordinates and local distances from the palm at each joint.
THUMB=Rows([(422.2,-4.93,10.32,3.24,4.07),(433.72,-6.81,14.17,7.43,7.89),
            (441.8,-9.79,18.41,6.79,7.51),(450.03,-12.51,19.94,5.36,5.6),
            (462.82,-12.84,19.21,4.93,5.48),(467.08,-12.52,19.25,4.82,5.24),
            (473.88,-11.24,20.37,4.18,4.47),(476.32,-10.67,20.44,2.72,3.41),
            (477.46,-10.6,20.47,.16,.11)])
INDEX=Rows([(446.62,.29,14.75,3.41,3.12),(454.36,1.59,15.44,6.32,5.52),
            (465.87,4.82,16.81,5.47,4.82),(474.6,5.92,17.39,5.46,5.07),
            (486.73,2.57,17.6,4.48,4.29),(492.88,.09,18.41,3.63,3.71),
            (494.53,-1.12,18.2,2.64,2.61),(495.7,-1.42,18.13,.12,.06)])
MIDDLE=Rows([(446.91,.71,4.03,3.77,3.34),(455.31,2.45,5.24,6.19,5.77),
             (466.11,5.84,5.8,5.51,5.24),(477.56,6.01,5.87,5.61,5.02),
             (491.3,1.43,5.72,4.62,4.44),(497.73,-2.94,5.64,4.01,4.04),
             (500.92,-5.04,5.71,2.52,2.55),(502.01,-5.51,5.72,.14,.17)])
RING=Rows([(444.23,.81,-5.38,3.44,3.12),(454.82,2.28,-5.78,5.91,5.72),
           (462.81,4.84,-6.13,5.21,5.04),(474.83,5.12,-6.71,5.04,4.92),
           (487.72,.19,-6.81,4.57,4.32),(493.81,-4.85,-6.85,4.03,3.84),
           (496.18,-7.52,-6.73,2.3,2.44),(497.26,-7.79,-6.72,.06,.08)])
LITTLE=Rows([(441.97,.38,-13.33,3.19,3.05),(448.71,1.02,-15.96,5.21,4.83),
             (459.84,3.76,-16.89,4.66,4.38),(466.51,4.12,-17.87,4.8,4.41),
             (478.14,-1.63,-18.26,3.88,3.84),(482.36,-5.31,-18.61,3.16,3.31),
             (484.53,-7.12,-18.64,1.68,1.72),(485.41,-7.5,-18.65,.12,.09)])
FINGERS=[('AB','Thumb',THUMB),('AC','Index',INDEX),('AD','Middle',MIDDLE),
         ('AE','Ring',RING),('AF','Little',LITTLE)]


def pad(j,route,y,az,fat=0.):
  u,v,w,d=route(y)
  return point(j,u+(fat+w)*sin(az),y,v+(d+fat)*cos(az))


def digit(index):
  tag,name,route=FINGERS[index]
  c=unit(tag+' '+name)
  for k,j in BOTH:
    grid=[]
    for h in range(len(route.x)-1):
      for t in span(5,True):
        y=mix(route.x[h],route.x[h+1],t)
        grid.append([pad(j,route,y,a*TAU) for a in span(20,True)])
    grid.append([pad(j,route,route.x[-1],a*TAU) for a in span(20,True)])
    tip=weave(c,name+' '+k,grid,dye(DERMIS,TAN),circ=True,flip=j<0,palm=k,finger=name)
    border(c,tip,.414,INK)


def nails():
  c=unit('AG Nails')
  for i,(_,digit_name,route) in enumerate(FINGERS):
    h=route.x[-1]
    u=.036 if i==0 else TAU*.25
    for k,j in BOTH:
      mesh=[]
      for t in span(12):
        y=mix(h-(10.49 if i==0 else 9.51 if i!=4 else 7.41),h-1.99,t)
        width=.67-.38*ramp(.21,0.,t)-.26*ramp(.86,1.,t)
        mesh.append([pad(j,route,y,u+width*(2*s-1),.13) for s in span(10)])
      nail=weave(c,digit_name+' nail '+k,mesh,dye('#FFE3C4','#E79B73'),
                 flip=j<0,palm=k,finger=digit_name)
      border(c,nail,.126,'#A85741')
