"""06. Closed strokes fitted to the different curvatures of chest and back."""
from math import sin,cos,asin,copysign,pi
from tracing import TAU,Rows,unit,weave,span,mix,ramp,border
from colours import dye
from raglan import RIB,cloth,DARK

# The outside of the stem passes the bowl on the left before turning up.
SIX=Rows([(0,9.37,-11.36,4.83),(.09,9.07,-15.34,4.95),
          (.21,6.81,-17.93,5.04),(.39,.17,-18.84,4.81),
          (.61,-6.03,-17.02,4.84),(.754,-9.12,-11.86,5.33),
          (1,-9.34,10.48,5.52)])


def patch(face,x,y):
  off,top,ratio,slant=(-.04,223.61,.981,.137) if face else (0.,229.31,1.172,.0)
  v=y*ratio+top
  lateral=x*ratio+off-y*slant
  a=asin(lateral/(RIB(v)[0]+1.23))
  return cloth(a if face else pi+a,v,.69)


def signed(a):
  return copysign(abs(a)**.676,a)


def loop(c,name,face,x,y,w,h,space):
  rows=[]
  for t in span(6):
    row=[]
    for s in span(68,True):
      a=s*TAU
      u=mix(w,w-space,t)*signed(sin(a))
      v=mix(h,h-space,t)*signed(cos(a))
      row.append(patch(face,x+u,y+v))
    rows.append(row)
  weave(c,name,rows,dye('#205036','#133E26'),circ=True,face=(0,0,1 if face else -1))


def number(front):
  key='Front' if front else 'Back'
  c=unit(('AO' if front else 'AP')+' '+key+' number')
  loop(c,'Zero '+key,front,-16.,0.,14.14,23.4,9.46)
  loop(c,'Six '+key,front,16.24,8.41,14.24,14.91,9.21)
  path=SIX.at(53)
  rows=[]
  for i,(x,y,w) in enumerate(path):
    x0,y0,_=path[max(0,i-1)]
    x1,y1,_=path[min(53,i+1)]
    dx,dy=x1-x0,y1-y0
    length=(dx*dx+dy*dy)**.5
    rows.append([patch(front,16.24+x+t*w*dy/length,y-t*w*dx/length)
                for t in (-1.,-.51,0.,.51,1.)])
  weave(c,'Stem '+key,rows,dye('#205036','#133E26'),face=(0,0,1 if front else -1))
