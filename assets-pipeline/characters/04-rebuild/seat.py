"""04T07. A closed waist forks at the saddle into separate compression legs."""
from math import cos,sin,pi,exp
from draft import Profile,fade,mix,grid,ink,item,ticks,PAIR
from silver import field,tone

# height, inner rail, outer rail, side depth, leading edge, trailing edge
SECTIONS=Profile(
 (363,0,52.3,1.63,43.44,-39.6),(376,0,58.93,1.04,51.23,-47.84),
 (388,0,65.33,-.412,57.33,-51.02),(399,0,71.72,-1.27,59.83,-58.02),
 (417,0,78.93,-2.067,63.89,-67.77),(433,0,83.45,-4.06,65.08,-72.65),
 (445,0,85.83,-6.82,63.51,-72.77),(456,0,87.68,-7.06,62.31,-70.14),
 (467,0,89.08,-7.74,62.17,-65.29),(473,.56,89.41,-7.88,61.88,-62.58),
 (486,3.51,90.15,-6.88,61.15,-57.38),(500,6.97,89.51,-4.99,60.56,-53.69),
 (519,10.51,88.49,-3.88,58.09,-49.89),(528,13.67,88.11,-2.78,55.93,-46.81))


def seam(h,s,j,dorsal,offset=0):
  # s increases from centre seam or inside leg to the outer seam.
  inside,out,ax,front,rear=SECTIONS(h)
  split=fade(402 if dorsal else 393,467,h)**(1.15 if dorsal else 1.68)
  heel=pi/2*split
  a=mix(-heel,pi/2,s)
  r=(sin(a)+sin(heel))/(1+sin(heel))
  x=mix(inside,out+offset,r)
  v=sin(s*pi)
  depth=cos(a)**(.719+.196*split)
  z=mix(ax,rear-offset if dorsal else front+offset,depth)
  if dorsal:
    z+=1.96*exp(-(x/12.08)**2-((h-421.4)/37.3)**2)*(1-split)
  y=h-11.7*fade(457,523,h)*r+(.45 if dorsal else -.45)*v
  # Bias the front darts diagonally from the outer thighs to the saddle.
  if not dorsal:
    y-=9.67*fade(0,35,x)*fade(1,.62,s)*fade(400,447,h)*fade(490,447,h)
  return j*x,y,z


def band(j,t,s,offset=0):
  posterior=s>1
  return seam(t,2-s if posterior else s,j,posterior,offset)


def fit():
  group=item('T07 Shorts')
  for k,j in PAIR.items():
    rows=[[band(j,h,2*t) for t in ticks(72)] for h in
          [363+62*s for s in ticks(16)[:-1]]+[425+96*s for s in ticks(37)]]
    ob=grid(group,'StrideFit'+k,rows,field('#753471','#562451'),
            reverse=j>0)
    for key in ('Satin','SatinDark'):
      rgba=[]
      for row in rows:
        for x,y,d in row:
          crease=exp(-(x/21.79)**2-((y-438)/22.64)**2)
          base=tone('#753471')
          shadow=mix(tone('#542448'),base,.868*crease)
          rgba.extend(shadow if key=='SatinDark' else base)
      layer=ob.data.color_attributes.new(name=key,type='FLOAT_COLOR',domain='POINT')
      layer.data.foreach_set('color',rgba)
    ink(group,ob,.556,'#331530')
