"""08K. Shape the shell of a horizontal bob, leaving a window over each ear."""
from math import sin,cos,pi,tau
from grid08 import Rail,group,steps,fabric,mix,gate,spot,lining
from tint08 import cell

# Front view half breadth and side view front, broadest depth and back.
FORM=Rail(
  (9.6,.19,-2.75,-2.96,-3.15),(10.8,12.4,10.1,-3.3,-17.),
  (15.,26.1,29.6,-4.6,-32.4),(24.,38.9,46.,-4.8,-43.),
  (38.,49.1,60.,-5.34,-53.72),(53.,56.1,71.4,-5.97,-60.72),
  (64.,61.5,75.4,-6.79,-66.82),(74.,66.1,76.63,-8.32,-71.34),
  (82.,69.4,73.8,-9.33,-75.41),(89.,72.,65.1,-10.24,-77.11),
  (97.,75.2,61.4,-10.44,-77.95),(107.,77.5,60.32,-10.61,-75.3),
  (116.,76.46,57.6,-10.08,-68.4),(124.,71.53,54.,-8.46,-57.1),
  (132.,62.4,51.,-4.8,-38.3),(141.,48.2,47.1,2.54,-18.37),
  (148.,29.4,41.6,9.42,-12.6))


def bell(a,t,raise_by=.0):
  w,f,s,b=FORM(t)
  j=sin(a)
  span=cos(a)
  d=s+span*((f-s) if span>0 else (s-b))
  x=w*j
  # A low cleft at the centre of the part and a shallower undercut at the temple.
  crown=2.43*spot(x,4.61)*gate(t,36.,10.)
  behind=gate(t,76.,117.)*gate(abs(j),.59,.94)
  d+=2.1*behind*span-2.47*spot(t-45.,27.)*gate(span,-.28,-.97)
  return x+j*raise_by,t+crown,d+span*raise_by


LENGTH=Rail((.0,79.),(.45,78.7),(.691,79.5),(.795,85.),(.914,116.8),
            (1.06,112.),(1.164,85.),(1.294,76.),(1.696,76.),(1.904,120.),
            (2.23,128.),(2.78,130.2),(pi,129.4))


def draw():
  c=group('K','Wine underlayer')
  shape=[]
  for v in steps(52):
    line=[]
    for u in steps(176,False):
      a=(u-.5)*tau
      t=mix(9.6,LENGTH(abs(a))[0],v*v)
      gap=gate(v,.0,.2)*(.88+5.*gate(t,60.,120.))
      gap+=gate(abs(a),.6,.87)*gate(abs(a),1.46,1.13)*gate(t,34.,84.)*15.8
      x,y,d=bell(a,t,-gap)
      line.append((x,y+.78,d))
    shape.append(line)
  fabric(c,'Grape',shape,cell('#53132E','#360F22'),loop=True)


def tucked(x,z,t,wide):
  return x*wide,t,z*wide-2.


def nape():
  c=group('L','Short back')
  # Sweep from the top into the concave edge at the nape. Stagger the tips
  # so the short inner layer stays above the high collar through a head turn.
  stops=[1.651,1.847,2.129,2.395,2.53,2.72,2.92,pi]
  for j,k in [(1,'L'),(-1,'R')]:
    for i,(a,b) in enumerate(zip(stops,stops[1:])):
      surface=[]
      for v in steps(28):
        row=[]
        for r in steps(14):
          u=mix(a-.046,b+.041,r)
          sweep=gate(v,.49,1.)
          hairpin=(i%2-.5)*.27+.19
          end=[130.1,132.9,134.8,134.3,137.65,142.1,136.2][i]-9.27*abs(r-.5-hairpin)
          t=mix(65.,end,v)
          dip=.28*gate(t,112.,131.) if i==0 else .0
          angle=j*(u+sweep*(.15+.023*i)-dip)
          x,y,d=bell(angle,t,-4.36)
          wide=mix(.83,.99,sin(v*pi))-.072*sweep+.028*sin(r*pi)
          w=wide+.069*sweep*gate(i,3.,1.)
          row.append(tucked(x,d+10.05*gate(y,116.,134.),y,w))
        surface.append(row)
      part=fabric(c,'Pointed '+k+str(i),surface,cell('#5E112D','#350E20'),inside=j<0,
                  row08='down',side08=k)
      lining(c,part,.53,'#2A0C1D')
