"""04O–Q. Three open turns of the same hair above a single tie."""
from math import pi,cos,sin
from mathutils import Vector
from draft import Profile,fade,item,mix
from silver import weave,bell,tone

# Translation of the middle of a turn, not the painted contour.
# Height, depth, half-spread of the central loop.
HIGH=Profile(
  (0,64,-8,4),(.087,46.4,-4.8,8.4),(.197,26.43,-2.25,16.69),
  (.271,17.25,-4.83,19.63),(.38,12.51,-17.42,20.59),
  (.495,11.72,-38.04,19.76),(.594,15.61,-55.8,16.87),
  (.665,24.77,-62.51,14.61),(.723,33.36,-56.2,12.87),
  (.811,40.83,-38.07,10.62),(.905,46.25,-19.73,6.28),(1,64.55,-11,3.51))


def dye(t,u,outer):
  # Shadows sit on the inside even when the sun grazes the outer turn.
  lane=bell(u+.664,.263)+bell(u-.069,.293)+bell(u-.709,.246)
  fold=bell(u-.398,.052)+bell(u+.379,.053)
  tail=fade(.49,.815,t)
  if not outer:
    purple=mix(tone('#634672'),tone('#89639C'),lane)
    return mix(purple,tone('#563461'),fold*.59),mix(tone('#392248'),tone('#735186'),lane)
  body=mix(tone('#BA99CE'),tone('#EADBFA'),lane)
  body=mix(body,tone('#805998'),.72*fold)
  light=bell(t-.335+.025*cos(u*pi),.143)
  body=mix(body,tone('#F6ECFF'),.452*light)
  reflected=bell(t-.284+.046*u*u-.011*lane,.036)*lane
  dark=mix(tone('#563765'),tone('#A88EBE'),.42+.53*lane-.23*fold)
  glow=mix(body,tone('#FFFEFF'),reflected)
  return mix(glow,tone('#896AA4'),tail*.31),mix(dark,tone('#D1BBE3'),.46*light)


def stem(t,u,outer):
  down,front,width=HIGH(t)
  a,b,_=HIGH(t+.0007)
  c,d,_=HIGH(t-.0007)
  normal=Vector((0,b-d,c-a)).normalized()
  bulge=width*(.17*(1-u*u)-.014*cos(pi*u*3.04))
  lift=bulge+(1.15 if outer else -1.169)
  return tuple(Vector((width*u,down,front))+lift*normal)


def middle():
  weave(item('O Centre'),'Skylight',stem,dye,'#E0CEEF','#806494',
        56,29,.398,flip=True,flow='Skylight')

# Outward travel, down, back, half-width and vertical tilt of the spread.
WINGS=Profile(
  (0,3.34,63,9,2.34,.05),(.076,12.23,53.39,18.68,6.19,.126),
  (.208,28.81,43.15,44.27,13.84,.359),(.335,46.59,36.26,65.1,18.85,.616),
  (.401,53.31,38.41,72.16,19.23,.729),(.468,55.56,43.4,75.84,18.35,.735),
  (.562,53.13,54.51,73.12,16.92,.617),(.651,45.5,64.57,65.63,14.47,.452),
  (.761,34.16,70.45,51.14,10.7,.192),(.895,18.17,68.53,27.04,6.7,.21),
  (1,4.8,64.7,11.32,2.74,0))


def openTurn(j,t,u,outer):
  x,h,away,size,tilt=WINGS(t)
  a,b,c,*_=WINGS(t+.001)
  p,q,r,*_=WINGS(t-.001)
  width=Vector((.762,tilt,.65))
  around=Vector((a-p,b-q,r-c)).cross(width).normalized()
  fold=size*(.13*(1-u*u)-.015*cos(3*pi*u))+(1.21 if outer else -1.14)
  v=Vector((x,h,-away))+u*size*width+fold*around
  return (j*v.x,v.y,v.z)


def bend(k,j):
  g=item(('P' if j==1 else 'Q')+' Side '+k)
  weave(g,'Wing'+k,lambda t,u,f:openTurn(j,t,u,f),dye,'#D9BDE9','#795589',
        57,29,.363,flip=j>0,flow='Wing'+k)


def clasp():
  from draft import grid,ink,ticks,line,PAIR
  from dyes import silk
  g=item('R Tie')
  rows=[]
  for h,r,z in [(50.17,3.81,-8),(56.17,5.44,-9),(61,5.78,-9),(65.43,8.03,-9),(69.23,8.92,-9)]:
    rows.append([(r*sin(2*pi*s),h,z+1.56*r*cos(2*pi*s)) for s in ticks(36,True)])
  o=grid(g,'Knot',rows,silk('#947AA8','#5C3969'),reverse=True,join=True,caps=True)
  ink(g,o,.248,'#372338')
  for code,direction in PAIR.items():
    group=item('S'+code+' Arch')
    def path(x=0,forward=0):
      arc=[(-8.43,h,-10.27+direction*(12.83+.079*(h-57))) for h in [75.43 if direction<0 else 70.51,68,63,58]]
      arc+=[(-(8.43+x)*cos(pi*s),58.12-(9.14+x)*sin(pi*s),
             -10.27+direction*(12.85+(.63 if direction>0 else 6.03)*sin(pi*s))) for s in ticks(32)[1:-1]]
      arc+=[(-a,b,c) for a,b,c in arc[:4][::-1]]
      return [(a,b,c+direction*forward) for a,b,c in arc]
    piece=line(group,'Golden'+code,path(),2.36,silk('#FFCB4F','#BF731A'),count=16)
    ink(group,piece,.418,'#5B2E28')
    line(group,'Shimmer'+code,path(.397,2.208),.366,silk('#FFF5B4'),count=7,
         widths=[.13+.96*sin(pi*s)**.8 for s in ticks(len(path())-1)])
