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


def collar():
  c=unit('AI Collar')
  # The folded rim reaches higher behind her neck. It tucks beneath the back hair.
  def place(a,t):
    q=cos(a)
    y=mix(136.3+5.24*q,154.87+2.18*q,t)
    w,tip,rear=COLUMNS(y)
    d=2.37+1.02*bell(t-.078,.119)+1.37*bell(t-.79,.16)
    d+=.87*bell(t-.72-.113*cos(5*a),.09)
    return roundel(a,w+d,tip+d,rear-d,y)
  rows=[]
  for t,height,d in [(0,1.08,-2.34),(0,.18,-1.06)]+[(p,0,0) for p in span(24)]+[(1,.67,-1.4),(1,.71,-4.68)]:
    row=[]
    for p in span(80,True):
      a=p*TAU
      x,y,z=place(a,t)
      row.append((x+d*sin(a),y+height,z+d*cos(a)))
    rows.append(row)
  neck=weave(c,'Funnel',rows,[dye(*MINT),dye('#73B595','#5E9F82')],circ=True,
             index=lambda i,j:int(i==0 or i==27))
  border(c,neck,.58,DARK)


def darts():
  c=unit('AJ Waist arcs')
  for k,j in BOTH:
    for front in [True,False]:
      path=[]
      for t in span(48):
        a=mix(1.55,.784,t**.74)
        y=mix(243.,313.,t)
        half=(1.19+ramp(243,289,y)*.22)/RIB(y)[0]
        if not front:
          a=pi-a
        path.append([cloth(j*(a+b*half),y,.434) for b in (-1.,0,1.)])
      edge=weave(c,('Chest ' if front else 'Back ')+'piping '+k,path,dye(*LIME),flip=j<0)
      border(c,edge,.28,'#536F29')
