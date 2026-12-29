"""08T. Loose arcs along the outside and a fine line near the brow."""
from math import pi,sin
from grid08 import fabric,lining,steps,group,mix,gate,spot,Rail,BOTH
from tint08 import cell
from bob08 import bell


def draw():
  c=group('T','Flyaway')
  for k,j in BOTH:
    for i in (0,1):
      path=[]
      for v in steps(59):
        strip=[]
        s=sin(pi*v)**.62+.002
        for u in steps(8):
          t=mix(40.,128.13+i*3.13+.91*j,v)
          t+=4.32*gate(v,.46,.86)*sin(pi*v)
          arch=spot(t-104.,23.)
          a=1.74-.166*i+.018*j+.076*s*(u-.5)
          x,y,d=bell(j*a,t)
          grow=mix(.2,6.4-.74*i,arch)+1.3*sin(pi*u)*s-1.51*gate(t,119.,131.)
          strip.append((x+j*grow,y,d+3.72*gate(t,119.,131.)))
        path.append(strip)
      p=fabric(c,'Feather '+k+str(i),path,cell('#B42456','#631236'),inside=j<0,
               row08='rear',side08=k)
      lining(c,p,.417)
    loose=[]
    for v in steps(41):
      line=[]
      for u in steps(4):
        a=(.369 if j>0 else .286)+.0204*(u-.5)*(.01+sin(pi*v))-.048*gate(v,.73,1.)
        line.append(bell(j*a,mix(39.,84.37,v),.36+4.15*gate(v,.12,.86)))
      loose.append(line)
    fabric(c,'Wisp '+k,loose,cell('#57102B','#260F21'),inside=j<0,row08='front',side08=k)
