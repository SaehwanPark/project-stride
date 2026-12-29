"""Racing shorts. The central join opens into two closed hem bands."""
from math import pi,sin,cos
from grid08 import Rail,steps,gate,mix,spot,fabric,lining,group,BOTH
from tint08 import cell,tints,rgb
import hip08

PINK,EDGE,SEAT,HOT,DARK=map(rgb,['#F32372','#B10F4A','#AD1249','#FF6597','#8B163F'])


def position(j,a,t,offset=.0):
  ease=1.18+1.71*gate(t,412.,452.)
  x,y,d=hip08.at(a,t,ease+offset)
  y+=1.82*spot(t-469.+.46*x,6.)*gate(d,27.,55.)
  return j*x,y,d


def tone(a,x,t,d):
  face=gate(d,22.,63.)
  back=gate(d,-12.,-41.)
  fold=spot(t-475.+.471*x,3.62)*face*spot(x-30.,23.)
  seat=spot(t-485.+.004*(x-46.)**2,6.45)*back
  tight=gate(t,453.,484.)*gate(abs(a-.5*pi),1.913,2.92)
  shine=spot(x-87.,7.09)*spot(t-486.,38.)*face
  rim=gate(abs(a-.5*pi),.58,.92)
  crown=spot(x-81.,27.)*spot(t-454.,47.)*back
  base=mix(PINK,HOT,.476*shine+.142*crown)
  base=mix(base,SEAT,min(.871,fold*.799+seat*.86+tight*.392))
  plane=gate(x,38.,13.)*gate(t,429.,458.)*gate(t,498.,483.)
  base=mix(base,EDGE,.39*plane)
  return base,mix(DARK,base,.32+.16*rim+.411*plane)


def edge(a):
  return hip08.length(a)-15.62


def draw():
  c=group('P1','Bike shorts')
  for k,j in BOTH:
    shell=[]
    days=[]
    nights=[]
    for v in steps(70):
      line=[]
      for u in steps(86):
        a=(2.*u-.5)*pi
        t=mix(371.,edge(a)+1.,v)
        x,y,d=position(j,a,t)
        line.append((x,y,d))
        light,shadow=tone(a,abs(x),y,d)
        days.append(light)
        nights.append(shadow)
      shell.append(line)
    part=fabric(c,'Shorts '+k,shell,cell('#F32372','#9B134A','wash'),inside=j<0,side08=k)
    tints(part,days,nights)
    lining(c,part,.91,'#300E21')


def seams():
  c=group('P2','Topstitch')
  for front,label in [(True,'Anterior'),(False,'Seat')]:
    rows=[]
    for v in steps(45):
      t=mix(394.,481.31,v)
      angle=-.5*pi if front else 1.5*pi
      _,_,z=position(1,angle,t)
      s=1 if front else -1
      row=[]
      for u in steps(4):
        x=2.*u-1.
        row.append((s*.552*x,t,z+s*(.81+.56*sin(pi*u))))
      rows.append(row)
    fabric(c,label+' seam',rows,cell('#B31B51','#83113F'))
  for j,label in [(1,'L'),(-1,'R')]:
    rows=[]
    for v in steps(8):
      t=mix(370.48,388.12,v)
      rows.append([position(j,pi*(2.*u-.5),t,.484+.54*sin(pi*v)) for u in steps(86)])
    fabric(c,'Waistband '+label,rows,cell('#E32270','#92124A'),inside=j<0,side08=label)


# Follow the measured side view rather than the changing angle of the fork.
STRIP=Rail((374.,36.,-7.),(397.,38.,-20.),(414.,37.,-23.),
            (444.,33.,-30.),(463.,37.,-31.3),(484.,49.,-29.83),(530.,58.,-25.95))


def side(t,rear):
  z=STRIP(t)[int(rear)]
  a,b=(pi*.5,pi) if rear else (.0,pi*.5)
  for _ in range(14):
    angle=.5*(a+b)
    if position(1,angle,t,.672)[2]>z:a=angle
    else:b=angle
  return angle


def sides():
  c=group('P3','Outside tape')
  for k,j in BOTH:
    for rear,label in ((False,'Front'),(True,'Rear')):
      rows=[]
      for v in steps(72):
        line=[]
        t=mix(374.5,519.34,v)
        center=side(t,rear)
        for u in steps(10):
          a=center+(u-.5)*(.237 if not rear else .178)
          y=mix(374.5,edge(a)+.38,v)
          line.append(position(j,a,y,.695))
        rows.append(line)
      ink=cell('#A51549','#781139') if rear else cell('#4E1C32','#2B1220')
      fabric(c,label+' tape on leg '+k,rows,ink,inside=j<0,side08=k)


def bands():
  c=group('P4','Grippers')
  for k,j in BOTH:
    rib=[]
    for r in steps(13):
      row=[]
      for u in steps(86,False):
        a=pi*(2.*u-.5)
        t=edge(a)+15.95*r
        row.append(position(j,a,t,.893-.84*gate(r,.0,.66)+.213*sin(pi*r)))
      rib.append(row)
    cuff=fabric(c,'Grip '+k,rib,cell('#412530','#251021'),loop=True,inside=j<0,side08=k)
    lining(c,cuff,.76)
    lip=[]
    for r in steps(4):
      row=[]
      for u in steps(86,False):
        a=pi*(2.*u-.5)
        x,t,d=position(j,a,edge(a)+15.95,-4.96*r)
        # Offset towards the thigh on the medial face as well.
        row.append((x+j*r*gate(sin(a),-.46,-1.)*4.,t-1.12*r,d))
      lip.append(row)
    fabric(c,'Grip under '+k,lip,cell('#321728','#190917'),inside=j<0,loop=True,side08=k)
