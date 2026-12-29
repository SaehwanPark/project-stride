"""04M. The arc across the brow is shorter at the outer corner."""
from math import cos,pi,sin
from mathutils import Vector
from draft import PAIR,Profile,bezier,fade,item,mix
from silver import weave,bell,tone

# center of the fringe from the crown to the eyes. Depth folds under at the hem.
BEND=Profile(
  (0,71.5,28.9,.045),(.15,72.2,42.73,.47),(.35,80.42,55.23,.771),
  (.56,94.7,62.33,.951),(.73,106.3,63.4,1.001),(.89,116.57,62.06,1.004),
  (1,121.8,59.86,1))
# root width, outer and inner points, height at the centre of the cut
FALL=[(0,0,4.21,121.17),(10.45,6.39,13.56,119.14),
      (20.49,14.71,21.33,117.15),(27.78,22.23,28.99,114.49)]


def lock(rank,sign,t,u,upper):
  root,a,b,tip=FALL[rank]
  inner=fade(.58,1.13,t)
  h,d,k=BEND(t)
  turn=.5*sign if rank>0 else 0
  center=mix(root,(a+b)/2 if rank else 0,fade(.56,1.237,t))
  width=mix(5.21 if rank else 6.42,(b-a)/2 if rank else b,fade(.514,1,t))
  x=(center*sign+u*width)*k
  r=abs(x)/31
  cut=(121.8-tip)+turn*u*2.73+.24*u*u
  h+=2.2*r*r*sin(pi*t)-cut*fade(.47,1,t)
  d-=19.1*r**2.4+.92*rank*sin(pi*t)*.72
  if rank>0:
    x+=sign*.24*sin(pi*t)
  # Hairline gradually opens into narrow triangles above the eyebrows.
  if rank==3:
    x*=.937
  x+=u*.439*inner
  a=.93*(1-u*u)+.27 if upper else -1.72
  norm=Vector((.735*x/31,-.255-.745*cos(pi*t),.151+sin(t*2.387))).normalized()
  return tuple(Vector((x,h,d))+norm*a)


def pearl(t,u,front):
  if not front:
    return tone('#937CAD'),tone('#624676')
  drive=bell(u+.086,.86)
  bright=mix(tone('#BB9FCA'),tone('#E5D4F4'),drive)
  stripe=bell(u-.453,.088)*bell(t-.638,.33)
  bright=mix(bright,tone('#B699C6'),.41*stripe)
  spark=bell(t-.577+.016*u,.102)*bell(u+.101,.641)
  glow=mix(bright,tone('#FFFDFF'),spark)
  low=mix(tone('#805B98'),tone('#C1A6D4'),drive)
  return mix(glow,tone('#AD92BD'),.32*fade(.71,1,t)),mix(low,tone('#F8E9FF'),spark*.71)


def build():
  g=item('M Brow')
  for rank in range(4):
    for k,j in (PAIR.items() if rank else [('C',1)]):
      weave(g,'BrowFall'+str(rank)+k,lambda t,u,f:lock(rank,j,t,u,f),pearl,
            '#E4D1F6','#936DAB',35,14,.26)


# x, height, depth, half-width across the parting, signed outward tilt
FALLING=Profile(
  (0,1.09,71.74,32.84,3.19,.05),(.094,15.74,74.64,41.51,7.31,.57),
  (.181,25.76,85.92,41.36,9.96,.938),(.288,31.53,103.59,33.27,10.27,1.176),
  (.393,32.86,117.5,27.16,7.21,1.368),(.491,32.52,130.52,24.89,5.29,1.345),
  (.691,32.01,154.21,23.45,3.57,1.288),(.893,30.09,180.56,24.13,1.74,1.005),
  (1,26.46,191.08,27.93,.153,.976))


def trail(k,j):
  group=item('N'+k+' Temple')
  def fall(t,u,front):
    x,h,d,w,theta=FALLING(t)
    v=u*w
    sweep=sin(theta)
    cross=cos(theta)
    thickness=mix(1.36,.099,fade(.48,1,t))
    arch=(.606+1.04*(1-u*u)) if front else -.675*(1.57-.811*u*u)
    f=arch*thickness
    x+=v*cross+f*sweep
    d-=v*sweep-f*cross
    h+=v*(.311-.238*fade(.21,.44,t))
    return (x*j,h,d)
  def colour(t,u,front):
    if not front:
      return tone('#A48AB5'),tone('#775889')
    z=bell(u+.259,.856)
    high=mix(tone('#D0B8E5'),tone('#F5EEFF'),z)
    low=mix(tone('#846998'),tone('#CAB8E7'),z)
    shine=bell(t-.251+.014*u,.125)*bell(u+.124,.54)
    return mix(high,tone('#FFFFFF'),shine),mix(low,tone('#FFF7FF'),.585*shine)
  weave(group,'Temple'+k,fall,colour,'#F1EBF9','#A087B6',43,12,.358,
        flip=j<0,flow='Temple'+k)
