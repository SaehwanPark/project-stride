"""A broad, curved section of the bob with a separate, tapered catchlight."""
from math import sin,cos,pi
from grid08 import steps,gate,spot,mix,fabric,lining,Rail
from tint08 import tints,cell,rgb

WINE,ROSE,DARK,LIFT,THIN=map(rgb,['#7A1438','#931542','#471127','#BA2057','#C72D62'])


def stain(u,t,lock):
  tint=mix(WINE,ROSE,.56+.31*sin(lock*1.76))
  warm=mix(tint,DARK,.61*gate(t,74.,141.))
  at_root=gate(t,21.,11.)
  warm=mix(warm,LIFT,at_root*.48)
  border=gate(u,.11,.0)+gate(u,.91,1.)
  fine=spot(u-.133,.037)*gate(t,113.,66.)
  track=mix(warm,THIN,.48*fine)
  bright=mix(track,DARK,border*.77)
  return bright,mix(DARK,bright,.21+.29*gate(t,114.,51.))


def panel(c,name,j,index,height,at,**flags):
  surface=[]
  lit=[]
  shade=[]
  for f in steps(64):
    row=[]
    for r in steps(15):
      t=mix(9.61,height(r),f**1.61)
      row.append(at(r,t,.0))
      day,night=stain(r,t,index)
      lit.append(day)
      shade.append(night)
    surface.append(row)
  lock=fabric(c,name,surface,cell('#91103D','#4B1227','wash'),inside=j<0,**flags)
  tints(lock,lit,shade)
  lining(c,lock,.658,'#290D20')


def bend(t):
  return gate(t,10.,48.)


def crest(s,t):
  return (.179+sin(pi*s)**.694*1.83)*gate(t,9.6,29.)+.56*gate(t,51.,93.)


def stripe(c,name,j,index,a,at,fall=1.,**flags):
  # Interrupt the broad sheen at one or two small locks. Use its own edge
  # so the glint follows the fibres rather than a rectangle of vertices.
  line=Rail((.0,1.7,1.71),(.086,-.913,2.92),(.237,-2.34,3.14),
      (.392,-1.5,2.03),(.446,-2.14,1.37),(.57,-2.53,2.66),
      (.781,-2.36,2.24),(.94,-2.93,-.8),(1.,-3.19,-3.17))
  highlight=[]
  factor=(.87+.21*sin(index*1.37))*fall
  for s in steps(4):
    edge=[]
    for v in steps(30):
      x=mix(.071+.043*cos(index),.898+.049*sin(index),v)
      t=44.38+4.23*cos(a(x)*2.)+1.63*sin(3.*a(x)+.7)+1.04*sin(index*2.94+1.13*j)
      u=v if index%2 else 1.-v
      y=t+factor*mix(*line(u),s)
      edge.append(at(x+.034*(.5-s),y,.197))
    highlight.append(edge)
  tint=['#E53C71','#CB2859','#DB3366','#CA2E61'][index%4]
  fabric(c,name+' Gleam',highlight,cell(tint,'#981D49'),inside=j<0,**flags)
