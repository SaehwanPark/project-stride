"""Visible cupped ear between the mint lock and braided spiral."""
from math import sin,cos
from tracing import unit,span,weave,brush,TAU,BOTH,Rows,border
from colours import dye
from melon import DERMIS,INK

RELIEF=Rows([(0,1.57),(.38,1.69),(.59,2.43),(.79,3.67),(.9,3.32),(1,1.16)])


def cups():
  c=unit('B Pinna')
  for k,j in BOTH:
    def on(u,v,raise_=0):
      radius=(u*u+v*v)**.5
      h=RELIEF(radius)[0]+raise_
      return (j*(44.76+5.29*u-1.15*v+.51*h),86.92+10.66*v,1.26-9.02*u+2.3*v+.89*h)
    for direction in [1,-1]:
      grid=[]
      for s in span(23):
        r=.002+.998*s
        grid.append([on(r*cos(TAU*t),r*sin(TAU*t),0 if direction==1 else
                      -6.1*(1-r*r)**.68) for t in span(46,True)])
      outer=direction==1
      ob=weave(c,('Shell ' if outer else 'Lobe ')+k,grid,
               dye(DERMIS,'#D77C50') if outer else dye('#D88558'),circ=True,
               face=(j*direction,0,direction))
      border(c,ob,.45,INK)
    def fold(title,nodes,base,tip):
      pts=[(i,*pt) for i,pt in enumerate(nodes)]
      brush(c,title+' '+k,pts,lambda x,y:on(x,y,tip),dye(base),facing=(j,0,1))
    fold('Bowl',[(-.38,.33,.003),(-.16,-.16,.26),(.22,-.18,.38),
         (.24,.08,.32),(-.21,.64,.01)],'#E39061',.15)
    fold('Rim',[(-.53,-.09,.003),(-.31,-.34,.039),(.11,-.56,.057),
         (.44,-.48,.05),(.58,-.21,.008)],'#733020',.38)
    fold('Turn',[(.36,-.11,.003),(.22,.12,.044),(-.13,.24,.049),
         (-.11,.44,.032),(-.23,.61,.002)],'#AA5032',.41)
