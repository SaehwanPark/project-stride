"""Ren's tapered lower face in section. The cheek turns before the jaw.
The profile has a short straight nose plane and a small projecting chin.
"""
from math import cos,exp,pi,sin,sqrt

from draft import Profile,fade,grid,ink,item,mix,ticks
from dyes import silk

# width, widest station in depth, front plane, back plane, squareness
FEATURES=Profile(
  (68,.3,1,1.1,.88,1),(70,10.21,2,15,-11,1),(75,19.3,3,26.12,-21,1),
  (82,25.57,4.86,36.2,-26.9,1),(91,30.37,6,44.91,-29.1,.96),
  (102,32.71,7,50.4,-30.7,.9),(111,33.03,8.2,51.03,-30.3,.8),
  (117,32.81,9.13,50.99,-29.1,.768),(122,32.51,10.72,49.28,-27.4,.733),
  (127,32.18,11.51,48.23,-25.1,.74),(131,31.8,12.3,49.32,-22.46,.774),
  (136,30.68,13.6,50.34,-18.16,.82),(140,29.42,15.72,50.44,-14.6,.816),
  (144,27.78,18.33,49.4,-10.33,.846),(148,25.74,20.77,48.82,-4.51,.881),
  (152,22.62,23.95,48.13,1.58,.9),(155,19.84,26.5,48.06,6.88,.926),
  (158,16.64,29,46.48,12.79,.948),(161,13.1,31.72,45.57,18.3,.99),
  (164,9.69,34.5,45.7,24.12,1.04),(167,6.21,36.83,45.35,30.14,1.12),
  (169,3.28,38.88,43.6,35.06,1.13),(169.93,.41,39.84,40.73,39.37,1.14),
)
# elevation in the centre, lateral taper length, sharpness
DORSUM=Profile(
 (111,0,8,1.9),(119,.6,6.8,1.76),(126,1.38,4.51,1.81),
 (132,3.98,3.93,1.83),(136,6.73,3.89,1.84),(139.1,9.16,3.91,1.87),
 (140.07,9.36,4.14,1.95),(141.55,8.2,4.29,2.1),
 (143.24,5.27,4.37,2.02),(145.3,1.85,4.1,1.97),(147.9,0,3.88,1.9))


def relief(x,h):
  a=abs(x)
  p,w,k=DORSUM(h)
  nose=p*exp(-((a/w)**k))
  rim=.62*exp(-((a-14)/10)**2-((h-117.6)/4)**2)
  under=-.39*exp(-((a-13.7)/9)**2-((h-126)/3.81)**2)
  cheek=.49*exp(-((a-17)/10.3)**2-((h-136)/5.23)**2)
  lips=.61*exp(-(a/7.4)**2-((h-152.91)/1.79)**2)
  return nose+rim+under+cheek+lips


def face(x,h):
  w,ax,top,_,power=FEATURES(h)
  f=sqrt(max(0,1-(x/w)**2))
  return mix(ax,top,f**power)+relief(x,h)*f


def jawShift(x,h,d,opening):
  pull=fade(143,165,h)*fade(4,39,d)*opening
  return (x*(1-.012*pull),h+pull*2.78,d-pull*1.36)


def build(opening=0):
  coll=item('A Jaw')
  rows=[]
  lift=[]
  around=136
  # Add stations on both sides of the dorsum and through the lip line.
  heights=[68+42*u for u in ticks(25)[:-1]]
  heights+=[110+51*u for u in ticks(82)[:-1]]
  heights+=[161+8.93*u for u in ticks(20)]
  for y in heights:
    w,ax,top,back,power=FEATURES(y)
    row=[]
    for u in ticks(around,True):
      angle=2*pi*u
      angle-=.446*sin(angle)
      c=cos(angle)
      x=w*sin(angle)
      d=face(x,y) if c>=0 else mix(ax,back,-c)
      row.append(jawShift(x,y,d,opening))
      centre=fade(-.09,.62,c)
      jaw=fade(170,158,y)
      # Keep the bridge free of a cast shadow, including in three-quarter views.
      lift.append(.98*centre*(.94+.06*jaw))
    rows.append(row)
  base=grid(coll,'Porcelain',rows,silk('#FFE1D7','#E8A495',face=True),
            join=True,reverse=True,caps=True)
  mask=base.data.color_attributes.new(name='FaceLight',type='FLOAT_COLOR',domain='POINT')
  mask.data.foreach_set('color',[v for f in lift for v in (f,f,f,1)])
  ink(coll,base,.511,'#5E2C3D')
