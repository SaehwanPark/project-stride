"""A small, free outer collar. Pinned at the point and the raised neckline."""
from math import pi,sin,cos,exp
from draft import Profile,fade,grid,ink,item,mix,line,ticks
from stripe import wash,GRAPE,BRONZE,GILT
from dyes import silk
from silver import field,tone

NECK=Profile(
  (0,0,225.72,42.21),(.22,7.48,213.56,28.49),(.46,15.6,198.36,18.66),
  (.79,22.71,187.46,10.76),(1.16,26.34,184.36,1.52),(1.57,26.87,182.71,-9.15),
  (2.14,23.56,181.79,-22.03),(2.63,13.64,181.11,-29.1),(pi,0,180.94,-31.83))
FALL=Profile(
  (0,0,226.41,43.49),(.21,18.98,222.81,43.16),(.435,40.84,220.46,39.87),
  (.661,59.37,219.34,34.07),(.935,77.84,217.61,25.47),(1.33,92.41,215.84,6.46),
  (1.57,95.76,215.38,-8.32),(1.79,93.21,215.87,-24.06),
  (2.13,79.37,217.42,-41.39),(2.35,67.05,219.34,-49.99),
  (2.65,46.26,220.91,-55.64),(2.935,19.9,221.85,-56.56),(pi,0,222.1,-57.6))


def lay(a,t,side=1):
  p=abs(a)
  x,h,d=NECK(p)
  u,b,f=FALL(p)
  away=fade(0,.551,p)
  q=sin(pi*t)
  # The facing first drops from the standing neck then runs out over the arm.
  fall=t**1.784
  fold=exp(-((t-.174)/.056)**2)*away
  pleat=sin(a*6.11+.137)*q*q*fade(.254,1.18,p)
  rx=mix(x,u,t+.081*q)+.923*away*q
  y=mix(h,b,fall)+away*4.77*q+away*(1.8*sin(t*pi*2.27)+1.21*fold)-.819*pleat
  z=mix(d,f,t+.092*q)+4.47*cos(a)*q*away
  z+=8.09*exp(-((p-.281)/.259)**2)*q*fade(.002,.149,p)
  thickness=1.3*side
  y-=thickness*(.69+.31*q)
  rx+=thickness*sin(p)*(.567+.43*t)
  z+=thickness*cos(a)
  return (-rx if a<0 else rx,y,z)


def surface(group,name,begin,end,n,reverse=False,side=1):
  angles=[pi*(2*t-1) for t in ticks(172,True)]
  rows=[[lay(a,mix(begin,end,t),side) for a in angles] for t in ticks(n)]
  if side<0:
    return grid(group,name,rows,silk('#331536','#27102B'),join=True,reverse=not reverse)
  ob=grid(group,name,rows,field(GRAPE,'#311632'),join=True,reverse=not reverse)
  def tint(p,r,i):
    u=mix(begin,end,r/n)
    elevation=exp(-((u-.161)/.08)**2)
    stripe=exp(-((u-.33)/.094)**2)
    arc=.3+.7*sin(angles[i])**2
    value=mix(tone('#541C54'),tone('#903F85'),.223+elevation*.261+arc*.226*u-.177*stripe)
    return value,tone('#3D1840')
  return wash(ob,rows,tint)


def outer():
  g=item('U07 Collar')
  top=surface(g,'Mantle',0,1,29)
  surface(g,'Facing',0,1,14,True,-1)
  for t,word in [(0,'Upright'),(1,'Rim')]:
    rows=[[lay(pi*(2*s-1),t,z) for s in ticks(172,True)] for z in [1,-1]]
    grid(g,word,rows,silk('#5B235E','#281126'),join=True,reverse=t==1)
    line(g,word+'Edge',rows[0]+rows[0][:1],.513,silk('#271128'),count=6)
  ink(g,top,.485,'#39163E')


def rim():
  g=item('U08 Braid')
  trim=[lay((s*2-1)*pi,1,.173) for s in ticks(194)]
  ob=line(g,'GoldLip',trim,2.16,silk('#FFD362','#C17822'),count=14)
  ink(g,ob,.39,'#481A33')
  soft=[]
  for t in ticks(194):
    a=pi*(2*t-1)
    x,h,d=lay(a,1,.08)
    soft.append((x+1.594*sin(a),h-1.319,d+1.594*cos(a)))
  line(g,'Thread',soft,.446,silk('#FFF1A5','#F2B840'),count=6)
  for t,n in [(.203,'Seam'),(.257,'CollarTop')]:
    path=[]
    for s in ticks(188):
      a=pi*(s*2-1)
      path.append(lay(a,t,1.186))
    line(g,n,path,.417 if n=='Seam' else .248,
         silk('#441947' if n=='Seam' else '#B25C98'),count=5)
