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
  ease=.86+folds(h,a)-.34*fade(352,392,h)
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


# Pin the seam to the moving outer boundary of the white panel.
SELVEDGE=Profile(
 (205,.686,1.121),(220,.797,1.047),(232,.959,1.025),(251,1.241,1.012),
 (263,1.169,.986),(279,.912,.971),(294,.808,.931),(317,.757,.918),
 (336,.733,.889),(349,.716,.864),(368,.77,.855),(392,.834,.847))


def chest():
  g=item('U02 Front panel')
  rows=[]
  for t in ticks(36):
    row=[]
    for s in ticks(78):
      u=s*2-1
      v=abs(u)
      start=231.87-13.63*v**.942
      end=287.3-36.85*v**.961
      h=mix(start,end,t)
      a=u*SELVEDGE(h)[0]
      row.append(shell(h,a,.645))
    rows.append(row)
  grid(g,'Chevron',rows,silk(PEARL,DOVE),reverse=True)


def gild():
  for k,j in PAIR.items():
    group=item('U03'+k+' Piping')
    for rear in [0,1]:
      rows=[]
      stem='Dorsal' if rear else 'Front'
      for t in ticks(92):
        h=mix(213 if rear else 218.14,391.93,t)
        path=SELVEDGE(h)[rear]
        center=j*(pi-path if rear else path)
        spread=(2.11 if rear else 1.91)/WALE(h)[0]
        row=[]
        for u in [-1,-.75,0,.75,1]:
          row.append(shell(h,center+u*spread,.974+.143*(1-u*u)))
        rows.append(row)
      ob=grid(group,stem+'Trim'+k,rows,silk(GILT,BRONZE),reverse=True)
      ob.data.materials.append(silk('#FFDA66','#C06D27'))
      for f in ob.data.polygons:
        if f.index%4 in (1,2):
          f.material_index=1
      for i in [0,-1]:
        line(group,stem+'Cord'+k+str(i),[row[i] for row in rows],.309,
             silk('#64294A'),count=5)


def sleeve(k,j):
  from drive import section
  g=item('U06'+k+' Sleeve')
  def cloth(h,a,relief=0):
    fullness=fade(206,223,h)
    hold=1.37*exp(-((h-245-.955*sin(a))/3.13)**2)
    x,y,d=section(j,h,a,2.04+fullness*3.38-hold+relief)
    y-=sin(a)*9.92*fade(207,253,h)
    return (x,y,d)
  rows=[]
  for t in ticks(24):
    rows.append([cloth(mix(205,249.48,t),s*2*pi) for s in ticks(49,True)])
  for h,r in [(250.34,-.82),(249.95,-2.14),(247.51,-2.37)]:
    rows.append([cloth(h,s*2*pi,r) for s in ticks(49,True)])
  ob=grid(g,'Sleeve'+k,rows,silk('#672961','#3B153D'),reverse=j>0,join=True)
  ob.data.materials.append(silk('#381434','#291126'))
  for f in ob.data.polygons:
    if f.index//49>=25:
      f.material_index=1
  ink(g,ob,.521,'#2B112C')
  edge=[cloth(246.06,s*2*pi,.269) for s in ticks(65)]
  line(g,'SleeveEdge'+k,edge,.382,silk('#461840'),count=6)
