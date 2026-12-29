"""Right sleeve only. Continue the blue shoulder panel around the arm."""
from math import cos,exp,pi,sin
from drafting import Curve,along,drawing,ease,mix,outline,part,pigment,surface
from body import collar,reach,rings
from jersey import BLUE,bound,edge,opening

DISTAL=Curve([(0,57,169.5,-16,2,4),(.32,60,171,-16,8,12),
              (.67,63,173.7,-17,15.2,17.9),(1,66,177.5,-17.4,19.3,21.96),
              (1.4,68.5,182,-17.5,20.82,25.86),
              (2,69.5,194,-17.91,22.63,29.4),(3,71,208,-18,22.92,31.1)])


def seam(y,t,thick=0):
  crease=exp(-((y-320.5)/13.4)**2)
  bias=y+4.8*cos(t+.57)
  ridge=1.12*crease*sin(.54*bias)+.59*crease*sin(.81*bias)
  gather=exp(-((y-439)/9)**2)*cos(.83*y-1.63*sin(t))
  return reach(y,t,-1,thick+max(1.65,mix(2.44,1.74,ease(212,294,y))+ridge+.35*gather))


def shoulder(group):
  # Extend only the right half of the shoulder underneath the piping.
  rows=[]
  for u in along(33):
    y=mix(165,250,u)
    outside=bound(y,False)
    angle=max(.25,outside-.87,opening(y,False)+.22)
    row=[]
    for v in along(42):
      a=mix(-pi+angle,-angle,v)
      x,_,d=collar(y,a)
      row.append((x+1.22*sin(a),y,d+1.32*cos(a)))
    rows.append(row)
  surface(group,'Sleeve facing',rows,pigment(BLUE,'#192E75'),zone='collar')


def upper():
  group=part('03W05 Sleeve')
  shoulder(group)
  def cap(q,t):
    x,y,d,w,r=DISTAL(q)
    a=-x+w*sin(t)
    z=d+r*cos(t)
    b,_,h=seam(y,t)
    m=ease(180,208,y)
    return mix(a,b,m),y,mix(z,h,m)
  rows=rings(0,3,21,44,cap)+rings(208,447,64,44,seam)[1:]
  ob=surface(group,'Pace right',rows,pigment(BLUE,'#142F73'),True,True,zone='arm',side='R')
  outline(group,ob,lambda v:mix(-.4,.68,ease(175,189,drawing(v.co)[1])))
  fold=[]
  for u in along(16):
    y=mix(302,331,u)
    fold.append([seam(y,mix(.55,-.12,u)+(.37*sin(pi*u)+.013)*v,.71)
                 for v in along(7)])
  surface(group,'Elbow ease',fold,pigment('#213B8D','#102262'),zone='arm',side='R')


def cuff():
  group=part('03W06 Cuff')
  def cut(t,v):
    y=441.24+3.1*sin(t)+.9*cos(t)+v
    return seam(y,t,1.15+.44*sin(pi*v/9.72))
  rows=[[cut(t*pi*2/48,mix(0,9.72,v)) for t in range(48)] for v in along(9)]
  ob=surface(group,'Wrist binding',rows,pigment('#2C4AA7','#122B62'),True,
             zone='arm',side='R')
  outline(group,ob,.48)
  for k in (0,9.72):
    edge(group,'Cuff seam.'+str(k),[cut(t*pi*2/48,k) for t in range(48)],
         .54,'#0E214C',zone='arm',side='R')
