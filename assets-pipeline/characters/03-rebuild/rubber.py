"""Mina tempo shoe. Draw in fore-aft sections. The last row is upturned."""
from math import copysign,cos,exp,pi,sin
from drafting import Curve,SIDE,along,drawing,ease,mix,outline,part,pigment,surface

# Depth, centre, half width, lower and upper edges of the foam.
PROFILE=Curve([
 (-57.1,67,.29,971.1,969.86),(-55.4,67,10,975.1,961.9),
 (-52.3,67,16.35,978.5,957.88),(-48,67,21.9,980.1,953.72),
 (-40,66.81,26.04,980.82,952.6),(-28,66.75,27.62,981.01,953.2),
 (-13,67.55,26.37,980.69,953.7),(0,68.94,24.71,979.34,954.76),
 (12,70.51,24.59,976.63,958.84),(25,71.83,27.31,980.2,962.61),
 (33,72.08,30.21,981.2,964.62),(51,71.1,34.33,981.8,965.3),
 (62,69.66,34.28,981.8,964.76),(73,68,31.38,980.8,963.87),
 (83.6,65.64,25.69,978.21,961.45),(90,63.87,19.36,975.44,958.18),
 (94,62.86,12.27,971.86,954.29),(96.64,62.1,.43,965.8,955.7)
])
SOLE=Curve([
 (-56,973.6),(-51,982.34),(-45,985.32),(-38,986),(-19,986),(-9,985.48),
 (2,982.63),(11,979.48),(20,982.16),(31,985.89),(37,986),(62,986),
 (72,985.7),(82,983.18),(91,978.81),(95,972.41),(96.5,964.23)
])


def power(u,e):
  return copysign(abs(u)**e,u)


def floor_y(d,u):
  return SOLE(d)[0]-1.7*ease(.74,.97,abs(u))-.65*ease(.15,0,abs(u))


def outsole(g,side,j):
  def frame(d,t):
    x,w,low,high=PROFILE(d)
    q=(.966-.041*ease(-46,-54,d))*power(sin(t),.54)
    y=floor_y(d,q)
    top=low-5.14
    return j*(x+w*q),mix(top,y-1.27,.5-.5*power(cos(t),.39)),d
  rows=[[frame(mix(-55.9,95.2,r),i*pi/22) for i in range(44)] for r in along(86)]
  surface(g,'Tread core.'+side,rows,pigment('#018994','#04566A'),True,True,
          flip=j<0,zone='shoe',side=side,rubber=True)


# Local peg points are selected from the exposed tread itself. The first two
# columns describe the heel and toe of each pad. Points lie on the centre row.
BLOCKS=[
  (-55.2,-38.55,.071,.926,None),(-37.01,-24.32,.236,.93,'Heel'),
  (-22.84,-10.8,.324,.941,None),(-9.51,4.33,.43,.92,None),
  (5.44,17.92,.56,.91,None),(19.28,29.4,.13,.927,None),
  (30.9,40.25,.062,.934,None),(41.73,52.61,.041,.939,None),
  (54,65,.038,.945,'Ball'),(66.41,76.61,.057,.927,None),
  (77.94,87.48,.052,.933,'Tip'),(88.87,95.12,.043,.89,None),
]


def pad(g,k,side,j,inside):
  sign=-1 if inside else 1
  start,end,inset,rim,mark=BLOCKS[k]
  if k in (3,4) and inside:
    return
  if k==0 or k>9:
    bias=-1
  else:
    bias=1
  def block(u,t):
    # Swept channels stay open as the forefoot rolls.
    s=(.5-.5*power(cos(t),.39))
    q=.5+.5*power(sin(t),.51)
    curved=(.5-q)*abs(.5-q)*.23
    round_corner=(ease(.15,0,u)+ease(.85,1,u))*.06
    ratio=mix(round_corner,1-round_corner,q)
    reach=mix(inset,rim,ratio)
    d=mix(start,end,u)+bias*3.33*(curved-.29*q)
    if k==0:
      d+=1.19*ease(.28,0,u)
    x,w,_,_=PROFILE(d)
    z=reach*sign
    x=j*(x+z*w)
    y=floor_y(d,z)-2.94*(1-s)-.7*(ease(.17,0,u)+ease(.86,1,u))
    return x,y,d
  rows=[[block(u,i*pi/14) for i in range(28)] for u in along(8)]
  face='Medial' if inside else 'Lateral'
  ob=surface(g,'Traction.%02d.'%k+face+side,rows,pigment('#02B7C2','#057B8B'),
             True,True,flip=j*sign<0,zone='shoe',side=side,rubber=True)
  if mark:
    ob['contact']=mark+face+side
    ob['soleIndex']=4*28+14


def outsole_base():
  for side,j in SIDE.items():
    g=part(('03F03' if j>0 else '03F04')+' Tread '+side)
    outsole(g,side,j)


def rubber():
  for side,j in SIDE.items():
    g=part(('03F05' if j>0 else '03F06')+' Rubber '+side)
    for k in range(len(BLOCKS)):
      for inside in (True,False):
        pad(g,k,side,j,inside)


def shank():
  # Foamed recess through the inside of the arch. The first and final
  # rows continue into the grooves between individual traction pads.
  fn=Curve([
    (-35,-.019,.011),(-28,-.147,.132),(-18,-.21,.251),(-12,-.18,.289),
    (-8,-.474,.312),(1,-.85,.392),(10,-.891,.33),(16,-.695,.194),
    (19,-.177,.077),(28,-.039,.051),(40,-.007,.014)])
  for side,j in SIDE.items():
    g=part(('03F07' if j>0 else '03F08')+' Channel '+side)
    rows=[]
    for v in along(28):
      d=mix(-35,40,v)
      x,w,*_=PROFILE(d)
      a,b=fn(d)
      rows.append([(j*(x+q*w),floor_y(d,q)-.98,d) for q in (mix(a,b,t) for t in along(14))])
    surface(g,'Relief.'+side,rows,pigment('#EDF4FB','#A9C7D9'),
            flip=j>0,zone='shoe',side=side,rubber=True)


def foam_point(d,t,j,trim=0):
  x,w,low,high=PROFILE(d)
  a=power(sin(t),.689)
  b=power(cos(t),.74)
  band=exp(-((b-.03)/.14)**2)
  width=w+.78*band+trim
  y=mix(high,low,.5-.5*b)
  # A wave on the heel cup, rising to the instep.
  y+=abs(a)**3*(2.03*sin(.083*d-.2)+1.48*ease(-47,-18,d))
  return j*(x+a*width),y,d


def foam():
  for side,j in SIDE.items():
    g=part(('03F09' if j>0 else '03F10')+' Foam '+side)
    rows=[[foam_point(mix(-57.1,96.64,d),t*pi/34,j) for t in range(68)] for d in along(86)]
    ob=surface(g,'White foam.'+side,rows,pigment('#FDFEFF','#CED4E6'),
               True,True,flip=j<0,zone='shoe',side=side)
    outline(g,ob,.62,'#324269')
    for h in (-1,1):
      rows=[]
      for v in along(62):
        d=mix(-55,94,v)
        a=1.263+.156*sin(.095*d-.3)
        w=.16*(sin(v*pi)**.49+.02)
        rows.append([foam_point(d,h*(a+w*t),j,1.12) for t in along(5)])
      surface(g,'Scallop.'+side+str(h),rows,pigment('#E8E6F5','#A9B5CE'),
              flip=h*j<0,zone='shoe',side=side)


def guards():
  # Rubber wraps over the foot tip. These visible parts are included in the
  # swept surface for stair faces as well as the horizontal ground.
  for side,j in SIDE.items():
    g=part(('03F11' if j>0 else '03F12')+' Guard '+side)
    for front in [True,False]:
      outline_curve=Curve([
        (0,6.07,959.58,97.14),(.17,8.69,961.81,97.94),(.32,10.14,967.3,97.65),
        (.5,14.56,974.05,95.81),(.72,19.11,978.21,92.19),
        (.92,23.17,981.29,84), (1,26.32,982.7,79)
      ] if front else [
        (0,6.54,974.16,-56.65),(.29,12,974.91,-56.45),(.6,18.3,977.83,-54.74),
        (1,24.35,982.81,-45.72)
      ])
      rows=[]
      for v in along(24):
        w,y,d=outline_curve(v)
        cx=PROFILE(d)[0]
        row=[]
        for u in along(24):
          s=u*2-1
          inset=s*s*((.42+4.86*v) if front else (.61+v*4.34))
          row.append((j*(cx+s*w),y+.27*abs(s),d+(-1 if front else 1)*inset))
        rows.append(row)
      name=('Toe shield.' if front else 'Heel shield.')+side
      surface(g,name,rows,pigment('#02AFC0','#037C92'),flip=(j<0)==front,
              zone='shoe',side=side,rubber=True)
