"""08X and Y. High shoulder, smooth elbow fold, long taper into the glove."""
from math import sin,cos,tau
from grid08 import group,fabric,lining,mix,power,gate,spot,Rail,steps,BOTH
from tint08 import rgb,tints,cell

# span to the outside arm, medial limit, anterior and posterior view in profile
ARM=Rail(
  (191.2,84.5,82.9,1.2,-1.6),(196.1,96.4,71.2,18.2,-17.3),
  (209.,104.2,62.3,26.4,-27.3),(227.,109.2,60.91,28.6,-32.65),
  (245.,110.9,61.4,25.6,-31.14),(262.,111.9,65.63,22.4,-29.1),
  (282.,115.6,71.,23.6,-26.7),(299.,118.7,74.8,21.45,-25.14),
  (312.,120.8,80.7,18.4,-22.14),(327.,123.07,87.6,14.6,-24.2),
  (336.,127.42,90.1,15.3,-23.64),(348.,135.1,93.61,18.01,-22.8),
  (366.,143.,95.2,23.36,-17.68),(379.,146.03,98.53,26.7,-12.9),
  (392.,147.7,105.,27.1,-7.5),(412.,151.01,117.81,26.21,-2.66),
  (431.,155.19,128.05,26.7,2.46),(448.,160.53,135.76,28.22,7.38),
  (460.,164.,139.8,30.21,9.65),(468.,165.2,142.26,32.36,10.27),
  (481.,166.1,144.63,35.4,10.9))


def outline(a,t,ease=.0):
  out,med,front,back=ARM(t)
  s=sin(a)
  d=cos(a)
  f=spot(t-240.,39.)
  elbow=spot(t-329.,7.2)
  lower=spot(t-374.,26.)
  rot=(t-370.)*.013
  # Biceps, anterior crease and bony posterior tip don't share a height.
  fold=spot(t-329.+s*7.,2.7)*gate(d,.49,.84)
  bump=spot(t-313.-9.*s,9.1)*gate(d,.47,.87)
  ridge=spot(s-.15-rot,.38)*gate(d,.3,.94)*lower
  breadth=power(s,.973+.045*lower)
  x=.5*(med+out)+(ease+.5*(out-med))*breadth
  x+=.66*s*spot(t-344.,18.)+.54*f*s*d
  z=.5*(front+back)+(ease+.5*(front-back))*power(d,.986)
  z+=1.35*bump-1.4*fold+1.84*ridge-.71*elbow*gate(d,-.54,-.98)
  return x,z


BROWN,TAN,GLINT,SHADOW=map(rgb,['#D87554','#FA9F70','#FFBD84','#B85A42'])


def ink(t,a):
  s=sin(a)
  d=cos(a)
  ridge=spot(t-342.+9.*s,7.71)*spot(s+.6,.287)
  crease=spot(t-327.+s*7.,3.6)*gate(d,.24,.64)
  back=spot(t-333.,9.)*spot(abs(s)-.479,.18)*gate(d,-.25,-.92)
  outside=spot(s-.69,.31)*spot(t-374.,22.)*gate(d,.07,.48)
  fore=spot(s+.31,.43)*spot(t-301.,21.)*gate(d,.06,.813)
  day=mix(TAN,GLINT,.6*outside+.58*fore)
  tone=mix(day,BROWN,min(1.,ridge*.634+crease*.934+back))
  return tone,mix(SHADOW,tone,.084+.197*outside)


def arm(part,label,k,j,t0,t1,count):
  rows=[]
  day=[]
  night=[]
  for v in steps(count):
    t=mix(t0,t1,v)
    line=[]
    for u in steps(49,False):
      a=tau*u
      x,d=outline(a,t)
      line.append((j*x,t,d))
      c0,c1=ink(t,a)
      day.append(c0)
      night.append(c1)
    rows.append(line)
  p=fabric(part,label+' '+k,rows,cell('#FA9F70','#B85A42','wash'),loop=True,
           inside=j<0,side08=k)
  tints(p,day,night)
  lining(part,p,.87)
  if t0<300.:
    draw_fold(part,k,j)


def draw():
  for k,j in BOTH:
    arm(group('X'+k,'Upper arm '+k),'Arm',k,j,191.2,335.,64)


def lower():
  for k,j in BOTH:
    arm(group('Y'+k,'Lower arm '+k),'Forearm',k,j,335.,478.,61)


def draw_fold(part,k,j):
  # Reach from the pronator over the inside of the elbow. Fade in the skin
  # before the outer border so the stroke can narrow as the arm bends.
  from math import pi
  mark=[]
  for v in steps(7):
    line=[]
    for u in steps(18):
      a=mix(-1.25,.46,u)
      t=332.41-7.04*sin(a)-3.95*u*u-(.01+sin(pi*u)**.791)*(6.9-4.3*u)*v
      x,z=outline(a,t,.246)
      line.append((j*x,t,z))
    mark.append(line)
  fabric(part,'Bend '+k,mark,cell('#BF6549','#964533'),aim=(.0,.0,1.),side08=k)
