"""Mint high neck, raglan panels and chartreuse seams."""
from math import sin,cos,asin,pi
from tracing import TAU,Rows,BOTH,unit,span,mix,ramp,border,weave
from plumb import chest,bell,RIB,COLUMNS,roundel
from colours import dye

MINT=('#D4FFE8','#9BDCC1')
PINE=('#215338','#133625')
LIME=('#D1FA1D','#ADDA0B')
DARK='#0C221D'
SLANT=Rows([(149.,1.14),(154.,.99),(161.,.65),(171.,.507),
            (185.,.753),(201.,1.034),(221.,1.26),(242.,1.49),(258.,1.51)])
# Width of one quarter of a section, split at the raglan seam.


def cloth(a,y,space=0.):
  x,y,z=chest(a,y)
  q=cos(a)
  ease=1.23+.68*bell(y-164.6,8.)+.87*bell(y-286,32.)
  fold=abs(q)*(1.04*bell(y-164.-q*.15*abs(x),2.6)
              -.94*bell(y-168.-q*.18*abs(x),2.87))
  d=space+ease+fold
  return x+d*sin(a),y,z+d*q


def panels():
  c=unit('AH Mint')
  material=[dye(*MINT),dye(*PINE)]
  rows=[]
  for t in span(100):
    y=mix(149.,322.,t)
    edge=SLANT(y)[0]
    row=[]
    for angle in (0,pi):
      for start,end,n in [(-edge,edge,52),(edge,pi-edge,20)]:
        row.extend(cloth(angle+mix(start,end,p),y) for p in span(n,True))
    rows.append(row)
  panel=weave(c,'Raglan',rows,material,circ=True,index=lambda i,j:int(j%72>=52))
  border(c,panel,.7,DARK)
