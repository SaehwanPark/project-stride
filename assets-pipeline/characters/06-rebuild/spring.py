"""Sora's shin, kneecap and thigh share one continuous surface."""
from math import sin,cos
from tracing import TAU,Rows,unit,weave,mix,ramp,border,span,BOTH
from colours import dye,colour,gradient
from melon import DERMIS,TAN,INK
from plumb import bell,roundel

# Medial, lateral, front and rear contours. The knee turns just outside the hip.
LEG=Rows([
  (435.5,7.,94.1,60.2,-45.7),(456.87,5.31,102.34,65.37,-45.31),
  (472.43,5.77,104.1,64.23,-45.31),(488.6,6.93,105.18,64.21,-46.23),
  (507.5,11.64,104.42,60.76,-43.17),(532.46,20.54,100.41,54.23,-35.81),
  (552.61,30.17,96.07,44.59,-29.47),(567.6,35.73,95.08,37.74,-26.33),
  (581.27,38.16,96.68,36.04,-26.94),(596.7,43.29,99.83,32.19,-31.91),
  (611.49,50.04,108.27,26.7,-39.87),(626.74,53.88,113.49,23.81,-46.39),
  (642.48,52.54,119.46,23.93,-51.49),(655.6,51.52,121.57,23.63,-52.67),
  (672.54,53.13,121.74,22.23,-51.23),(686.8,57.54,120.76,20.77,-48.32),
  (702.41,65.19,118.27,19.47,-43.92),(724.56,74.34,115.68,17.18,-35.76),
  (751.44,80.29,112.73,15.95,-29.25),(774.56,83.32,112.04,16.81,-24.73),
  (793.21,81.74,113.92,17.69,-23.6),(808.4,82.29,114.84,20.39,-24.11),
  (819.51,83.19,116.48,24.57,-23.52)])


def limb(j,a,y):
  inside,outside,lead,trail=LEG(y)
  mid=(inside+outside)*.5
  x,_,z=roundel(a,(outside-inside)*.5,lead,trail,y,mid)
  s,q=sin(a),cos(a)
  if q>=0:
    teardrop=bell(s+.57,.32)*bell(y-548.32,24.86)
    vastus=bell(s-.49,.33)*bell(y-503.28,42.6)
    patella=bell(s+.08,.61)*bell(y-576.95,16.03)
    shin=bell(s+.31,.22)*bell(y-648.76,64.4)
    z+=q*(3.53*teardrop+1.61*vastus+3.09*patella+1.23*shin)
    z-=q*(2.08*bell(s-.56,.21)*bell(y-562,15.07)+.59*bell(y-595.,7.16))
  else:
    hollow=bell(s,.5)*bell(y-581.62,17.)
    broad=bell(s+.42,.36)*bell(y-658.39,32.52)
    narrow=bell(s-.27,.43)*bell(y-640.28,28.56)
    z+=q*(1.86*broad+1.76*narrow-3.91*hollow)
  # Tuck the top edge under the binding, flush with the bare thigh below it.
  tuck=1-.034*ramp(502.,472.,y)
  return j*mix(mid,x,tuck),y,mix((lead+trail)*.5,z,tuck)


def lower():
  c=unit('Y Legs')
  for k,j in BOTH:
    rows=[]
    glints=[]
    for t in span(128):
      y=mix(435.5,819.51,t)
      row=[]
      for a in span(68,True):
        v=TAU*a
        s,q=sin(v),cos(v)
        row.append(limb(j,v,y))
        streak=bell(y-656,28.6)*bell(s-.22,.068)*ramp(.6,.89,q)
        stripe=bell(y-627.,19.4)*bell(s-.69,.16)*ramp(.31,.78,-q)
        cap=bell(y-573.,11.54)*bell(s+.11,.27)*ramp(.48,.86,q)
        day=mix(colour('#F9AC74'),colour('#FFD9A8'),.14+.54*streak+.31*stripe+.16*cap)
        shade=mix(colour('#D68355'),colour('#EE985E'),.53+.23*q)
        glints.append((day,shade))
      rows.append(row)
    leg=weave(c,'Leg '+k,rows,dye(DERMIS,TAN,'ramp'),flip=j<0,circ=True,leg=k)
    gradient(leg,glints)
    border(c,leg,.738,INK)
