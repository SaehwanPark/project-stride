"""The white upper, counter and the two lime surf marks."""
from math import pi,sin,cos,asin
from tracing import TAU,span,BOTH,unit,Rows,weave,ramp,border,mix
from colours import dye
from last import SOLE,PAPER,SLATE,levels
from plumb import bell


def shell(j,a,z,d=0.):
  mid,w,base,floor,crest=SOLE(z)
  base+=min(3.52,.28*(floor-base))-3.52
  s,q=sin(a),cos(a)
  radius=max(.014,w-.91+d)
  height=(base+3.52-crest+d)
  arch=max(0.,q)**.572
  y=base+3.52-arch*height
  return j*(mid+s*radius),y,z


def mesh():
  c=unit('BA Upper')
  for k,j in BOTH:
    row=[]
    for z in levels(6):
      row.append([shell(j,(s-.5)*pi,z) for s in span(44)])
    upper=weave(c,'Knit '+k,row,dye(*PAPER),shoe=k,flip=j<0)
    border(c,upper,.53,SLATE)


def rim(j,a):
  # The ankle opening is scalloped in front of the raised heel tab.
  s,q=sin(a),cos(a)
  height=814.61-8.29*bell(q+.97,.19)-10.5*max(q,0.)**2+2.6*s*s
  return 99.23+19.38*s,height,-.84+25.41*q


def padding():
  c=unit('BB Opening')
  for k,j in BOTH:
    rows=[]
    for s in span(17,True):
      row=[]
      for step in span(60,True):
        a=step*TAU
        x,h,z=rim(j,a)
        d=2.83*sin(TAU*s)
        row.append((j*(x+d*sin(a)),h-5.84*cos(TAU*s),z+d*cos(a)))
      rows.append(row)
    pad=weave(c,'Foam rim '+k,rows,[dye(*PAPER),dye('#949A9B','#767F81')],
              index=lambda i,h:int(i>=9),circ=True,join=True,flip=j<0,shoe=k)
    border(c,pad,.44,SLATE)


def guard():
  c=unit('BC Toe')
  for k,j in BOTH:
    for name,start,end in [('Toe cap',74.91,107.32),('Counter',-33.17,-8.7)]:
      rows=[]
      for t in span(28):
        row=[]
        for u in span(48):
          a=(u-.5)*pi*.994
          if start>0:
            z=mix(start+17.62*cos(a)**2,end,t)
          else:
            z=mix(start,end-8.46*cos(a)**2,t)
          row.append(shell(j,a,z,.69))
        rows.append(row)
      guard=weave(c,name+' '+k,rows,[dye('#EEEFEF','#C0C5C6'),dye('#919899','#8D9599')],
                  index=lambda i,h:int(i==(0 if start>0 else 27)),flip=j<0,shoe=k)
      border(c,guard,.24,'#747D85')


SURF=Rows([(-23.36,827.09,827.39),(-15.68,830.15,833.86),(-4.47,834.06,842.9),
           (8.11,837.28,851.17),(14.04,837.4,849.41),(24.6,836.94,846.79),
           (33.38,837.3,848.12),(47.43,843.71,856.39),(52.,846.91,856.61),
           (62.38,854.14,855.72),(65.73,855.1,855.31)])


def swell():
  c=unit('BD Wake')
  for k,j in BOTH:
    for side in (-1,1):
      rows=[]
      for t in span(76):
        z=mix(SURF.x[0],SURF.x[-1],t)
        mid,w,base,_,crest=SOLE(z)
        top,bottom=SURF(z)
        row=[]
        for u in span(8):
          y=mix(top,bottom,u)
          prop=max(.0,min(1.,(base+3.52-y)/(base+3.52-crest)))
          x=(w-.91)*(1.-prop**(2./.572))**.5
          offset=1.57+.31*sin(u*pi)+.64*ramp(base-3,base+2.,y)
          row.append((j*(mid+side*(x+offset)),y,z))
        rows.append(row)
      stripe=weave(c,('Surf ' if side>0 else 'Foam ')+k,rows,
        [dye('#D7FE0C','#A3D000'),dye('#80A119','#6C9512')],
        index=lambda i,h:int(h in (0,7)),shoe=k,face=(j*side,0,0))
      border(c,stripe,.31,'#617428')


def bridge():
  # White heel reinforcement with two pressed seams, below the padding.
  c=unit('BH Spur')
  for k,j in BOTH:
    for side in [-1,1]:
      lines=[]
      for t in span(30):
        row=[]
        wide=2.7+3.74*bell(t-.05,.31)+2.9*bell(t-.96,.21)
        for s in span(12):
          x=side*wide*s
          h=809.2+38.68*t+2.96*s*ramp(.4,0.,t)
          a,b=-33.47,-17.9
          for _ in range(19):
            z=.5*(a+b)
            mid,w,*_=SOLE(z)
            if w-1.<abs(x) or shell(j,asin(x/(w-.91)),z,.64)[1]>h:
              a=z
            else:
              b=z
          row.append((j*(mid+x),h,z-.57))
        lines.append(row)
      weave(c,'Back yoke '+str(side)+' '+k,lines,[dye('#F5F6F4','#D5DAD9'),
            dye('#A1A6A9','#858E93')],index=lambda i,h:int(h==11),face=(0,0,-1),shoe=k)
