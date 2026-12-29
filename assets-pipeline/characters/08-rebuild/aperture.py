"""08C and D. The top of the eye stays low even while she watches the next lane."""
from dataclasses import dataclass
from math import pi,sin,cos
from grid08 import BOTH,Rail,mix,gate,spot,steps,group,fabric
from tint08 import rgb,cell,tints
from wedge import surface


@dataclass(frozen=True)
class Look:
  shut:float=.0
  happy:float=.0
  cut:float=.0
  widen:float=.0
  doubt:float=.0
  worn:float=.0
  side:float=.0
  lift:float=.0


# Parametric corner, inner fold, lid highlight, outer wing.
CURVE=Rail((.0,11.49,96.68,96.7),(.063,12.48,93.33,99.07),
           (.246,16.45,90.66,100.71),(.55,24.54,88.92,101.02),
           (.755,30.28,88.4,99.44),(.916,34.84,88.26,95.61),(1.,36.74,88.46,88.51))
BY_X=Rail(*[(CURVE(r)[0],r) for r in steps(128)])


def border(look,r):
  x,top,bottom=CURVE(r)
  cap=sin(pi*r)**.591 if .0<r<1. else .0
  skew=(.51-r)*(4.12*look.cut-3.18*look.doubt)
  shut=98.45-6.26*r+cap*(1.17-6.42*look.happy)
  top+=skew+cap*(1.48*look.cut-4.01*look.widen+4.52*look.worn)
  bottom+=skew+cap*(-1.91*look.happy-.69*look.cut+1.34*look.widen)
  return x,mix(top,shut-.077,look.shut),mix(bottom,shut+.08,look.shut)


def sclera(x,y,j,offset):
  cornea=.56*spot(x-23.8,12.6)*spot(y-94.35,13.)
  return surface(j*x,y,.161+cornea+offset)


def porcelain(look):
  c=group('C','Porcelain')
  clear=rgb('#FFF9F7')
  glaze=rgb('#BD969F')
  for k,j in BOTH:
    shapes=[]
    colours=[]
    for q in steps(17):
      row=[]
      for r in steps(50):
        x,top,bottom=border(look,r)
        row.append(sclera(x,mix(top,bottom,q),j,.0))
        colours.append(mix(glaze,clear,gate(q,.086,.264)))
      shapes.append(row)
    eye=fabric(c,'Porcelain '+k,shapes,cell('#FFFCFF','#EFE3E2','wash'),inside=j<0)
    tints(eye,colours,[d*.91 for d in colours])

PLUM,RIM,SHELL,BLOOM,POOL,BLACK,PEARL=map(rgb,
  ['#67102F','#47122D','#A81353','#F7467B','#FF96A9','#370D27','#FFF9F7'])


def gleam(x,y,j):
  radius=x*x+y*y
  colour=mix(PLUM,SHELL,gate(y,-.44,.17))
  arc=gate(y-.39*x*x,-.05,.28)
  colour=mix(colour,BLOOM,arc)
  low=gate(y-.25*x*x,.34,.81)
  colour=mix(colour,POOL,low)
  flare=gate(((x+.016)/.21)**2+((y-.672)/.365)**2,1.1,.65)
  colour=mix(colour,PEARL,.42*flare*low)
  outline=gate(radius,.826,.962)
  colour=mix(colour,RIM,outline)
  core=(x/.279)**2+((y+.091)/.487)**2
  colour=mix(colour,BLACK,gate(core,1.28,.86))
  xx=x*j
  flash=gate(((xx+.585)/.205)**2+((y+.274)/.192)**2,1.22,.72)
  window=gate(((xx-.394)/.128)**2+((y+.492)/.133)**2,1.2,.63)
  bead=gate(((xx-.562)/.091)**2+((y-.584)/.13)**2,1.14,.62)
  return mix(colour,PEARL,max(flash,.97*window,.89*bead))


def iris(look):
  c=group('D','Garnet')
  for k,j in BOTH:
    disk=[]
    cols=[]
    for v in steps(54):
      band=[]
      for u in steps(58):
        a=(u-.5)*pi*.997
        x=sin(a)
        y=(v+v-1.)*cos(a)
        s=22.88+j*3.91*look.side+x*(7.36-.64*look.widen)
        t=93.52-2.32*look.lift+y*(8.46-.75*look.widen)
        _,top,rim=border(look,BY_X(s)[0])
        t=max(top+.018,min(t,rim-.014))
        band.append(sclera(s,t,j,.153))
        cols.append(gleam(x,y,j))
      disk.append(band)
    panel=fabric(c,'Garnet '+k,disk,cell('#F44777','#BA3258','wash'),inside=j<0)
    tints(panel,cols,[p*.942 for p in cols])
