"""Low left tie with a fitted crown and a split fringe."""
from math import sin,cos,pi,radians,exp,sqrt
from mathutils import Vector
from drafting import Curve,along,ease,mix,part,outline,pigment,surface

NAVY='#172F50'
ROOT='#101C33'
DYE='#0E1930'
BLADE=[('#244268','#122540'),('#203B60','#10213C'),
       ('#24446A','#142844'),('#1F3B5F','#13233C')]

# Each row is the swept cap at eye level coordinates. The temple and rear
# hairline have different lengths, leaving a seam for individual side sweeps.
DOME=Curve([
 (11,4.8,5,-9,6,7),(14,16.1,4,-10,17,20),(22,29.35,2.7,-11,31,34),
 (33,38.1,.8,-10,41,45.5),(47,44.66,.15,-9,51,53.7),
 (60,46.52,0,-8,54,58.6),(74,46.5,0,-7,54,59.7),
 (86,44,0,-8,53,57.4),(99,39.6,0,-12,44,49.1),
 (108,32,2,-16,36,39),(116,20,5,-18,25,28),(122,9,7,-24,14,16),
])
HEM=Curve([(0,38),(17,40),(29,46),(41,59),(59,73.5),(73,86.5),(85,78.6),
           (90,77),(99,79.9),(113,103),(131,111),(158,116),(180,115.8)])


def crown(y,a,layer=0.):
  width,x,d,front,back=DOME(y)
  q=radians(a)
  return x+(width+layer)*sin(q),y,d+(layer+(front if cos(q)>0 else back))*cos(q)


def base():
  g=part('03K Crown')
  def row(t):
    pts=[]
    for a in range(-180,180,3):
      end=HEM(abs(a))[0]
      y=mix(11,end,t)
      inset=ease(.76,1,t)*(7.8-5.4*ease(31,70,abs(a))+4.5*ease(121,155,abs(a)))
      pts.append(crown(y,a,-.72-inset))
    return pts
  cap=[(5+.06*sin(radians(a)),10.5,-9+.06*cos(radians(a))) for a in range(-180,180,3)]
  ob=surface(g,'Cap',[cap]+[row(t) for t in along(48)],pigment(NAVY,ROOT),True,False)
  outline(g,ob,.43,DYE)


def sparkle(g,name,ob,point,t0,width,index,lo=-.74,hi=.78):
  # The small break in each reflection follows the strand's curve.
  rows=[]
  for v in along(4):
    row=[]
    for u in along(24):
      edge=max(.001,min(1,(4+index%7)*u,(3+index%4)*(1-u)))
      q=mix(lo,hi,u)
      fraction=.24 if index%3 else .68
      stripe=t0+.012*cos(index+.91*pi*u)-(.013+.029*sin(index)**2)*exp(-((u-fraction)/.087)**2)
      stripe+=width*edge*.83*(v-.5)+.018*sin((u-.12)*pi)-.032*ease(.83,1,u)
      if index%3==1:
        stripe+=.023*ease(.54,.65,u)*ease(.735,.65,u)
      row.append(point(stripe,q,.19))
    rows.append(row)
  patch=surface(g,name+'.spark',rows,pigment('#568FC0','#386C9D'),mark=name)
  if ob.get('chain'):
    patch['chain']=ob['chain']


def mantle():
  g=part('03L Nape')
  seams=[76,91,105,115,132,147,170,186,194,215,231,244,260,278,287]
  for j,(a,b) in enumerate(zip(seams,seams[1:])):
    name='Sweep.%02d'%j
    mid=(a+b)*.5
    rise=1.67+.55*cos(j*.9)
    def hair(t,u,d=0):
      angle=mid+u*(b-a)*.601
      bend=ease(.31,1,t)
      gather=163+(angle-184)*.075
      angle=mix(angle,gather,bend**1.76)+5*sin(1.46*pi*t+.32*j)*sin(pi*t)
      y=9.1+104.4*t*(.55+.45*ease(0,.23,t))
      opening=ease(111,84,mid)+ease(251,278,mid)
      angle+=10*opening*(1 if mid<140 else -1)*sin(pi*ease(.48,.89,t))
      h=(1-u*u)**.5
      raised=rise+2.66*h+d
      raised*=.37+.63*sin(pi*t)**.52
      x,y,d=crown(y,angle,raised)
      if t<.06:
        w=.08+.92*ease(-.039,.047,t)
        x=mix(7,x,w)
        d=mix(-11,d,w)
      return x,y,d
    rows=[]
    for t in along(37):
      row=[]
      for i in range(16):
        q=i*pi/8
        u=sin(q)
        row.append(hair(t,u,2.66*(cos(q)-abs(cos(q)))))
      rows.append(row)
    ob=surface(g,name,rows,pigment(*BLADE[j%4]),True,True)
    outline(g,ob,.335,DYE)
    if (b-a)>10:
      sparkle(g,name,ob,hair,.252+.012*cos(j*.74),.072+.029*sin(j*1.6),j)


def lock(g,name,path,color=0,shine=None,ink=.36,loose=0.,steps=34):
  """Rounded blade through (across,y,ahead,breadth,thickness,outward direction)."""
  knots=[0.]
  for a,b in zip(path,path[1:]):
    knots.append(knots[-1]+(Vector(b[:3])-Vector(a[:3])).length)
  fn=Curve([(k/knots[-1],*row) for k,row in zip(knots,path)])
  def frame(t):
    p=fn(t)
    start,end=Vector(fn(t-.007)[:3]),Vector(fn(t+.007)[:3])
    tangent=(end-start).normalized()
    right=tangent.cross(Vector(p[5:8])).normalized()
    outward=right.cross(tangent).normalized()
    return Vector(p[:3]),right*p[3],outward*p[4]
  def pace(t):
    centre,width,rise=frame(t)
    return [centre+sin(k*pi/8)*width+cos(k*pi/8)*rise for k in range(16)]
  ob=surface(g,name,[pace(t) for t in along(steps)],pigment(*BLADE[color%4]),True,True)
  if loose:
    ob['chain']=name
    ob['flex_start']=loose
    ob['spine']=[v for u in along(10) for v in fn(u)[:3]]
  if ink:
    outline(g,ob,lambda v: ink*(1-.93*ease(.79,1,(v.index//16)/steps)),DYE)
  if shine:
    def facet(t,q,d):
      pos,w,h=frame(t)
      return pos+w*q+h*sqrt(max(.001,1-q*q))+h.normalized()*d
    sparkle(g,name,ob,facet,*shine)
    # A fine seam follows the curve and falls away before the point.
    sign=1 if color%2 else -1
    paths=[]
    for t in [.02,.092,.17,.27,.37,.49,.58,.69,.78,.88,.94]:
      line=[]
      width=frame(t)[1].length
      u=sign*.791
      r=min(.137,.195*sin(pi*t)**.57/max(.14,width))
      for q in [u-r,u+r]:
        line.append(facet(t,q,.135))
      paths.append(line)
    hairline=surface(g,name+'.strand',paths,'#112342',mark=name)
    if loose:
      hairline['chain']=name
  return ob
