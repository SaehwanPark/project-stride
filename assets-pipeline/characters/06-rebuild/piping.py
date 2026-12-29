"""Two rounded leg openings, fork and bound side vent."""
from math import cos,sin,pi
from tracing import Rows,BOTH,span,mix,ramp,unit,weave,border
from plumb import bell
from colours import colour,dye,gradient
from seat import line
from raglan import PINE,DARK

WHITE=('#FFFEFA','#C9D0D0')
# Starting inside, over the quad, turning up at the outer seam and down again.
HEM=Rows([(0,484.09),(.095,483.37),(.215,479.32),(.313,472.76),
          (.373,466.84),(.409,461.61),(.435,454.06),(.45,449.59),
          (.485,456.72),(.537,464.51),(.6,469.03),(.733,475.85),
          (.865,481.26),(.977,483.72),(1.,484.09)])


def edge(j,t,y,pad=.0):
  x,_,z=line(j,t,y,1.16+pad)
  if t>.5:
    z-=bell(x,6.03)*bell(y-392,36.2)*4.7*ramp(408.,438.,y)
  # Make the medial joining line continuous until the saddle.
  if min(t,1.-t)<.056:
    x*=1.-ramp(.056,0.,min(t,1.-t))*ramp(441.,437.,y)
  return x,y,z


def panel():
  c=unit('AR Tights')
  for k,j in BOTH:
    rows=[]
    pigments=[]
    for s in span(91):
      row=[]
      for t in span(96):
        # Common ordinates through the fork, then a sweep into the vent.
        y=mix(328.6,441.9,s/.76) if s<.76 else mix(441.9,HEM(t)[0],(s-.76)/.24)
        v=edge(j,t,y)
        row.append(v)
        x=abs(v[0])
        high=bell(y-393.,46.1)
        rear=float(t>.5)
        shade=.34+.46*high-.24*bell(x,13.2)*high
        seat=bell(y-429.+.0071*(x-55)**2,9.4)*rear
        lit=mix(colour('#102B1C'),colour('#29563D'),shade-.22*seat)
        shadow=mix(colour('#0E271C'),colour('#254931'),.61+.23*high-.43*seat)
        pigments.append((lit,mix(shadow,lit,.42+.34*rear)))
      rows.append(row)
    shorts=weave(c,'Racing briefs '+k,rows,dye(*PINE,'ramp'),flip=j<0,pants=k)
    gradient(shorts,pigments)
    border(c,shorts,.61,DARK)


def seams():
  c=unit('AS Join')
  for k,j in BOTH:
    for front in [True,False]:
      seam=[]
      for t in span(62):
        y=mix(335.,438.32,t)
        w=mix(.0028,.0044,ramp(406.,438.,y))
        seam.append([edge(j,a if front else 1.-a,y,.31) for a in (0.,w)])
      weave(c,('Front ' if front else 'Seat ')+'seam '+k,seam,dye('#173520','#0E2A18'),
            flip=(j<0)==front,pants=k)


def binding():
  c=unit('AT Binding')
  for k,j in BOTH:
    rows=[]
    for s in span(8):
      row=[]
      for t in span(164):
        hem=HEM(t)[0]
        turn=2.2*bell(t-.451,.079)
        y=hem+1.12-(1.-s)*(6.19+turn)
        row.append(edge(j,t,y,.64+.31*sin(s*pi)))
      rows.append(row)
    for inset,drop in [(-.14,1.28),(-1.4,1.14),(-3.66,.79),(-6.77,-.74)]:
      rows.append([edge(j,t,HEM(t)[0]+drop,inset) for t in span(164)])
    trim=weave(c,'Trim '+k,rows,dye(*WHITE),flip=j<0,pants=k)
    border(c,trim,.42,DARK)


def track():
  c=unit('AU Vents')
  for k,j in BOTH:
    rows=[]
    for s in span(71):
      y=mix(335.,448.67,s)
      middle=.304+.146*s+.023*sin(s*pi)
      w=mix(.024,.0126,ramp(328.,416.,y))
      rows.append([edge(j,middle+w*p,y,.78) for p in (-1.,-.54,0.,.54,1.)])
    trim=weave(c,'Side '+k,rows,dye(*WHITE),flip=j<0,pants=k)
