"""05N–P. Front spirals weighted by arc and stitched folds around the tie."""
from math import pi,sin,cos,comb
from mathutils import Vector
from marks import SIDES,Rail,piece,path,cloth,cord,even,keyline,ease,blend,drawing,UNIT
from lacquer import paint,tone,stroke
from hairline import HUB,INK


def tube(c,label,pts,sizes,n,**tags):
  # Measure each cross section against an arc longer than its radius.
  # A tangent from adjacent samples alone folds the inside of a tight bend.
  rows=[]
  path=[Vector(p) for p in pts]
  for i,p in enumerate(path):
    k=1+round(.87*sizes[i])
    axis=(path[min(i+k,len(pts)-1)]-path[max(0,i-k)]).normalized()
    if not i:
      right=axis.orthogonal().normalized()
    else:
      right=(old.rotation_difference(axis)@right).normalized()
    up=axis.cross(right)
    row=[]
    for j in range(n):
      a=2*pi*j/n
      ridge=1+.047*cos(3*a+.31*sin(i*.21))+.018*cos(6*a-.5)
      row.append(p+sizes[i]*ridge*(right*cos(a)+up*sin(a)))
    rows.append(row)
    old=axis
  # Smooth vanishing cusps while retaining the longitudinal silhouette.
  for _ in range(4):
    rows=[rows[0]]+[[a*.23+b*.54+d*.23 for a,b,d in zip(prev,current,nxt)]
           for prev,current,nxt in zip(rows,rows[1:],rows[2:])]+[rows[-1]]
  return cloth(c,label,rows,paint('#43282A','#291C20','brush'),wrap=True,seal=True,inward=True,**tags)


def streaks(c,label,pts,sizes,n,peaks,mult=1,**tags):
  """Give the curled strand one continuous chestnut streak per bend.
  Profiles are measured in the strand frame. No UV breaks at the pole.
  """
  o=tube(c,label,pts,sizes,n,**tags)
  rings=[[drawing(o.data.vertices[i*n+k].co) for k in range(n)] for i in range(len(pts))]
  def pigment(i,j,p):
    t=i/(len(pts)-1)
    tip=Vector(p)-Vector(pts[i])
    f=tip.normalized().dot(Vector((-.351,-.813,.464)))
    rim=0.
    for start,width,twist in peaks:
      shift=t-start+.043*sin(2*pi*j/n+twist)
      across=cos(2*pi*j/n+twist+1.3*shift)
      rim=max(rim,ease(abs(shift)/width,1,.18)*ease(across,.54,.98))
    if 'curl' in tags:
      rim=max(rim,ease(f,.51,.97)*ease(sin(13*pi*t+.317),-.47,.83))
    else:
      rim*=.36
    # Darker underside and a short stroke pointing back into the mass.
    dim=1-.61*ease(p[1],65,144)
    base=tone('#332023').lerp(tone('#533232'),dim*(.52+.46*f))
    shade=tone('#211519').lerp(tone('#321E21'),dim*(.52+.46*f))
    return (base.lerp(tone('#B15A31'),mult*dim*rim),
            shade.lerp(tone('#694034'),mult*dim*rim*.74))
  stroke(o,rings,pigment)
  keyline(c,o,.454*min(1,sum(sizes)/len(sizes)*.47),INK)
  return o


def temple(side,j,code):
  c=piece(code+' Spiral '+side)
  root=Rail([(0,5,89.46,43.8,.49),(.07,13.48,84.19,46.2,2.92),
             (.142,22.41,86.87,44.7,3.62),(.216,22.02,96.37,43.21,3.05),
             (.287,30.17,102.48,38.34,2.71),(.366,29.06,112.18,34.2,2.41),
             (.422,34.11,118.64,31.7,2.46),(.489,30.83,128.67,29.6,2.321),
             (.565,35.9,136.21,27.11,2.24),(.637,31.87,145.12,23.6,2.203),
             (.713,37.74,151.89,20.24,2.012),(.773,33.32,158.34,21.43,1.744),
             (.835,38.05,165.41,20.53,1.644),(.889,33.45,171.22,21.9,1.41),
             (.941,36.29,176.39,23.17,1.149),(.981,33.91,181.17,22.61,.843),
             (1,31.77,179.47,21.51,.119)])
  p=[]
  r=[]
  for t in even(159):
    u=min(.00661,t/6,(1-t)/6)
    x,y,z,w=[sum(z*comb(12,i) for i,z in enumerate(series))/4096
             for series in zip(*(root(t+(i-6)*u) for i in range(13)))]
    f=ease(t,.179,.761)
    x+=.733*j*f*sin(8.1*pi*t)+1.19*ease(t,.22,.34)*ease(t,.503,.387)
    y+=1.47*j*f
    z+=f*(2.24*sin(14.43*pi*t)+j*1.19)
    p.append((x*j,y,z))
    r.append(w)
  streaks(c,'Ringlet'+side,p,r,15,[(.13,.071,2),(.328,.084,4.2),(.547,.082,1),
       (.76,.052,2.98)],1.11,curl=side)


def band():
  c=piece('P Gather')
  axis=Vector((0,-.673,-.739))
  outer=Vector((0,-.739,.673))
  cross=Vector((1,0,0))
  centre=HUB+axis*6.11+Vector((0,-3.5,2.3))
  # A wavy torus. The radial furrows soften at the inside edge.
  rows=[]
  for v in even(40):
    b=-2*pi*v
    row=[]
    for i in range(216):
      a=2*pi*i/216
      side=outer*cos(a)+cross*sin(a)
      phase=11*a+.681*sin(5*a)+.568*sin(2*b+a)-.488
      skirt=(.51+.49*cos(phase))**2
      breadth=(9.46-2.6*skirt+.74*cos(3*a))*cos(b)
      drop=(9.21-2.3*skirt+1.37*sin(3*a+.7))*sin(b)
      row.append(centre+side*(22.63+breadth)+axis*(drop+.867*sin(phase+.13)))
    rows.append(row)
  ob=cloth(c,'Ochre tie',rows,paint('#FFBD0F','#BB5D08'),wrap=True,inward=True)
  keyline(c,ob,.74,'#633012')
