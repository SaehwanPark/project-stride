"""The corners stay on the cheek while the jaw draws down and a little back."""
from dataclasses import dataclass
from mountain import part,sweep,lerp,ease,shade,net
from peach import onface
from midsun import tone,hues,paint


@dataclass(frozen=True)
class Speech:
  width:float=7.43
  level:float=126.42
  curve:float=-.38
  gap:float=.021
  jaw:float=0.
  enamel:float=0.
  depth:float=.0
  uneven:float=.0


def line(s,t):
  room=max(.00001,1.-t*t)
  y=s.level-s.curve*t*t+s.uneven*t
  top=y-s.gap*(.34+.09*s.depth)*room**.532
  floor=y+s.gap*.66*room**.714
  return top,floor


def lip(s,t,h,z):
  a,b=line(s,t)
  return onface(t*s.width,lerp(a,b,h),z,s.jaw)


def shape(s):
  group=part('I','Smile')
  closed=1.-ease(s.gap,.08,2.1)
  for which in (0,1):
    rows=[]
    for band in [-.5,0.,.5]:
      path=[]
      for r in sweep(55):
        t=(2.*r-1.)*.99996
        light=1.-.61*closed*shade(t,.183)
        w=light*(.46+.71*ease(abs(t),1.,.789))
        y=line(s,t)[which]+w*band
        path.append(onface(s.width*t,y,.59,s.jaw))
      rows.append(path)
    net(group,'Bow '+str(which),rows,paint('#59271B'))
  rows=[]
  pigment=[]
  for h in sweep(23):
    path=[]
    for r in sweep(51):
      t=(2.*r-1.)*.99995
      path.append(lip(s,t,h,.44))
      fade=ease(h,.0,.47)
      pink=lerp(tone('#81302A'),tone('#AB4635'),fade)
      tongue=ease(h,.463+.34*t*t,.524+.34*t*t)
      bright=lerp(pink,tone('#F28C70'),tongue)
      pigment.append((bright,.91*bright))
    rows.append(path)
  inside=net(group,'Breath',rows,paint('#8B3426','#611C14','wash'))
  hues(inside,pigment)


def teeth(s):
  group=part('J','Pearl')
  for h in (0,1):
    rows=[]
    for step in sweep(6):
      path=[]
      for x in sweep(38):
        t=1.91*(x-.5)
        thick=s.enamel*step*(1.-.83*t*t)
        q=thick if h==0 else 1.-.34*thick
        path.append(lip(s,t,q,.552))
      rows.append(path)
    net(group,'Pearl '+str(h),rows,paint('#FFF6DF','#F2CDA7'),reverse=h==1)
