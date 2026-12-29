"""A high outer canthus and short inner lash. Blink deforms a shared lid margin."""
from dataclasses import dataclass
from math import sin,cos,sqrt,pi
from tracing import Rows,mix,unit,span,weave,brush,BOTH,ramp,clamp
from colours import dye
from melon import surface,hill


@dataclass(frozen=True)
class Look:
  shut: float=0.
  wink: float=0.
  narrow: float=0.
  lift: float=0.
  delight: float=0.
  worry: float=0.
  glance: float=0.
  vertical: float=0.


# inner canthus to tip / upper rim / lower rim / thickness of lash
LID=Rows([(0,91.31,91.41,.09),(.083,87.88,92.53,.58),(.218,84.38,93.23,1.08),
          (.41,81.54,93.87,1.49),(.618,80.53,93.77,1.86),(.81,80.4,91.76,2.08),
          (.935,80.91,86.97,2.16),(1,81.36,81.44,1.7)])


def open_lid(k,g):
  return 1.-max(g.shut,g.wink if k=='L' else 0.)


def bounds(k,g,t):
  up,down,w=LID(t)
  aperture=open_lid(k,g)
  dome=sin(pi*t)**.84
  up+=dome*(2.03*g.narrow-4.29*g.lift)+g.worry*(t-.5)*4.52
  down+=dome*(.65*g.lift-1.94*g.delight-.91*g.narrow)+g.worry*(t-.5)*4.52
  seam=90.78-3.39*t-dome*(4.2*g.delight+2.8*(1-g.delight))
  return mix(seam,up,aperture),mix(seam+.024,down,aperture),w


def line_x(t):
  return 8.97+t*24.33


def relief(k,g,t,a):
  up,down,_=bounds(k,g,t)
  bulge=sin(pi*t)*sin(pi*a)
  return mix(up,down,a),.39+1.13*open_lid(k,g)*bulge


def whites(g):
  c=unit('C Shells')
  for k,j in BOTH:
    grid=[]
    for a in span(14):
      row=[]
      for t in span(36):
        y,h=relief(k,g,t,a)
        row.append(surface(j*line_x(t),y,h))
      grid.append(row)
    weave(c,'Cloud '+k,grid,[dye('#FFFDF7'),dye('#DFD9D6'),dye('#C9BAC0')],face=(0,0,1),
          index=lambda y,x:2 if y<2 else (1 if y<4 else 0))


def gaze(g):
  from colours import colour,gradient
  c=unit('D Leaf green')
  for k,j in BOTH:
    centre=20.51+3.54*g.glance*j
    pupil=87.07-2.04*g.vertical
    iris=5.81-.83*g.lift
    def disc(title,x,y,width,height,offset,ink,n=19,depth=14):
      grid=[]
      shades=[]
      for a in span(n):
        u=sin((a-.5)*pi*.9998)
        dx=x+width*u
        t=(dx-line_x(0))/24.33
        top,bottom,_=bounds(k,g,t)
        column=[]
        for fraction in span(depth):
          v=(fraction*2-1)*sqrt(max(0,1-u*u))
          raw=y+height*v
          f=clamp((raw-top)/max(.001,bottom-top))
          level,h=relief(k,g,t,f)
          column.append(surface(j*dx,level,h+offset))
          if callable(ink):
            shades.append(ink(u,v))
        grid.append(column)
      var=callable(ink)
      ob=weave(c,title+' '+k,grid,dye('#1C7412','#115410','ramp') if var else dye(ink),
               face=(0,0,1))
      if var:
        gradient(ob,[(s,s) for s in shades])
    def iris_ink(u,v):
      r=(u*u+v*v)**.5
      clear=mix(colour('#0A390E'),colour('#239418'),ramp(-.58,.126,v))
      gold=mix(clear,colour('#ADED20'),ramp(.082,.74,v))
      crown=mix(gold,colour('#DAFC30'),ramp(.37,.74,v)*hill(u,.49))
      return mix(crown,colour('#103515'),ramp(.876,.956,r))
    disc('Sap',centre,pupil,iris,7.87,.145,iris_ink,34,29)
    disc('Seed',centre,pupil-.98,1.87,3.91,.261,'#0D250C')
    disc('Glaze',centre,pupil+.87,1.07,1.43,.31,'#355714')
    disc('Window',centre-j*1.87,pupil-2.89,1.33,1.76,.411,'#FFFFF7')
    disc('Reed',centre+j*3.12,pupil+2.19,.6,.9,.393,'#D7FF8B')
    disc('Dot',centre-j*2.96,pupil+3.19,.41,.5,.38,'#FCFFE7')


def lashes(g):
  c=unit('E Kite')
  for k,j in BOTH:
    lash=dye('#21130D')
    grid=[]
    for t in span(41):
      y,_,w=bounds(k,g,t)
      grid.append([surface(j*line_x(t),y+w*(a-.82),1.13) for a in span(5)])
    weave(c,'Swept '+k,grid,lash,face=(0,0,1))
    high=bounds(k,g,1.)[0]
    def dart(name,t,reach,steep,wide):
      y=bounds(k,g,t)[0]
      x=line_x(t)
      nodes=[(0,x-1.07,y-.41,wide*.94),(.32,x+.91,y-.78,wide),
             (.67,x+reach*.79,y-steep*.487,wide*.54),(1,x+reach,y-steep,.01)]
      brush(c,name+' '+k,nodes,lambda a,b:surface(j*a,b,1.26),lash)
    dart('Flick',.927,5.66,2.41,1.43)
    dart('Point',.784,3.47,3.71,.63)
    dart('Second',.688,2.09,2.95,.37)
    corner=[(0,32.55,high+.31,1.49),(.53,32.07,bounds(k,g,.951)[1]-.5,1.11),
            (1,29.31,bounds(k,g,.836)[1],.02)]
    brush(c,'Corner '+k,corner,lambda a,b:surface(j*a,b,.95),lash)


def rims(g):
  c=unit('F Eyelids')
  for k,j in BOTH:
    quiet=open_lid(k,g)
    def edge(label,ink,start,end,y_of,width):
      strip=[]
      for u in span(36):
        t=mix(start,end,u)
        up,down,_=bounds(k,g,t)
        h=y_of(up,down,u)
        d=(.015+sin(pi*u)**.638*width)*(.96*quiet+.04)
        strip.append([surface(j*line_x(t),h+delta*d,.67) for delta in [-1.,1.]])
      weave(c,label+' '+k,strip,dye(ink),face=(0,0,1))
    edge('Waterline','#713721',.126,.92,lambda a,b,t:b+.08,.169)
    edge('Fold','#AF5734',.106,.676,lambda a,b,t:a-3.21*quiet,.153)
    for n,t in enumerate((.641,.748)):
      x=line_x(t)
      y=bounds(k,g,t)[1]
      brush(c,'Tick '+str(n)+k,[(0,x,y,.13),(.35,x+.13,y+.59*quiet,.16),
            (1,x+.49,y+1.23*quiet,.004)],lambda a,b:surface(j*a,b,.71),dye('#5F301C'),8)


def brows(g):
  c=unit('G Tilt')
  shape=Rows([(0,6.43,78.86,.09),(.122,9.12,77.48,1.16),
              (.45,18.24,73.53,1.085),(.73,26.15,71.31,.675),(1,32,70.98,.027)])
  for k,j in BOTH:
    marks=[]
    for t in span(36):
      x,y,w=shape(t)
      inner=1.-t
      wave=inner**2
      slope=2.43*wave*g.narrow-5.82*inner*g.lift-8.41*wave*g.worry
      offset=2.58*t*g.worry-2.02*g.delight+2.15*g.wink*(k=='L')
      y+=slope+offset
      marks.append([surface(j*x,y+w*v,.673) for v in (-1,-.68,.68,1)])
    weave(c,'Cypress '+k,marks,[dye('#231D0D'),dye('#354819')],face=(0,0,1),
          index=lambda a,b:int(b==1))
