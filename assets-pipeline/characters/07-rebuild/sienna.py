"""Swept locks with a slender, forked orange reflection along each chosen ridge."""
from math import sin,cos
from mathutils import Vector
from mountain import Stroke,net,trace,FULL,shade,sweep,ease,lerp
from midsun import hues,paint,tone
from grove import BARK,EARTH,BEAN,SUN

COCOA=tone('#552818')
CITRUS=tone('#FF8B38')
CIDER=tone('#CB5723')


def axes(line,t,out):
  center=Vector(line(t)[:3])
  fall=Vector(line(t+.006)[:3])-Vector(line(t-.006)[:3])
  face=Vector(out(t) if callable(out) else out)
  wide=fall.cross(face).normalized()
  tip=wide.cross(fall).normalized()
  assert wide.length>.999
  return center,wide,tip


def point(line,t,a,out,dist=.0):
  root,width,depth=axes(line,t,out)
  w,r=line(t)[3:]
  return root+width*((w+dist)*sin(a))+depth*((r+dist)*cos(a))


def shiny(c,label,line,out,token,mid,span,arc,skew=0.,aim=0.):
  rows=[]
  colours=[]
  for i in sweep(9):
    row=[]
    for t in sweep(23):
      s=2.*t-1.
      bend=.37-.93*s*s-.63*shade(s+.47,.13)
      barb=.74*shade(s-.33,.112)*i+.28*shade(s+.31,.102)*(1.-i)
      time=mid+span*(skew*s+bend+(i-.5)*1.32*sin(t*3.14159)**.5+barb)
      a=aim+arc*s+.094*(time-mid)/span
      row.append(point(line,time,a,out,.211))
      paint1=lerp(CITRUS,CIDER,.78*s*s+.114*i)
      colours.append((paint1,.64*paint1))
    rows.append(row)
  flare=net(c,label+' sun',rows,paint('#EC722B','#D0581D','wash'),**token)
  hues(flare,colours)


def grain(c,label,line,out,token,side):
  # A single ink line tapers away before reaching the pointed end.
  cells=[]
  for s in sweep(31):
    t=.09+.846*s
    a=side*(.904+.183*cos(s*5.31))
    w=.037*sin(3.14159*s)**.55
    cells.append([point(line,t,a+b*w,out,.204) for b in (-1.,0.,1.)])
  net(c,label+' grain',cells,paint('#6D2B16','#4B2213'),**token)


def lock(c,label,keys,guide=(0.,0.,1.),*,colour=EARTH,glow=None,stroke=.58,
         count=27,around=16,line_side=0,**token):
  line=Stroke(*keys)
  strips=[]
  colours=[]
  day=tone(colour)
  for t in sweep(count):
    row=[]
    for s in sweep(around,True):
      a=s*FULL
      row.append(point(line,t,a,guide))
      crest=cos(a+.11*sin(t*4.1))
      ridge=.21*shade(sin(a)-.47-.09*t,.13)*max(0.,crest)
      light=ease(crest,.0,.952)*(.89+.09*shade(t-.33,.24)-ridge)
      pigment=lerp(COCOA,day,.395+.61*light)
      colours.append((pigment,pigment*.474))
    strips.append(row)
  curl=net(c,label,strips,paint(colour,BARK,'wash'),ring=True,**token)
  hues(curl,colours)
  if stroke:trace(c,curl,stroke,BEAN)
  if line_side:grain(c,label,line,guide,token,line_side)
  if glow:shiny(c,label,line,guide,token,*glow)
  return curl
