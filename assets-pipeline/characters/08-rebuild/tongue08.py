"""D11. The short tongue is padded between the two eye stays."""
from math import tau,sin,cos,pi
from grid08 import BOTH,Rail,gate,steps,group,fabric,mix,lining,spot
from tint08 import cell
from cushion08 import FORM
from vamp08 import VAMP


def tongue(v,u):
  x=2.*u-1.
  d=mix(29.63,81.49,v)-2.21*x*x*gate(v,1.,.74)
  s=FORM(d)[0]
  w=11.45+3.57*gate(v,.29,.0)+2.68*gate(v,.31,.97)-2.74*x*x*gate(v,.13,.0)
  y=VAMP(d)[0]-2.34*gate(d,82.,75.)-11.22*gate(d,44.,29.)
  crown=2.93*x*x+1.04*x**6
  return s+w*x,y+crown,d


def draw():
  for k,j in BOTH:
    c=group('D11'+k,'Throat '+k)
    for layer,sign in [('Tongue',1),('Tongue back',-1)]:
      surface=[]
      for v in steps(44):
        line=[]
        for u in steps(32):
          x,y,d=tongue(v,u)
          line.append((x*j,y,d-(3.57 if sign<0 else .0)))
        surface.append(line)
      cloth=fabric(c,layer+' '+k,surface,cell('#FFF4F4','#D9B4BE'),inside=j*sign<0,shoe=k)
      lining(c,cloth,.64,'#922643')
    rim=[]
    for v in steps(10):
      line=[]
      for u in steps(32):
        x,t,d=tongue(.0,u)
        line.append((x*j,t-.96*sin(pi*v),d-3.57*(1.-v)))
      rim.append(line)
    fabric(c,'Rim '+k,rim,cell('#FFC8D4','#DA8E9D'),inside=j<0,shoe=k)

    for side,s in [('Inner',.0),('Outer',1.)]:
      edge=[]
      for v in steps(33):
        x,t,d=tongue(v,s)
        edge.append([(j*x,t,d),(j*x,t,d-3.57)])
      fabric(c,'Tongue '+side+k,edge,cell('#FFE6EA','#C192A0'),aim=(j*(2.*s-1.),0.,0.),shoe=k)
