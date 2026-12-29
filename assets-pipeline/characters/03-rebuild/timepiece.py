"""03. White wristwatch on the uncovered left arm. The dial records the
position of the hands on the kit drawing. It does not report race time.
"""
from math import cos,pi,sin
from mathutils import Vector
from drafting import along,mix,outline,part,pigment,surface
from body import reach
from jersey import edge

MIST='#F9FBFF'
SHADOW='#B0BAD6'
METAL='#71809F'
INK='#273853'


def strap_at(a,h,extra=0):
  return reach(443.17-3.9*sin(a)+3.36*cos(a)+h,a,1,1.67+extra)


def strap():
  g=part('03W07 Strap')
  rows=[[strap_at(k*pi/36,14*u-7,.61*sin(pi*u)) for k in range(72)] for u in along(10)]
  for limit in [-7,7]:
    wall=[[strap_at(k*pi/36,limit,d) for k in range(72)] for d in (-2.17,0)]
    surface(g,'Strap wall.'+str(limit),wall,pigment('#CFD5EC',METAL),True,
            flip=limit>0,zone='watch')
  ob=surface(g,'Belt',rows,pigment(MIST,SHADOW),True,zone='watch')
  outline(g,ob,.46,INK)
  for i in [7,-7]:
    edge(g,'Facing.'+str(i),[strap_at(q*pi/36,i) for q in range(72)],.51,METAL,zone='watch')
  for t in (-1.86,-1.46):
    edge(g,'Keep.'+str(t),[strap_at(t,u*14-7,.94) for u in along(8)],
         .93,pigment('#DDE1F0',METAL),False,zone='watch')
  for i in (-6.5,6.5):
    edge(g,'Bar.'+str(i),[strap_at(-1.86+.4*u,i,1) for u in along(8)],
         .8,METAL,False,zone='watch')


# Down the forearm, across the dial and out from the wrist, in drawing units.
V=Vector((.288,.92,.27)).normalized()
U=V.cross(Vector((.93,-.366,.249))).normalized()
N=U.cross(V).normalized()
AXIS=Vector((138.65,439.29,10.29))


def local(x,y,z):
  return tuple(AXIS+U*x+V*y+N*z)


def ring(group,name,profile,color):
  rows=[[local(r*cos(i*pi/26),r*sin(i*pi/26),z) for i in range(52)] for z,r in profile]
  return surface(group,name,rows,color,True,True,flip=True,zone='watch')


def case():
  g=part('03W08 Dial')
  rim=ring(g,'Case',[(4.41,8.83),(4.29,9.52),(3.51,10.12),
        (1.56,10.34),(-.86,9.59),(-2.11,8.24)],pigment('#F2F3FD','#9DAAC5'))
  outline(g,rim,.42,INK)
  ring(g,'Inside',[(4.61,8.44),(4.41,8.89),(4.21,8.9)],METAL)
  ring(g,'Dial',[(4.84,8.28),(4.77,8.45),(4.66,8.5)],pigment('#FDFEFE','#E7E9EE'))
  def line(name,u,v,d,r,c):
    edge(g,name,[local(mix(u[0],v[0],s),mix(u[1],v[1],s),d)
                 for s in along(4)],r,c,False,zone='watch')
  for i in range(12):
    a=i*pi/6
    r=6.41 if i%3==0 else 6.96
    line('Tick.'+str(i),(r*cos(a),r*sin(a)),(8*cos(a),8*sin(a)),5.02,.19,METAL)
  line('Hour',(0,0),(-3.5,-2.9),5.3,.51,INK)
  line('Minute',(0,0),(5.08,-3.27),5.77,.36,INK)
  ring(g,'Post',[(6.4,.48),(6.21,.97),(5.06,1.06)],INK)
  line('Crown',(9.47,0),(11.18,0),1.51,1.24,METAL)
