"""The corners lead the upper edge. Move the jaw and every painted layer together."""
from dataclasses import dataclass
from math import sin,pi
from tracing import span,weave,unit,brush,mix,BOTH,ramp,border
from melon import surface
from colours import dye


@dataclass(frozen=True)
class Line:
  radius: float=10.14
  centre: float=116.94
  curve: float=.24
  gap: float=.0
  upper: float=0.
  lower: float=0.
  tongue: float=0.
  jaw: float=0.
  lean: float=0.
  taper: float=1.


SMILE=Line(14.93,114.34,1.43,7.99,.51,.421,0.,.51,.21,.74)


def ends(m,t):
  u=2*t-1.
  lip=m.centre-m.curve*abs(u)**2+m.lean*u
  window=max(.0004,1-abs(u)**2.1)**m.taper
  return u*m.radius,lip,m.gap*window+.007


def cell(m,c,label,inking,x_start,x_end,y_func,relief,levels=6,steps=52):
  sheet=[]
  for t in span(steps):
    u=mix(x_start,x_end,t)
    x,lip,gap=ends(m,u)
    top,bottom=y_func(t,lip,gap)
    sheet.append([surface(x,mix(top,bottom,v),relief,m.jaw) for v in span(levels)])
  return weave(c,label,sheet,inking,face=(0,0,1))


def cavity(m):
  c=unit('J Mouth')
  def opening(t,y,d):
    width=.08+.51*ramp(.13,3.1,m.gap)
    return y-width*.49,y+d+width*.36
  roof=cell(m,c,'Roof',dye('#44191B'),0,1,opening,.172,10)
  # A far-side contour is visible only where the opposing lip turns away.
  border(c,roof,.91,'#4E2119')
  def floor(t,y,d):
    bottom=y+.974*d
    warm=m.tongue*max(.0001,sin(t*pi))**.64
    return bottom-d*warm,bottom
  cell(m,c,'Tongue',dye('#F18372'),.064,.936,floor,.309)
  def edge(t,y,d):
    # The fine central line holds when the dark interior closes.
    w=.286+.137*abs(2*t-1)**2
    return y-w,y+w
  cell(m,c,'Upper line',dye('#3A1916'),0,1,edge,.56,2)
  def under(t,y,d):
    w=.077+.16*ramp(.28,4.,m.gap)
    return y+d-w,y+d+w
  cell(m,c,'Lower line',dye('#632724'),0,1,under,.55,2)
  for k,j in BOTH:
    _,h,_=ends(m,(j+1)/2)
    flick=m.curve*.31
    brush(c,'Dimple '+k,[(0,m.radius-.8,h+.49,.196),(.35,m.radius,h,.462),
        (1,m.radius+.21,h-.71-flick,.033)],
        lambda x,y:surface(x*j,y,.59,m.jaw),dye('#5A2017'),9)


def teeth(m):
  c=unit('K Enamel')
  for up,ratio in [(True,m.upper),(False,m.lower)]:
    side=.04 if up else .065
    def rows(t,y,h):
      seam=.025*h
      enamel=h*ratio*ramp(0,.068,min(t,1-t))**.5
      if up:
        return y+seam,y+seam+enamel
      return y+h-seam-enamel,y+h-seam
    ob=cell(m,c,'Top' if up else 'Bottom',[dye('#FAFAFC'),dye('#D8D9DF'),dye('#F1F1F6')],
            side,1-side,rows,.388 if up else .436,levels=8)
    for f in ob.data.polygons:
      i,j=divmod(f.index,8)
      if i<=3 or i>=48:
        f.material_index=1
      elif (j==0 and up) or (j>=5 and not up):
        f.material_index=2
