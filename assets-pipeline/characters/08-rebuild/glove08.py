"""G1. Aki's short wrist binding, tilted toward the thumb."""
from math import sin,cos,tau,pi
from grid08 import group,steps,spot,gate,mix,fabric,lining,BOTH
from tint08 import cell
from elbow08 import outline
import palm08,tips08


def wrist(a,v,ease=.0):
  t=mix(456.91,472.21,v)-1.64*sin(a)-1.23*cos(a)
  x,d=outline(a,t,2.4+.673*spot(v-.17,.094)+.43*spot(v-.81,.078)+ease)
  return x,t,d


def draw():
  for k,j in BOTH:
    c=group('G1'+k,'Compression '+k)
    ring=[]
    for v in steps(16):
      row=[]
      for u in steps(48,False):
        x,t,d=wrist(tau*u,v)
        row.append((j*x,t,d))
      ring.append(row)
    sleeve=fabric(c,'Wrist band '+k,ring,cell('#F22C73','#A2174D'),
                  loop=True,inside=j<0,side08=k)
    lining(c,sleeve,.83)
    for i,f in enumerate([.169,.836]):
      lines=[]
      for v in [f,f+.044]:
        edge=[]
        for u in steps(48,False):
          x,t,d=wrist(tau*u,v,.33)
          edge.append((j*x,t,d))
        lines.append(edge)
      fabric(c,'Cuff seam '+k+str(i),lines,cell('#BE1850','#7C153C'),
             loop=True,inside=j<0,side08=k)


def back():
  for k,j in BOTH:
    c=group('G2'+k,'Woven glove '+k)
    palm08.cast(c,j,k,'Dorsum',cell('#F82C78','#A90D47'),1.21)


def fingers():
  for k,j in BOTH:
    c=group('G3'+k,'Full fingers '+k)
    for name in tips08.FINGERS:
      cover=tips08.carve(c,j,k,name,cell('#FB2A75','#AA1449'),.666)
      cover.data.materials.append(cell('#62203B','#381328'))
      count=19
      for face in cover.data.polygons:
        a=((face.index%count)+.5)/count*tau
        if sin(a-(3.*pi/2. if name=='Thumb' else .0))<-.18:
          face.material_index=1


def palms():
  for k,j in BOTH:
    c=group('G4'+k,'Padded palm '+k)
    panel=[]
    for v in steps(30):
      line=[]
      for u in steps(36):
        y=mix(470.9,521.84,v)
        thumb=.59*spot(y-487.,13.24)
        x,t,d=palm08.palm(mix(pi+.296,tau-.369-thumb,u),y,1.69)
        line.append((x*j,t,d))
      panel.append(line)
    fabric(c,'Grip pad '+k,panel,cell('#642140','#43112B'),inside=j<0,side08=k)


def pads():
  for k,j in BOTH:
    c=group('G5'+k,'Sealed pads '+k)
    for i,(center,angle,h,w) in enumerate([(483.5,4.08,8.91,.659),(489.7,5.07,14.3,.404),
                                           (507.96,4.72,7.65,1.02)]):
      surface=[]
      for v in steps(15):
        line=[]
        for u in steps(34,False):
          r=.007+.993*v
          a=angle+w*r*cos(tau*u)
          y=center+r*h*sin(tau*u)+1.41*cos(tau*u)*r
          x,t,d=palm08.palm(a,y,1.81+1.21*(1.-v**2))
          line.append((x*j,t,d))
        surface.append(line)
      patch=fabric(c,'Padding '+k+str(i),surface,cell('#70203D','#521532'),
                   loop=True,aim=(-j,.0,.0),side08=k)
      lining(c,patch,.341)
