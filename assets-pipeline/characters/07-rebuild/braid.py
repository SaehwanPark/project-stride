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
              mid-.038,.032,.69,.224*j,j*1.06)
        shiny(c,'Nut '+k+str(n),line,(0.,0.,1.),{'plait':k},
              mid+.025,.022,.569,.32*j,j*2.21)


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


def acorn():
  from sienna import lock
  for k,j in LR:
    c=part('S'+k,'Acorn '+k)
    def tuft(name,data,guide,glow,colour,stroke=.64):
      line=[(t,j*x,y,z,w,r) for t,x,y,z,w,r in data]
      lock(c,name+' '+k,line,(j*guide[0],guide[1],guide[2]),
           colour=colour,glow=glow,stroke=stroke,puff=k,count=24)
    tuft('Sprout',[
      (0.,60.,178.,-66.,2.1,2.46),(.25,62.,188.,-68.,11.4,9.33),
      (.5,60.,198.,-73.,11.5,9.2),(.78,54.,207.,-78.,4.54,4.51),
      (1.,49.,210.,-74.,.11,.17)],(0.,0.,1.),(.369,.091,.86,-.24*j),'#A34A26')
    tuft('Drift',[
      (0.,60.,178.,-66.,2.,2.54),(.33,69.,189.,-81.,11.4,11.33),
      (.591,72.,204.,-85.,13.,12.3),(.87,68.,218.,-83.,5.3,5.3),
      (1.,58.,225.,-77.,.18,.14)],(.27,.0,-1.),(.388,.097,.74,-.32*j),'#A85128')
    tuft('Tail',[
      (0.,60.,178.,-65.,2.1,1.61),(.314,77.,185.,-72.,9.,7.12),
      (.58,85.,197.,-77.,7.24,7.24),(.77,83.,207.,-75.,4.28,4.46),
      (1.,76.,216.,-68.,.128,.16)],(.83,0.,.5),(.438,.076,.69,-.2*j),'#994725')
    tuft('Spray',[
      (0.,61.,179.,-66.,2.,2.),(.341,76.,184.,-80.,5.52,4.7),
      (.688,88.,189.,-92.,3.7,2.87),(.89,92.,198.,-95.,1.84,1.41),
      (1.,91.,205.,-98.,.09,.136)],(-.27,0.,-1.),None,'#91461F',.55)
    tuft('Up',[
      (0.,61.,180.,-66.,1.12,1.2),(.36,72.,181.,-76.,4.7,4.72),
      (.691,81.,178.,-85.,3.17,3.23),(.85,84.,173.,-89.,1.95,2.11),
      (1.,80.,166.,-89.,.064,.037)],(.2,0.,1.),None,'#A64D22',.49)
    tuft('Leaf',[
      (0.,61.,180.,-67.,1.17,1.82),(.318,67.,186.,-69.,7.88,5.67),
      (.522,67.,199.,-65.,8.1,7.1),(.795,57.,209.,-65.,4.11,4.22),
      (1.,44.,207.,-65.,.04,.12)],(.37,0.,1.),(.364,.043,.71,.14*j),'#974520',.49)
