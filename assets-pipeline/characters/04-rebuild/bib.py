"""Ren's squared 04 drawn on the curved front and back surfaces."""
from math import pi,sin,cos,asin,copysign
from draft import item,grid,ticks,mix
from dyes import silk
from stripe import shell,WALE


def setnumber(rear):
  code='Away' if rear else 'Home'
  g=item('U05 Away' if rear else 'U04 Home')
  scale=1.136 if rear else 1
  paint=silk('#FFFDFE','#E4CAE2') if rear else silk('#46203F','#361330')
  def mark(x,y,z=0):
    h=(234.7 if rear else 235.45)+y*scale
    offset=(.923 if rear else 1.593)+z
    angle=asin(x*scale/(WALE(h)[0]+.86+offset))
    return shell(h,pi+angle if rear else angle,offset)
  def squircle(t,exp):
    return copysign(abs(t)**exp,t)
  zero=[]
  for t in ticks(7):
    row=[]
    for f in ticks(76,True):
      a=2*pi*f
      x=-11.74+mix(3.61,10.04,t)*squircle(cos(a),.428)
      y=16.56+mix(10.91,16.56,t)*squircle(sin(a),.428)
      row.append(mark(x,y))
    zero.append(row)
  grid(g,'Zero'+code,zero,paint,join=True)
  # Meet at the crossbar so there are no coplanar overlaps.
  for n,(ya,yb,l,u,r,v) in enumerate([
      (0,19.45,12.01,1.06,18.88,7.93),
      (0,19.45,13.62,13.62,20.56,20.56),
      (19.45,25.14,1.06,1.06,23.4,23.4),
      (25.14,33.12,13.62,13.62,20.56,20.56)]):
    rows=[]
    for t in ticks(13):
      rows.append([mark(mix(mix(l,u,t),mix(r,v,t),s),mix(ya,yb,t),
                        .057 if n==1 else 0) for s in ticks(11)])
    grid(g,'Four'+code+str(n),rows,paint,reverse=True)
