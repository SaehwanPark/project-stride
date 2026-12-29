"""Cream jersey. Shoulders and hem lie on Yuzu's own S151 pattern."""
from math import sin,cos,pi
from mountain import Stroke,LR,FULL,net,trace,part,shade,ease,sweep,lerp
from ridge import form
from midsun import paint

VANILLA='#FFE8C5'
SHADE='#D19B72'
HEMMED='#8C4721'
CORD='#572D1B'
TANGELO='#FF7516'
FOLD='#CA460E'
BROWN='#6A3722'
DARK='#432018'


def cream():return paint(VANILLA,SHADE)
def orange():return paint(TANGELO,FOLD)


def cloth(t,a,d=0.):
  u,y,f=form(t,a)
  h,l=cos(a),sin(a)
  # Three folds break differently on either side of the tucked hem.
  side=abs(l)
  loose=ease(t,.02,.184)*(.65+.35*ease(t,.42,.64))
  ease_out=loose*(5.2+2.1*ease(t,.493,.733))
  ripple=(2.44*shade(t-.852+.062*l,.028)-2.7*shade(t-.881+.076*l,.016)
          +3.38*shade(t-.92+.024*l,.039)+1.9*shade(t-.672-.089*l,.038))
  ripple*=.41+.63*side
  roll=1.1*shade(t-.652+.171*l*h,.013)*side
  d+=ease_out+ripple-roll
  return u+l*d,y,f+h*d


def shell():
  c=part('AA','Vanilla')
  rows=[[cloth(.957*t,FULL*r) for r in sweep(96,True)] for t in sweep(69)]
  top=net(c,'Vanilla',rows,cream(),ring=True,shirt=True)
  trace(c,top,1.,CORD)
