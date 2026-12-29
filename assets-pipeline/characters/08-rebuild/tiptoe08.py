"""D8. Rubber curls up at the middle of the forefoot."""
from grid08 import BOTH,steps,group,fabric,lining,mix,Rail
from tint08 import cell


def draw():
  path=Rail((.0,120.8,945.8),(.15,123.5,947.64),(.34,124.29,951.72),
            (.61,122.97,960.1),(.86,116.54,968.2),(1.,111.47,970.21))
  for k,j in BOTH:
    c=group('D8'+k,'Toe wrap '+k)
    rows=[]
    for v in steps(24):
      line=[]
      for u in steps(32):
        s=2.*u-1.
        d,t=path(v)
        w=mix(11.81,23.36,v)
        d-=s*s*(5.36+4.15*v)
        t+=s*s*(4.86+5.3*v)
        x=108.91+w*s
        line.append((j*x,t,d))
      rows.append(line)
    part=fabric(c,'Toe wrap '+k,rows,cell('#FF6866','#B3323F'),inside=j<0,shoe=k,rubber=True)
    lining(c,part,.36,'#A92A41')
