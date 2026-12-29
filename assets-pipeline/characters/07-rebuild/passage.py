"""Trail spike footprint read along the profile, heel to toe."""
from math import cos,sin,pi,copysign
from mountain import Stroke,LR,sweep,net,trace,FULL,shade,lerp,part,ease
from midsun import paint

RUBBER='#362A26'
BLACK='#211B19'
OIL='#594239'
ROCK='#6F574D'
FIRE='#FB751B'
VARNISH='#C74710'

# Distance forward, half width, orange upper lip, rubber rail, outsole bottom.
FLOOR=Stroke((-63.,.52,960.,961.,962.),(-61.,11.,955.,964.,967.),
             (-56.,21.,952.,966.,975.),(-47.,28.,952.,970.,980.),
             (-36.,30.,954.,971.,982.),(-15.,28.,959.,973.,982.),
             (0.,26.,962.,972.,979.),(15.,27.,965.,973.,981.),
             (32.,31.,967.,975.,982.),(51.,35.,967.,976.,982.),
             (68.,35.5,967.,975.,981.8),(82.,31.,964.,974.,981.),
             (92.,24.,960.,970.,976.),(99.,14.,958.,966.,970.),
             (102.,.37,961.,963.,964.))


def x_at(f):
  return 90.1+.086*(f+19.)


def cross(j,f,angle,top,bottom,width,soft=.44):
  def bend(x):
    return copysign(abs(x)**soft,x)
  return (j*(x_at(f)+width*bend(sin(angle))),
          lerp(top,bottom,.5-.5*bend(cos(angle))),f)


def road():
  c=part('AP','Outsole')
  for k,j in LR:
    rows=[]
    for t in sweep(64):
      f=lerp(-63.,102.,t)
      width,_,rail,bottom=FLOOR(f)
      rows.append([cross(j,f,FULL*s,rail-.66,bottom,width) for s in sweep(28,True)])
    rim=net(c,'Outsole '+k,rows,paint(RUBBER,BLACK),ring=True,reverse=j<0,shoe=k,rubber=True)
    trace(c,rim,.739,'#23140F')
