"""Raspberry yoke, side pieces and the narrow light tape on all four edges."""
from math import sin,cos,pi
from grid08 import BOTH,Rail,steps,gate,spot,mix,group,fabric
from jersey08 import point
from tint08 import cell,tints,rgb

PATH=Rail(
  (168.,.576,.566,.044),(174.,.61,.626,.055),(179.,.504,.498,.047),
  (184.,.364,.402,.041),(192.,.307,.39,.036),(205.,.498,.498,.037),
  (219.,.749,.803,.042),(230.,.946,1.062,.05),(237.,1.083,1.17,.052),
  (250.,1.188,1.21,.056),(264.,1.034,1.1,.058),(282.,.80,.835,.061),
  (291.,.774,.791,.064),(317.,.781,.817,.07),(333.,.792,.843,.074),
  (349.,.853,.869,.078),(363.,.835,.827,.073),(378.,.96,.941,.079),
  (390.,.939,.986,.087),(404.,.924,.977,.085),(416.,.915,.944,.085))


# In the slope from the collar to the shoulder, match the drawn path in
# projection. A straight angular interpolation can put kinks in this short span.
LEAD=(Rail((170.,16.41),(184.,19.8),(193.,30.9),(205.,44.34),(220.,60.08),(234.,68.7)),
      Rail((168.,14.83),(174.,20.63),(190.,32.4),(204.,46.21),(220.,56.81),(235.,61.65),
           (246.,60.72),(261.,57.11),(279.,52.27),(315.,45.39),(335.,43.52)))


def band(t,front):
  u,v,h=PATH(t)
  a=u if front else v
  limit=234. if front else 331.
  if t<limit:
    lo,hi=.0,pi*.5
    for _ in range(15):
      q=mix(lo,hi,.5)
      x,y,_=arc(t,q,front,1,.618)
      if x<LEAD[0 if front else 1](y)[0]:lo=q
      else:hi=q
    a=mix(q,a,gate(t,limit-(7. if front else 18.),limit))
  return a,h


def arc(t,a,front,k,ease):
  return point(k*(a if front else pi-a),t,ease)


def draw():
  c=group('J4','Yoke')
  red=rgb('#F72B76')
  pink=rgb('#FF6493')
  dark=rgb('#AD174F')
  for k,j in BOTH:
    rows=[]
    light=[]
    shadow=[]
    for v in steps(48):
      row=[]
      t=mix(168.,246.,v)
      a,h=band(t,True)
      b,_=band(t,False)
      for u in steps(56):
        p=mix(a,pi-b,u)
        row.append(point(j*p,t,.641))
        underneath=gate(t,213.,246.)
        collar=spot(t-173.,1.24)
        h=spot(t-181.,4.25)*spot(u-.41,.293)
        dye=mix(red,pink,h*.621)
        light.append(mix(dye,dark,.67*underneath+.298*collar))
        shadow.append(mix(dark,dye,.104))
      rows.append(row)
    region=fabric(c,'Yoke '+k,rows,cell('#F42A79','#B01C53','wash'),inside=j<0,side08=k)
    tints(region,light,shadow)


def sides():
  c=group('J5','Lower inserts')
  for k,j in BOTH:
    for front,title in [(True,'Front'),(False,'Back')]:
      shape=[]
      for r in steps(50):
        row=[]
        t=mix(333.,416.,r)
        a,_=band(t,front)
        h=.051+.46*gate(r,.0,.93)+.062*spot(t-365.,12.)
        for u in steps(18):
          row.append(arc(t,a+u*h,front,j,.76+.642*gate(t,405.,406.)))
        shape.append(row)
      fabric(c,title+' godet '+k,shape,cell('#F32876','#AF1548'),inside=(j<0)==front,side08=k)


def tape():
  c=group('J6','Ivory tape')
  for k,j in BOTH:
    for front,title in [(True,'Front'),(False,'Back')]:
      shape=[]
      for r in steps(156):
        row=[]
        t=mix(168.,416.,r)
        a,h=band(t,front)
        for u in steps(7):
          ease=1.04+.632*gate(t,405.,406.)+.13*sin(pi*u)
          row.append(arc(t,a+(2.*u-1.)*h,front,j,ease))
        shape.append(row)
      fabric(c,title+' tape '+k,shape,cell('#FFF4F8','#C3A6B8'),inside=(j<0)==front,side08=k)
