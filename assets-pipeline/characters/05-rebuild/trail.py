"""05BK–BN. Rockered gold carrier, traction lugs and twelve labelled contact vertices."""
from math import sin,cos,pi,exp
from marks import Rail,piece,cloth,keyline,even,soft,ease,blend,drawing
from lacquer import paint,tone,stroke

# Fore-aft station, half width, upper and lower rims, lateral shift.
PLATE=Rail([
 (-61.86,.62,977.04,978.21,-2.03),(-60.34,8.87,973.14,984.72,-1.97),
 (-56.43,19.96,969.67,991.61,-1.58),(-48,26.54,969.48,994.39,-1.11),
 (-36,28.86,970.23,994.76,.06),(-24,28.19,972.48,994.16,.993),
 (-7,24.51,976.77,988.44,2.36),(4,24.38,979.07,988.83,3.63),
 (19,29.56,980.48,993.74,5.76),(34,32.67,981.24,995.08,7.71),
 (48,34.23,980.84,995.11,9.87),(59,34.51,980.06,994.54,10.96),
 (69,32.44,978.63,993.87,11.84),(77,28.08,977.36,991.62,12.29),
 (84,19.71,975.12,988.53,12.96),(88.6,7.71,973.74,981.24,13.22),
 (89.32,.96,975.58,978.15,13.43)])
HEEL=-61.86
TIP=89.32
DARK='#412316'
SUN='#FBB913'


def point(j,x,y,z):
  return (106.52+PLATE(z)[3]+x)*j,y,z


def edge(j,a,z):
  w,high,low,_=PLATE(z)
  x=w*soft(sin(a),.537)
  h=blend(.5-.5*soft(cos(a),.474),high,low)
  arch=1.69*ease(sin(a),.52,-.89)*exp(-((z+5)/21)**2)
  channel=2.13*ease(cos(a),-.26,-.91)*exp(-(x/6.71)**2)
  return point(j,x,h-arch-channel,z)


def slab(k,j,code):
  c=piece(code+' Trail base '+k)
  rows=[[edge(j,2*pi*i/51,blend(t,HEEL,TIP)) for i in range(51)] for t in even(101)]
  o=cloth(c,'Carrier'+k,rows,paint(SUN,'#C07306'),inward=j>0,
          seal=True,wrap=True,shoe=k,rubber=True)
  keyline(c,o,.657,DARK)
