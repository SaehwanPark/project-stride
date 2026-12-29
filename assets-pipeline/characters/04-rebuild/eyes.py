"""04. The open eye is a low wedge whose outer angle reaches toward the temple."""
from dataclasses import dataclass
from math import exp,pi,sin,sqrt
from draft import PAIR,Profile,bound,fade,grid,item,line,mix,ticks
from dyes import silk
from planes import face


@dataclass(frozen=True)
class Look:
  focus: float=0.
  surprise: float=0.
  worry: float=0.
  smile: float=0.
  close: float=0.
  wink: float=0.
  across: float=0.
  below: float=0.


def closed(g,j):
  return max(g.close,g.wink if j>0 else 0.)


def lens(t,g,j):
  u=bound(t)
  m=max(0,sin(pi*u))**.81
  axis=129.54-5.31*t
  upper=axis-m*(2.28-.91*g.focus+1.42*g.worry+3.07*g.surprise)
  lower=axis+m*(3.55-.56*g.focus+.15*g.worry+1.31*g.surprise-.83*g.smile)
  # Rotate the upper lid down toward the lower rim. A smile lifts the arc.
  shut=axis+m*(2.14-5.02*g.smile-2.78*g.wink)
  amount=closed(g,j)
  return mix(upper,shut-.032,amount),mix(lower,shut+.032,amount)


def on_eye(j,x,h,depth):
  dome=exp(-((x-15.39)/8.8)**2-((h-126.14)/5.77)**2)
  return j*x,h,face(x,h)+dome*1.02+depth


def span(t):
  return 6.87+18.97*t


def white(g):
  part=item('C White')
  for side,j in PAIR.items():
    rows=[]
    for v in ticks(10):
      row=[]
      for u in ticks(42):
        a,b=lens(u,g,j)
        row.append(on_eye(j,span(u),mix(a-.024,b+.024,v),.409))
      rows.append(row)
    ob=grid(part,'Ivory.'+side,rows,silk('#FFF9FF'),reverse=j>0)
    ob.data.materials.append(silk('#E6DAEB'))
    for f in ob.data.polygons:
      if f.index//42<3:
        f.material_index=1


def jewel(part,side,j,g,x,y,width,height,z,tag,colors):
  # Project each curved iris layer onto the same lid aperture. The vertex
  # count stays fixed when the lid crosses the upper catchlight.
  rows=[]
  for v in ticks(14):
    row=[]
    for u in ticks(27):
      dx=.9998*(2*u-1)
      r=x+width*dx
      a,b=lens((r-6.87)/18.97,g,j)
      h=y+height*(2*v-1)*sqrt(1-dx*dx)
      h=min(b,max(a,h))
      row.append(on_eye(j,r,h,z))
    rows.append(row)
  ob=grid(part,tag+'.'+side,rows,silk(colors[0]),reverse=j>0)
  if len(colors)>1:
    for colour in colors[1:]:
      ob.data.materials.append(silk(colour))
    for f in ob.data.polygons:
      row=f.index//27
      f.material_index=min(len(colors)-1,row*len(colors)//14)


def iris(g):
  part=item('D Amethyst')
  for side,j in PAIR.items():
    x=15.24+j*g.across*2.7
    y=126.41+.95*g.below-.34*g.surprise
    k=1-.13*g.surprise-.061*g.focus
    def bead(tag,w,h,z,*colors,dx=0,dy=0):
      jewel(part,side,j,g,x+dx*k,y+dy*k,w*k,h*k,z,tag,colors)
    bead('Outer',4.48,4.13,.574,'#28122E')
    bead('Violet',3.98,3.73,.74,'#291334','#492055','#7C429C','#AA72CC','#DAA3F4')
    bead('Pool',2.83,1.18,.904,'#B67AE2','#DFB3FF',dy=1.95)
    bead('Centre',1.97,2.07,1.036,'#20102D','#3E1A58',dy=-.27)
    bead('Core',1.22,1.41,1.159,'#1B112D',dy=-.47)
    bead('Glance',.717,.631,1.317,'#FFFBFE',dx=-1.95*j,dy=-.478)
    bead('Echo',.411,.347,1.329,'#FFEFEF',dx=2.23*j,dy=1.39)
    bead('Glow',.691,.329,1.327,'#FCE5FC',dx=-.81*j,dy=2.46)


INK='#240F25'


def trace(group,name,j,left,right,widths,shade,depth,samples=43):
  rows=[]
  for v in ticks(3):
    row=[]
    for u in ticks(samples):
      t=mix(left,right,u)
      y1,y2=widths(t)
      row.append(on_eye(j,span(t),mix(y1,y2,v),depth(t)))
    rows.append(row)
  return grid(group,name,rows,silk(shade),reverse=j>0)


def writing(g):
  part=item('E Upper')
  for side,j in PAIR.items():
    def arch(t):
      peak=lens(t,g,j)[0]
      start=fade(-.071,.226,t)**.43
      end=fade(1.119,.85,t)**.57
      width=(1.77+.82*t)*start*end*(1-closed(g,j)*.394*fade(.833,1.103,t))
      tip=fade(.85,1.141,t)
      y=peak+.293-1.64*tip
      return y-width*.96-.01,y+.05*width
    trace(part,'Stroke.'+side,j,-.053,1.11,arch,INK,lambda t:1.71-.83*fade(.72,1,t))
    def edge(t):
      high,low=arch(t)
      m=fade(.07,.36,t)*fade(.98,.66,t)
      return high-.035-.42*m,high+.016
    trace(part,'Aubergine.'+side,j,.072,.977,edge,'#A26B75',lambda t:1.78-.83*fade(.72,1,t))
    def crease(t):
      high,low=arch(t)
      m=sin(pi*(t-.071)/.78)
      level=high-1.87-.82*m
      return level,level+.23*max(.03,m)
    trace(part,'Fold line.'+side,j,.071,.851,crease,'#A85E68',lambda t:.69)


def lower(g):
  group=item('F Tails')
  for side,j in PAIR.items():
    def under(t):
      high,low=lens(t,g,j)
      q=fade(.04,.37,t)*fade(1.066,.83,t)
      across=fade(.61,.978,t)
      return low-.137*q-.49*across,low+.15*q+.287*across-.2*closed(g,j)
    trace(group,'Waterline.'+side,j,.045,1.016,under,'#682D40',
          lambda t:1.563-.54*fade(.73,.96,t))
    def blade(t):
      d=fade(.53,1.124,t)
      y=lens(t,g,j)[1]+.23-1.63*fade(.947,1.121,t)
      width=(.57+1.06*d)*fade(.58,.97,t)*fade(1.122,.988,t)*(1-.93*closed(g,j))
      return y-.98*width-.012,y+.02*width
    trace(group,'Wing.'+side,j,.592,1.116,blade,INK,lambda t:1.608-.6*fade(.73,.96,t))
    for n,t in enumerate([.732,.816,.894]):
      low=lens(t,g,j)[1]
      def corner(u):
        a=(u-t)/.074
        b=low-.31+.98*a
        return b-.28*(1-a),b+.33*(1-a)+.012
      trace(group,'Feather'+str(n)+'.'+side,j,t,t+.074,corner,INK,lambda t:1.365,11)


def brows(g):
  group=item('G Quartz')
  for side,j in PAIR.items():
    def sweep(t):
      path=122.11-5.341*t-1.642*sin(pi*t)
      path+=g.focus*(1.62-1.45*t)-g.surprise*(4.21+1.48*sin(pi*t))
      path+=g.worry*(8.62*t-5.01)-g.smile*(2.91-2.97*t)
      path-=.91*g.wink*j
      size=.057+2.14*fade(-.085,.167,t)**.46*fade(1.135,.285,t)**.44
      return path-size*.49,path+size*.51
    def inner(t):
      top,low=sweep(t)
      k=fade(-.071,.127,t)*fade(1.135,.755,t)
      return top+.247*k,low-.379*k
    trace(group,'Silhouette.'+side,j,-.07,1.134,sweep,'#48203F',lambda u:.505)
    trace(group,'Brow.'+side,j,-.045,1.073,inner,'#9575AB',lambda u:.672)
