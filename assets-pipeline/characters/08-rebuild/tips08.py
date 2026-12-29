"""Phalanges in the resting pose. Dorsal is lateral, thumbs face the track."""
from math import sin,cos,tau,pi,sqrt
from mathutils import Vector
from grid08 import BOTH,fabric,lining,mix,group,steps,Rail,gate,spot
from tint08 import cell

# Carpometacarpal for the thumb, knuckles for the remaining digits. Follow
# each with the two bending points and the distal end. Measured in artwork.
FINGERS={
  'Thumb':((151.14,487.2,32.6),(141.4,503.4,45.4),(140.3,519.54,48.21),(141.8,533.2,49.77)),
  'Index':((159.84,514.17,42.09),(159.43,534.87,42.36),(153.26,548.77,42.54),(145.73,557.45,42.73)),
  'Middle':((162.13,516.85,31.09),(163.31,541.42,31.04),(156.88,556.59,32.05),(148.11,566.11,32.31)),
  'Ring':((163.06,515.2,20.98),(165.43,537.08,20.34),(159.53,551.78,20.7),(151.18,562.09,21.21)),
  'Little':((162.3,510.63,11.83),(165.46,528.95,10.58),(160.44,540.86,10.39),(153.31,550.54,10.64)),
}
RADIUS={'Thumb':(7.71,5.26,4.57,3.94),
        'Index':(5.8,4.69,4.06,3.43),
        'Middle':(5.97,4.77,4.16,3.57),
        'Ring':(5.61,4.29,3.92,3.21),
        'Little':(5.1,3.94,3.29,2.86)}


def digit(name):
  path=FINGERS[name]
  a,b,c,h=RADIUS[name]
  width=Rail((-.28,a*.24),(.0,a),(.758,b*.961),(1.,b),(1.43,c*.963),(2.,c),(2.78,h),(3.,h))
  curve=Rail(*[(float(i),x,t,z) for i,(x,t,z) in enumerate(path)])
  def draw(j,u,r,inflate=.0):
    w=width(u)[0]
    off=max(.0,-u)
    axis=Vector(curve(min(u,3.)))
    if off:axis.y-=off*18.2
    below=min(3.,u+.025)
    above=max(.0,u-.025)
    tang=Vector(curve(max(.03,below)))-Vector(curve(min(2.97,above)))
    tang.normalize()
    fwd=Vector((.0,.0,1.))
    outer=tang.cross(fwd).normalized()
    forward=outer.cross(tang).normalized()
    th=max(.0,min(1.,(3.-u)/.28))
    dome=sqrt(max(.00011,th*(2.-th)))
    w=(w+inflate)*dome
    if name=='Thumb':r-=.85
    p=axis+outer*sin(r)*w*1.06+forward*cos(r)*w
    return j*p.x,p.y,p.z

  return draw


def carve(c,j,k,name,colour,inflate=.0):
  at=digit(name)
  rows=[]
  for v in steps(32):
    u=mix(-.28,2.67,v)
    rows.append([at(j,u,s*tau,inflate) for s in steps(19,False)])
  for v in steps(11):
    u=3.-.322*(1.-v)**1.59
    rows.append([at(j,u,s*tau,inflate) for s in steps(19,False)])
  title='Covered '+name if inflate else name
  finger=fabric(c,title+' '+k,rows,colour,inside=j<0,loop=True,side08=k,digit08=name)
  lining(c,finger,.43 if inflate else .307)
  return finger


def add(name):
  code='F'+str(list(FINGERS).index(name))
  for k,j in BOTH:
    c=group(code+k,name+' '+k)
    carve(c,j,k,name,cell('#FA9F70','#C05C3C'))


def draw():
  add('Thumb')


def nails():
  for k,j in BOTH:
    c=group('Nail'+k,'Short nails '+k)
    for name in FINGERS:
      surface=[]
      axis=.96 if name=='Thumb' else 1.72
      pos=digit(name)
      for r in steps(12):
        edge=[]
        for v in steps(11):
          at=2.54+.316*(2.*r-1.)*(1.-.36*(2.*v-1.)**4)
          a=axis+.68*(2.*v-1.)*(1.-.21*abs(2.*r-1.)**6)
          edge.append(pos(j,at,a,.145))
        surface.append(edge)
      fabric(c,'Nail '+name+' '+k,surface,cell('#FFBD99','#D37658'),
             inside=j<0,side08=k,digit08=name)
