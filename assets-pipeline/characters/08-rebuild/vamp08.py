"""08D6. Measured throat opening, heel pocket and rounded toe box."""
from math import sin,cos,pi
from grid08 import group,Rail,spot,gate,fabric,lining,steps,mix,power,BOTH
from tint08 import tints,rgb,cell
from cushion08 import deck,FORM

REAR=-31.76
FRONT=119.82
VAMP=Rail(
  (REAR,944.18,.0,.11),(-30.,928.,.0,.53),(-27.5,911.27,.0,.74),
  (-25.,902.84,.0,.81),(-23.46,900.91,5.3,.86),(-20.,903.32,13.84,.876),
  (-14.4,910.,19.12,.894),(-5.,916.3,23.36,.893),(4.,917.47,24.09,.886),
  (14.,913.02,22.71,.893),(23.,905.33,18.59,.892),(29.,901.42,12.48,.907),
  (33.53,903.12,5.92,.913),(36.,905.54,.0,.924),(45.,912.38,.0,.932),
  (56.,918.92,.0,.919),(65.,925.94,.0,.904),(78.,935.72,.0,.884),
  (89.,941.43,.0,.865),(100.,944.82,.0,.859),(113.,945.7,.0,.89),
  (117.,946.45,.0,.77),(FRONT,948.8,.0,.12))


def shape(side,v,d,raise_by=.0):
  # v goes over the side, from the throat seam to the foam.
  t,gap,w=VAMP(d)
  x,out,inside,top,_=FORM(d)
  radius=w*(out if side>0 else inside)
  fraction=gate(d,-26.,-18.)*gate(d,36.,25.)
  end=radius-.68+.77*sin(pi*v)
  roll=.74*gate(d,14.,53.)
  p=mix(sin(pi*v*.54),sin(pi*v*.53)**.74,roll)
  at=mix(gap,end,p)
  bend=mix(v,1.-cos(pi*v*.5),1.-.947*fraction)
  edge=top+.74
  rise=1.42*spot(d-24.,17.)*sin(pi*v)*max(.0,-side)
  depth=mix(t,edge,bend)-rise
  bulge=sin(pi*v*.7)
  lift=cos(pi*v*.5)
  return x+side*(at+raise_by*bulge),depth-raise_by*lift,d


def draw():
  for k,j in BOTH:
    c=group('D6'+k,'Tempo upper '+k)
    for l,side in [('Outside',1),('Inside',-1)]:
      rows=[]
      day=[]
      shade=[]
      white,pink,dim=map(rgb,['#F8ECEE','#E6C6CC','#C598A5'])
      for v in steps(35):
        edge=[]
        for q in steps(135):
          d=mix(REAR,FRONT,.5-.5*cos(pi*q))
          x,t,z=shape(side,v,d)
          edge.append((j*x,t,z))
          collar=spot(d,26.)*gate(v,.24,.0)
          rose=mix(white,pink,.357*collar+.68*gate(v,.78,1.))
          day.append(rose)
          shade.append(mix(dim,rose,.238))
        rows.append(edge)
      ob=fabric(c,l+' upper '+k,rows,cell('#F8ECEE','#D3ABB5','wash'),
                inside=j*side>0,shoe=k)
      tints(ob,day,shade)
      lining(c,ob,.626,'#67203C')


def lining_band():
  for k,j in BOTH:
    c=group('D7'+k,'Padded opening '+k)
    path=[(-.1,-.42),(.96,-1.18),(1.38,-.71),(1.18,1.61),(.81,4.1),
          (.0,5.1),(-1.58,4.34),(-2.54,1.4),(-2.89,.0)]
    for name,side in [('Outer',1),('Inner',-1)]:
      ring=[]
      for rise,down in path:
        row=[]
        for r in steps(59):
          d=mix(-25.,36.,.5-.5*cos(pi*r))
          x,t,_=shape(side,.0,d)
          u=gate(VAMP(d)[1],.0,9.)
          row.append(((x+side*rise*u)*j,t+down,d))
        ring.append(row)
      roll=fabric(c,'Binding '+name+k,ring,[cell('#F2D4DC','#B58C9C'),cell('#C84568','#872041')],
                  inside=j*side>0,shoe=k)
      for f in roll.data.polygons:
        if f.index//59 in (0,1,4):f.material_index=1
      wall=[]
      for v in steps(15):
        row=[]
        for r in steps(59):
          d=mix(-25.,36.,.5-.5*cos(pi*r))
          x,t,_=shape(side,v,d)
          u=gate(VAMP(d)[1],.0,9.)
          row.append(((x-side*(2.74+1.1*v)*u)*j,t,d))
        wall.append(row)
      fabric(c,'Lining '+name+k,wall,cell('#CF96A4','#894F66'),inside=j*side<0,shoe=k)
