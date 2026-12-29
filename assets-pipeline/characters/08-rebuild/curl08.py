"""08Q. Turn the leading locks in toward her chin without hiding the eye."""
from math import pi,sin,cos
from grid08 import BOTH,mix,steps,gate,spot,Rail,group,fabric
from silk08 import panel,crest,stripe
from bob08 import bell
from tint08 import cell

# Inner and outer front-view limits, forward and rear edge in the profile.
CHEEK=Rail((45.,35.,51.,48.,8.),(64.,39.4,58.2,48.3,4.2),
           (79.,39.82,60.22,45.4,3.56),(101.,41.21,60.7,43.36,4.13),
           (117.,40.9,58.1,42.95,9.5),(132.,38.13,50.3,40.27,19.6),
           (142.,33.24,40.13,38.38,29.6),(147.,30.94,31.06,36.72,36.57))


def leading(j):
  def u(r):
    return mix(.652,1.322,r)

  def length(r):
    return 146.66-.57*r

  def at(r,t,extra):
    a=u(r)+.103*spot(t-43.,21.)
    v=crest(r,t)+extra
    x,y,d=bell(j*a,t,v)
    s0,s1,d0,d1=CHEEK(t)
    breadth=(s1-s0)/19.14
    p=mix(s0,s1,sin(pi*r*.5))+.94*v*breadth
    q=mix(d0,d1,1.-cos(pi*r*.5))+.56*v*breadth
    w=gate(t,32.,74.)
    return mix(x,j*p,w),y,mix(d,q,w)

  return u,length,at


def draw():
  for k,j in BOTH:
    part=group('Q'+k,'Chin point '+k)
    a,h,pos=leading(j)
    panel(part,'Sweep '+k,j,3,h,pos,row08='temple',side08=k)
    inside=[]
    for f in steps(38):
      profile=[]
      for r in steps(15):
        t=mix(35.,h(r),f)
        profile.append(pos(r,t,-4.1*sin(pi*r)-.29))
      inside.append(profile)
    fabric(part,'Inside '+k,inside,cell('#621336','#3B0D24'),inside=j>0,row08='temple',side08=k)

BEHIND=Rail((51.,5.89,51.9),(67.,6.4,59.4),(76.,2.1,60.7),(86.,-10.44,62.8),
            (94.,-11.48,65.),(106.,-9.7,66.7),(119.,1.925,64.4),
            (127.,9.83,58.),(137.,21.7,46.2))


def swept(j):
  def u(r):
    return mix(1.249,1.64,r)

  def length(r):
    return 136.9-2.72*r+.6*sin(pi*r)

  def at(r,t,extra):
    d0,x0=BEHIND(t)
    angle=u(r)+.061*spot(t-37.,24.)
    v=crest(r,t)+extra
    x,y,d=bell(j*angle,t,v)
    lip=gate(t,31.,74.)*gate(r,1.,.0)
    _,_,d1=bell(j*1.64,t)
    x=mix(x,j*(x0+4.73*sin(pi*r)+v),lip)
    d=mix(d,mix(d0,d1-.96,r),gate(t,39.,76.))
    return x,y,d

  return u,length,at


def arch():
  for k,j in BOTH:
    part=group('R'+k,'Ear arch '+k)
    a,h,pos=swept(j)
    panel(part,'Wing '+k,j,1,h,pos,row08='rear',side08=k)
    back=[]
    for v in steps(45):
      block=[]
      for r in steps(15):
        t=mix(40.,h(r),v)
        block.append(pos(r,t,-6.3*sin(pi*r)-.26))
      back.append(block)
    fabric(part,'Shaded '+k,back,cell('#53102D','#340C22'),inside=j>0,row08='rear',side08=k)


def shine():
  c=group('S','Satin temples')
  for k,j in BOTH:
    a,_,at=leading(j)
    stripe(c,'Temple '+k,j,0,a,at,1.96,row08='temple',side08=k)
    a,_,at=swept(j)
    stripe(c,'Curve '+k,j,1,a,at,1.45,row08='rear',side08=k)
