"""D4 and D5. Bevelled contact islands. References are actual bottom vertices."""
from math import pi,sin,cos
from grid08 import BOTH,fabric,gate,group,paper,steps,spot,mix
from tint08 import cell,tints,rgb
from traction08 import REAR,FORE,floor,cutoff

HEEL_GRID=(-37.67,-23.71,-10.1,3.27,14.4,23.88)
FORE_GRID=(35.05,47.47,59.7,72.13,85.41,97.8,110.29,123.41)
ROSE,CORAL,DEEP=map(rgb,('#CB3647','#FF6B6A','#AD2638'))


def boundary(q,i,ends):
  pts=HEEL_GRID if ends==REAR else FORE_GRID
  if i in (0,len(pts)-1):
    return cutoff(q,.0 if i==0 else 1.,ends)
  pitch=-9.24 if ends==REAR else 11.2
  return pts[i]+pitch*abs(q)*sin(pi*i/(len(pts)-1))-.9*q


def groove(k,j,sign,c,ends,i,tag):
  edge='Lateral' if sign>0 else 'Medial'
  label=('Rear' if ends==REAR else 'Flex')+' '+edge+' '+str(i)+' '+k
  rows=[]
  sun=[]
  shade=[]
  for r in steps(10):
    row=[]
    for u in steps(16):
      q=mix(.053,.974,u)*sign
      m=abs(2.*u-1.)**5
      d=mix(boundary(q,i,ends)+.924+.79*m,boundary(q,i+1,ends)-.924-.79*m,r)
      x,y,w=floor(q,d)
      wall=max(abs(2.*r-1.)**6,m*m)
      row.append((j*x,y-wall*w*3.219,d))
      sun.append(mix(CORAL,ROSE,wall))
      shade.append(mix(ROSE,DEEP,wall))
    rows.append(row)
  pad=fabric(c,label,rows,cell('#FF6B6A','#CB3647','wash'),aim=(.0,1.,.0),shoe=k,rubber=True)
  tints(pad,sun,shade)
  if tag:
    # Pick the contact in the centre of this island, away from the chamfer.
    ref=pad.data.vertices[5*17+8]
    pad['contact']=tag+edge+k
    pad['soleIndex']=ref.index
    print('MARK',pad['contact'],ref.index,[round(f,4) for f in paper(ref.co)])


def sections(k,j,ends,markers,prefix):
  part=group(prefix+k,('Rear traction ' if ends==REAR else 'Push pads ')+k)
  for i,name in enumerate(markers):
    for side in (1,-1):groove(k,j,side,part,ends,i,name)


def draw():
  for k,j in BOTH:sections(k,j,REAR,['','','Heel','',''],'D4')


def push():
  for k,j in BOTH:sections(k,j,FORE,['','','Ball','','','','Tip'],'D5')
