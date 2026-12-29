"""A warm mark across the tip, and an individual scatter below both eyes."""
from math import sin,cos,pi
from tracing import unit,brush,span,weave
from colours import dye
from melon import surface


def bridge():
  c=unit('H Breeze')
  def stroke(label,control,colour,offset):
    brush(c,label,control,lambda x,y:surface(x,y,offset),dye(colour),21)
  stroke('Tip',[(0,.08,97.22,.025),(.49,-.397,100.26,.788),
                   (1,.28,103.31,.018)],'#EEA16B',.224)
  stroke('Line',[(0,.43,97.26,.013),(.63,.21,100.86,.239),
                    (1,.62,103.43,.015)],'#8B4327',.423)
  stroke('Light',[(0,1.9,98.81,.017),(.44,1.95,99.82,.374),
                   (1,2.04,100.6,.016)],'#FFE1B9',.28)
  stroke('Notch',[(0,2.91,102.68,.01),(.43,3.71,102.24,.169),
                   (1,4.79,102.14,.01)],'#AE562D',.27)


# Each freckle is registered once to the bridge and the plane of the cheek.
SUN=[
  (-32.72,94.74,.702),(-29.52,96.98,.482),(-29.76,99.07,.63),
  (-26.64,100.63,.49),(-23.92,97.34,.71),(-20.41,100.18,.593),(-17.61,97.23,.46),
  (-5.32,96.34,.68),(-2.92,94.91,.51),(-.831,96.06,.469),(2.71,94.61,.602),
  (15.62,96.63,.61),(19.56,99.29,.783),(22.76,97.29,.496),(25.13,100.79,.53),
  (27.44,98.81,.71),(30.56,96.88,.409),(32.36,94.86,.623)]


def freckles():
  c=unit('I Sun spots')
  for i,(cx,cy,r) in enumerate(SUN):
    grid=[]
    for t in span(10):
      q=(t-.5)*pi*.998
      dx=sin(q)*r
      grid.append([surface(cx+dx,cy+.93*r*a*cos(q)+.218*dx,.153) for a in [-1,0,1]])
    weave(c,'Sun '+str(i+1),grid,dye(['#BE6437','#CE733D','#D47E43'][i%3]),face=(0,0,1))
