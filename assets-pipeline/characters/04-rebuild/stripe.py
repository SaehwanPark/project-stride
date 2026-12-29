"""04U. Jersey with transverse slack confined to the waist."""
from math import sin,cos,pi,exp,asin
from draft import PAIR,Profile,mix,fade,ticks,grid,line,ink,item
from dyes import silk
from silver import field,tone
from training import WALE,back,seam

GRAPE='#592257'
MULBERRY='#311433'
PEARL='#FFFCFF'
DOVE='#B792BE'
GILT='#F9BE47'
BRONZE='#AC5922'


def wash(ob,rows,paint):
  bright,dark=[],[]
  for r,row in enumerate(rows):
    for i,p in enumerate(row):
      light,shade=paint(p,r,i)
      bright.extend(light)
      dark.extend(shade)
  for label,colours in [('Satin',bright),('SatinDark',dark)]:
    layer=ob.data.color_attributes.new(name=label,type='FLOAT_COLOR',domain='POINT')
    layer.data.foreach_set('color',colours)
  return ob


def folds(h,a):
  c,s=cos(a),sin(a)
  x=abs(s)
  top=exp(-((h-313-7*c+11*x+1.23*s)/4.56)**2)
  mid=exp(-((h-327-1.7*c+7*x*x+4.31*s)/3.87)**2)
  low=exp(-((h-337-5.28*c+11*x+1.24*s)/4.74)**2)
  last=exp(-((h-350-4*c-8*s)/6.1)**2)
  return (1.96*top+3.27*mid+2.64*low+1.81*last)*(.44+.56*abs(sin(a*1.211)))


def shell(h,a,drift=0):
  ease=.86+folds(h,a)+1.19*fade(352,392,h)
  return back(h,a,ease+drift)


def jersey():
  g=item('U01 Jersey')
  rows=[]
  around=ticks(108,True)
  for t in ticks(77):
    row=[]
    for s in around:
      a=(2*s-1)*pi
      row.append(shell(mix(seam(a),392,t),a))
    rows.append(row)
  # Fold the bottom over rather than terminating at a single unlit edge.
  for end,r in [(392.56,-.74),(392.37,-1.81),(388.29,-2.24)]:
    rows.append([shell(end,(2*s-1)*pi,r) for s in around])
  ob=grid(g,'Shell',rows,field(GRAPE,MULBERRY),reverse=True,join=True)
  def shade(p,r,i):
    x,h,d=p
    a=(2*around[i]-1)*pi
    roll=folds(h,a)/4
    bounce=.087+.151*roll+.048*exp(-((h-244)/28)**2)
    base=mix(tone(GRAPE),tone('#BE73AB'),bounce)
    dark=mix(tone('#371737'),tone('#6B3167'),.405+.45*bounce)
    return base,dark
  wash(ob,rows,shade)
  ink(g,ob,.749,'#2A1029')
  for h,shade in [(388.37,'#40143E'),(389.27,'#A55594')]:
    line(g,'Seam'+str(int(h)),[shell(h,(2*t-1)*pi,.27) for t in ticks(156)],
         .336,silk(shade),count=6)
