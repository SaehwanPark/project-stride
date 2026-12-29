"""Transition from the single waist opening to two separate leg openings."""
from math import cos,sin,pi
from tracing import BOTH,Rows,TAU,unit,weave,mix,ramp,span,border
from colours import dye
from plumb import bell

# Lateral edge, forward and rear limits, inside gap after the seam.
BOWL=Rows([(301,44.41,62.56,-17.46,0),(316.8,46.18,60.41,-19.6,0),
           (334.7,58.52,60.58,-26.65,0),(350.01,67.96,61.79,-42.33,0),
           (371.45,78.86,61.24,-59.06,0),(386.7,84.23,59.68,-64.31,0),
           (401.89,91.28,58.48,-66.24,0),(421.7,97.41,62.91,-60.67,0),
           (432.71,100.14,65.21,-53.76,0),(441.12,102.13,66.66,-47.84,1.61),
           (456.41,104.25,67.31,-47.12,3.53),(473.41,105.34,65.62,-46.42,3.9),
           (486.04,105.87,64.7,-46.97,5.11)])


def line(j,t,y,extra=0.):
  outer,fore,hind,gap=BOWL(y)
  inner=max(0,gap-extra*.54)
  v=pi*t
  q=cos(v)
  z=(fore+hind)*.5
  r=(fore-hind)*.5+extra
  # Before the fork the two inner edges climb along the front and back seams.
  # At the saddle both reach z together. Lower down each side forms a cylinder.
  curl=ramp(372 if t<.5 else 341,439.,y)
  v=(t-.5)*pi*(1+curl)
  bend=sin(curl*pi*.5)
  x=inner+(outer+extra-inner)*(cos(v)+bend)/(1+bend)
  z-=r*sin(v)
  if q<0:
    z+=bell(x,6.03)*bell(y-392,36.2)*4.7
  return j*x,y,z


def cut():
  c=unit('X Fork')
  for key,j in BOTH:
    rows=[[line(j,t,y) for t in span(64)] for y in range(302,485,2)]
    shell=weave(c,'Base shorts '+key,rows,dye('#686E7C','#384353'),flip=j<0,pattern=True)
    border(c,shell,.64,'#21343D')
