"""08M and N. The back of the outer shell rises over the darker cut underneath."""
from math import pi,sin,cos
from grid08 import Rail,group,BOTH,mix,gate,steps,fabric
from tint08 import cell
from bob08 import bell
from silk08 import panel,crest,stripe

HEM=Rail((1.47,138.),(1.74,133.76),(2.1,126.),(2.41,115.6),(2.736,108.18),(pi,104.4))
BACK=[1.596,1.846,2.068,2.341,2.666,2.969,pi]


def geometry(a,b,index,j):
  def comp(r):
    return mix(a-.011,b+.011,r)

  def height(r):
    end=HEM(min(pi,comp(r)))[0]
    return end+1.43*sin(pi*r)+(.35 if index%2 else -.18)

  def at(r,t,offset):
    angle=comp(r)
    upper=gate(t,93.,14.)
    parting=.14*sin(1.76*(pi-angle))*upper
    roll=gate(t,height(r)-22.,height(r))
    curl=gate(t,height(r)-7.,height(r))
    tilt=angle+parting-.053*sin(pi-angle)*roll
    convex=crest(r,t)
    gap=convex+offset-(4.16+2.6*sin(angle))*curl
    p,y,f=bell(j*tilt,t,gap)
    return p,y,f

  return comp,height,at


def fall():
  for k,j in BOTH:
    c=group('M'+k,'Curtain '+k)
    for index,(start,stop) in enumerate(zip(BACK,BACK[1:])):
      a,height,at=geometry(start,stop,index,j)
      name='Cut '+k+str(index)
      panel(c,name,j,index,height,at,row08='rear',side08=k)
      # Follow the last few millimetres back towards the dark undercut.
      tuck=[]
      for v in steps(5):
        edge=[]
        for u in steps(15):
          x,t,d=at(u,height(u),-5.74*v)
          edge.append((x,t+1.72*sin(pi*v)-3.37*v,d))
        tuck.append(edge)
      fabric(c,name+' Fold',tuck,cell('#5A1029','#330D1C'),inside=j<0,row08='rear',side08=k)


def light():
  c=group('N','Back gloss')
  for k,j in BOTH:
    for i,(start,stop) in enumerate(zip(BACK,BACK[1:])):
      a,h,at=geometry(start,stop,i,j)
      stripe(c,'Back '+k+str(i),j,i,a,at,(1.47,1.76,1.55,1.39,.91,.41)[i],row08='rear',side08=k)
