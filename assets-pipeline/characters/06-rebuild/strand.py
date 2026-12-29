"""Follow a drawn trajectory from the part to the tapered tip of one lock."""
from math import radians,cos,sin,exp
from mathutils import Vector
from tracing import TAU,Rows,weave,span,mix,ramp,border,clamp
from fir import DEEP,patina,streak
from colours import colour


def glaze(t,u,q,spark,tilt,fade,streaks):
  upper=(.88+.12*cos(4*u-1.02))*ramp(-.36,.816,q)
  hill=ramp(.02,.38,t)*(1-ramp(.54,1.,t))
  green=mix(colour('#122118'),colour('#4B632E'),upper*(.54+.272*hill))
  # Wide curved reflection. Gentle peaks are aligned with the length of the fibre.
  beam=t-spark+tilt*u-.043*cos(6*u)-.026*cos(13*u+.71)
  flash=(1-ramp(.033,.078,abs(beam)))*(.61+.39*cos(8.12*u+.28))
  thread=exp(-((u+.517-.19*t)/.057)**2)
  shine=upper*streaks*(.83*flash+.13*thread*hill)
  green=mix(green,colour('#9BB751'),shine)
  dark=ramp(.75,1.,abs(u))*.63+.24*(1-ramp(.27,.5,abs(u-.17)))
  green=mix(green,colour(DEEP),dark*.48)
  if fade:
    tip=mix(colour('#5CA96D'),colour('#B7FFAE'),.32+.68*upper)
    green=mix(green,tip,ramp(.59,.658,t-.017*sin(8*u)+.062*u))
  if streaks==0:
    green=mix(colour('#1A321C'),green,.24*ramp(.61,1.,t))
  return green


def lock(c,title,knots,*,spark=.46,tilt=.0,fade=False,weight=.436,streaks=1.,
         rows=48,slices=28,**flags):
  # ordinates x, y, depth / half-width, thickness / outward azimuth
  route=Rows(knots)
  grid=[]
  dyed=[]
  for t in span(rows):
    x,y,z,w,h,az=route(t)
    spine=Vector((x,y,z))
    arrow=Vector(route(t+.001)[:3])-Vector(route(t-.001)[:3])
    tangent=arrow.normalized()
    flow=Vector((sin(radians(az)),0,cos(radians(az))))
    along=tangent.cross(flow).normalized()
    rise=along.cross(tangent)
    ring=[]
    for angle in span(slices,True):
      u,q=sin(TAU*angle),cos(TAU*angle)
      rib=1.-.114*(.5+.5*cos(7.71*u+1.19*t))**4
      v=spine+along*u*max(.026,w)+rise*q*max(.037,h)*rib
      if v.y<34.:
        # Rest the broad roots on the rounded crown. Smooth the transition into the leaf.
        base=9.21+.0091*(v.x*v.x+.74*(v.z+4.)**2)
        bevel=max(0.,4.-abs(base-v.y))
        v.y=mix(max(v.y,base)+bevel*bevel/16.,v.y,ramp(19.,34.,v.y))
      ring.append(v)
      dyed.append(glaze(t,u,q,spark,tilt,fade,streaks))
    grid.append(ring)
  part=weave(c,title,grid,patina(),circ=True,**flags)
  streak(part,dyed)
  if weight:
    border(c,part,weight,DEEP)
  return part
