"""Layer the padded tongue, facing, eyelets and four crossovers and the lower keeper."""
from math import asin,cos,sin,pi
from tracing import TAU,mix,span,BOTH,unit,border,weave,ramp
from colours import dye
from last import SOLE,SLATE,PAPER
from instep import shell


def under(j,x,z,d):
  mid,r,*_=SOLE(z)
  angle=asin(max(-.99,min(.99,x/(r-.91))))
  p,y,_=shell(j,angle,z)
  return p,y-d,z


def surface(j,u,z,lift):
  w=mix(11.75,10.52,ramp(38.,61.,z))
  rise=6.23*ramp(39.,23.2,z)*(1.-.71*u*u)
  return under(j,w*u,z,lift+rise)


def tongue():
  c=unit('BE Tongue')
  for k,j in BOTH:
    flap=[]
    for t in span(42):
      row=[]
      for u in span(24):
        q=u*2.-1.
        z=mix(23.34+4.93*q*q,73.73-3.61*q*q,t)
        row.append(surface(j,1.03*q,z,1.79-.49*q*q))
      flap.append(row)
    tab=weave(c,'Tongue '+k,flap,[dye(*PAPER),dye('#CCD0D1','#A2ADAD')],
              index=lambda i,h:int(i<2 or h==0 or h==23),flip=j<0,shoe=k)
    border(c,tab,.37,SLATE)


def hooks():
  c=unit('BF Lacing')
  for k,j in BOTH:
    for sign in (-1,1):
      rows=[]
      for t in span(46):
        row=[]
        for s in span(10):
          z=mix(23.93+3.51*s,75.02-1.64*s,t)
          u=sign*(.861+.576*s+.053*cos(t*TAU*3.74))
          row.append(surface(j,u,z,2.62-.86*s))
        rows.append(row)
      strip=weave(c,'Facing '+str(sign)+' '+k,rows,[dye('#FAFAFA','#DADADA'),
                  dye('#BBBBBC','#969B9C')],index=lambda i,h:int(h in (0,9) or i==45),
                  flip=j*sign<0,shoe=k)
      border(c,strip,.31,'#8E9294')
      for i,z in enumerate(STEPS):
        ring=[]
        for radius in (2.16,1.8,1.58,.46,.01):
          ring.append([surface(j,sign*1.077+radius*sin(TAU*s)/11.,z+radius*cos(TAU*s),3.06)
                       for s in span(16,True)])
        weave(c,'Eyelet '+str(sign)+' '+str(i)+' '+k,ring,
              [dye('#A9B2B6','#969C9F'),dye('#5B6A70')],face=(0,-1,0),circ=True,shoe=k,
              index=lambda i,h:int(i>=2))


STEPS=[29.81,39.04,48.79,58.89,69.4]


def ties():
  c=unit('BG Laces')
  for k,j in BOTH:
    for first in (-1,1):
      for i,(z0,z1) in enumerate(zip(STEPS,STEPS[1:])):
        thread=[]
        for u in span(31):
          sign=first*(-1)**i
          a=sign*(1.-2.*u)
          z=mix(z0,z1,u)
          lift=3.54+(3.24 if sign>0 else 1.67)*sin(pi*u)
          row=[]
          for s in span(6):
            v=2*s-1.
            row.append(surface(j,1.09*a,z+v*1.51,lift+.49*(1.-v*v)))
          thread.append(row)
        lace=weave(c,f'Tie {first} {i} {k}',thread,[dye('#FEFFFC','#D1D4D2'),dye('#ABB2B2')],
                   index=lambda i,h:int(h==0 or h==5),face=(0,-1,0),shoe=k)
        border(c,lace,.283,'#626A6F')
    thread=[]
    for t in span(32):
      thread.append([surface(j,1.091*(2*t-1.),69.94+(s-.5)*3.32,
                             3.47+1.3*sin(pi*t)+.54*sin(pi*s)) for s in span(6)])
    lace=weave(c,'Keeper '+k,thread,[dye('#FAFDFA','#DEDCD8'),dye('#9DA5A5')],
               index=lambda i,h:int(h in (0,5)),face=(0,-1,0),shoe=k)
    border(c,lace,.32,'#646C6F')
