"""Ren's purple training shell defines the cut for her numbered jersey."""
from math import cos,sin,pi,exp
from draft import Profile,fade,mix,grid,ink,ticks,item
from dyes import silk

# Half-width, side seam, front, back, exponent of projected depth
WALE=Profile(
  (199,48.89,-6.3,23.61,-40.56,.732),(203,66.51,-6.44,28.72,-45.69,.724),
  (207,75.35,-5.93,31.21,-47.65,.709),(214,79.1,-4.31,33.98,-51.15,.711),
  (222,76.34,-4.31,38.17,-53.36,.725),(232,70.38,-4.27,46.23,-52.41,.759),
  (242,64.16,-5.34,53.75,-51.57,.793),(254,60.29,-5.25,57.7,-50.14,.815),
  (264,57.85,-5.27,56.93,-47.32,.844),(274,54.66,-5.82,50.26,-44.54,.846),
  (285,51.57,-6.49,41.15,-41.05,.893),(303,48.34,-4.99,36.18,-38.04,.929),
  (321,47.58,-2.19,33.92,-37.01,.933),(341,50.45,1.08,37.74,-39.07,.926),
  (355,56.23,1.67,45.97,-43.63,.934),(371,61.47,.88,53.88,-49.42,.942),
  (385,66.53,-.48,59.83,-54.17,.923),(392,68.55,-1.01,61.91,-56.54,.916),
  (397,69.76,-1.11,62.45,-57.62,.919))


def seam(a):
  return 199+26.32*(max(0,1-abs(a)/.84))**1.62


def back(h,a,loft=0):
  rx,d,front,rear,power=WALE(h)
  x=sin(a)*(rx+loft)
  c=cos(a)
  end=front+loft if c>=0 else rear-loft
  z=mix(d,end,abs(c)**power)
  if c>0:
    z-=2.6*exp(-(x/14.63)**2-((h-256)/18.62)**2)
    z+=2.98*exp(-((abs(x)-28)/15.74)**2-((h-247.4)/16.58)**2)
  else:
    z+=1.38*exp(-(x/12.14)**2-((h-249)/49)**2)
  y=h-(3.72+2.78*c)*(sin(a)**2)*fade(365,392,h)
  return (x,y,z)


def base():
  g=item('T02 Fit')
  rows=[]
  # The draw distance along the center seam is shorter than on the sides.
  for t in ticks(50):
    row=[]
    for s in ticks(84,True):
      a=(2*s-1)*pi
      row.append(back(mix(seam(a),392,t),a))
    rows.append(row)
  o=grid(g,'Training',rows,silk('#662764','#391537'),join=True,reverse=True)
  ink(g,o,.687,'#30152F')
