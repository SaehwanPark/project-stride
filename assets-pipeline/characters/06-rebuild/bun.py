"""Paired low chignons held with two unequal pins each."""
from math import sin,cos,pi
from mathutils import Vector
from tracing import BOTH,TAU,span,unit,weave,border,mix,ramp
from colours import colour,dye
from fir import patina,streak,DEEP


def frame(j):
  eye=Vector((46.05*j,85.55,-42.54))
  outward=Vector((j*.739,0,-.674)).normalized()
  u=Vector((.674*j,0,.739)).normalized()
  return eye,outward,u,Vector((0.,1.,0.))


def heart():
  c=unit('S Rosette')
  for key,j in BOTH:
    eye,ray,u,v=frame(j)
    rows=[]
    tones=[]
    for y in span(34):
      h=(y-.5)*pi*.99994
      row=[]
      for a in span(54,True):
        phi=a*TAU
        arm=u*cos(phi)+v*sin(phi)
        knot=cos(phi*4-2.79*h)
        rad=cos(h)*(25.02+knot*1.61)
        face=sin(h)*(24.29+cos(h)*knot*4.21)
        row.append(eye+ray*face+arm*rad)
        tones.append(mix(colour('#172314'),colour('#455B2B'),.37+.25*knot))
      rows.append(row)
    core=weave(c,'Coil '+key,rows,patina(),circ=True,flip=j==1)
    streak(core,tones)
    border(c,core,.69,DEEP)


def braid():
  c=unit('T Garland')
  for key,j in BOTH:
    eye,ray,u,v=frame(j)
    for i in range(3):
      # Three locks weave past one another, dipping into and coming out of the bun.
      def cord(theta):
        turn=4.*theta+TAU*i/3
        radial=u*cos(theta)+v*sin(theta)
        path=eye+ray*(14.91+5.17*sin(turn))
        return path+radial*(18.42+4.67*cos(turn))
      grid=[]
      tint=[]
      for step in span(156,True):
        arc=TAU*step
        p=cord(arc)
        tangent=(cord(arc+.005)-cord(arc-.005)).normalized()
        ridge=tangent.cross(ray).normalized()
        upward=ridge.cross(tangent)
        row=[]
        for ang in span(20,True):
          a=ang*TAU
          row.append(p+ridge*5.3*sin(a)+upward*4.92*cos(a))
          top=ramp(-.66,.943,cos(a)-.17*sin(arc))
          gleam=.88+.12*cos(8*arc+sin(a)*1.98)
          # The lighter dye follows the plait's inner rim across each crossover.
          leaf=mix(colour('#618342'),colour('#C0F59B'),gleam*top)
          moss=mix(colour('#172612'),colour(('#394E24','#465E2A','#354B21')[i]),gleam*top)
          inside=-cos(4*arc+TAU*i/3)+.31*sin(4*arc+TAU*i/3)
          shade=mix(moss,leaf,ramp(.08,.57,inside+(1.42 if i==0 else -.182)))
          tint.append(shade)
        grid.append(row)
      rope=weave(c,f'Braid {key}{i}',grid,patina(),circ=True,join=True)
      streak(rope,tint)
      border(c,rope,.59,DEEP)


def pins():
  c=unit('U Pins')
  for k,j in BOTH:
    for i,end in enumerate([(81.35*j,34.22,-94.82),(86.77*j,52.45,-102.86)]):
      root=Vector((j*42.82,85.16+i*2.31,-41.62))
      pole=Vector(end)-root
      wide=pole.cross(Vector((0,1,0))).normalized()
      top=wide.cross(pole).normalized()
      section=[]
      swatch=[]
      for t,r in [(0,.031),(.025,1.63),(.7,1.62),(.988,1.6),(.997,.99),(1,.01)]:
        row=[]
        for a in span(20,True):
          cap=cos(TAU*a)
          row.append(root+pole*t+wide*r*sin(TAU*a)+top*r*cap)
          swatch.append(mix(colour('#C2FD00'),colour('#F5FFE2'),ramp(.83,.992,-cap)))
        section.append(row)
      rod=weave(c,'Stick '+k+str(i),section,patina(),circ=True)
      streak(rod,swatch)
      border(c,rod,.62,DEEP)
