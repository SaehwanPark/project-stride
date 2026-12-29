"""Three ropes cross alternately near and far on each side of the neck."""
from math import sin,cos
from mountain import Stroke,LR,FULL,part,net,trace,sweep,ease,lerp
from midsun import tone,hues,paint
from sienna import point,shiny
from grove import BEAN,BARK

# The upper ends disappear behind the root by the ears.
CENTER=Stroke((0.,35.,79.,-39.,11.,8.,9.),(.21,38.,104.,-42.,12.,7.,11.9),
              (.46,43.,129.,-50.,10.3,6.1,10.44),(.72,52.,154.,-58.,9.6,6.,9.13),
              (.92,58.,172.,-64.,6.,4.7,7.47),(1.,61.,180.,-66.,2.,2.,6.1))


def stem(t,j,n):
  x,y,z,w,r,b=CENTER(t)
  angle=FULL*(1.083*t+n/3.-.068)
  sideways=w*sin(angle)
  over=r*sin(2.*angle)
  return j*(x+sideways+.234*over),y-.19*sideways,z+over-.189*sideways,b*.986,b


def plait():
  warm=tone('#994926')
  low=tone('#6A321D')
  for k,j in LR:
    c=part('Q'+k,'Trail '+k)
    for n in range(3):
      rows=[]
      colours=[]
      def line(t):
        return stem(t,j,n)
      for t in sweep(76):
        ring=[]
        for h in sweep(18,True):
          u=h*FULL
          p=point(line,t,u,(0.,0.,1.))
          ring.append(p)
          light=.23+.77*(.5+.5*sin(u)*.92+.09*cos(2.*u-.17))
          pigment=lerp(low,warm,light)
          colours.append((pigment,.52*pigment))
        rows.append(ring)
      ob=net(c,'Plait '+k+str(n),rows,paint('#934224',BARK,'wash'),
             ring=True,plait=k)
      hues(ob,colours)
      trace(c,ob,.77,BEAN)
      # Bright strokes only on the outward turns of the braid.
      mid=((.318-n/3.)%1.)/1.083
      if mid>.145:
        shiny(c,'Apricot '+k+str(n),line,(0.,0.,1.),{'plait':k},
              mid-.032,.036,.73,.224*j,j*1.06)
        shiny(c,'Nut '+k+str(n),line,(0.,0.,1.),{'plait':k},
              mid+.019,.027,.71,.21*j,j*2.21)


def band():
  from mathutils import Vector
  c=part('R','Jade')
  moss,green,bright=map(tone,('#1E5034','#44865A','#B4D77C'))
  for k,j in LR:
    rows=[]
    colours=[]
    center=Vector((60.*j,178.,-66.))
    tangent=Vector((.336*j,1.,-.313)).normalized()
    transverse=tangent.cross(Vector((0.,0.,1.))).normalized()
    front=transverse.cross(tangent)
    for t in sweep(16):
      b=FULL*(t-.5)
      row=[]
      for u in sweep(36,True):
        a=FULL*u
        radial=sin(a)*transverse+cos(a)*front
        row.append(center+4.18*sin(b)*tangent+(9.05+3.37*cos(b))*radial)
        glint=ease(cos(a-1.83*j)*cos(b+.64),.922,.994)
        pigment=lerp(lerp(moss,green,.5+.5*cos(b)),bright,glint)
        colours.append((pigment,lerp(moss,pigment,.24)))
      rows.append(row)
    band=net(c,'Jade '+k,rows,paint('#488B61','#22502E','wash'),ring=True,knot=k)
    hues(band,colours)
    trace(c,band,.781,'#112619')
