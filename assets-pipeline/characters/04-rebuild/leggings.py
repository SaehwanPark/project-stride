"""04W. One white strip around the outside of each race short and ankle bindings."""
from math import pi,cos,sin,exp
from draft import fade,grid,ink,item,line,mix,ticks,PAIR
from silver import field,tone
from dyes import silk
from palm import binding
from stripe import wash,PEARL,DOVE
from seat import band
from stride import anatomy


def bias(h,rear):
  # The parameter changes as the central seam becomes the inner leg of a ring.
  split=fade(402 if rear else 393,467,h)**(1.15 if rear else 1.68)
  angle=mix(.667 if rear else .658,.547 if rear else .518,split)
  angle-=.079*fade(419,388,h)+.047*fade(467,520,h)
  return (angle+split)/(1+split)


def panel(h,i,j,drift=0):
  rear=i>1
  ratio=2-i if rear else i
  stop=bias(h,rear)
  s=ratio*stop/.667 if ratio<.667 else mix(stop,1,(ratio-.667)/.333)
  depth=.64*fade(396,418,h)+.274
  if h<392:
    depth-=1.468*fade(395,378,h)
  r=2-s if rear else s
  return band(j,h,r,depth+drift)


def race():
  for k,j in PAIR.items():
    group=item('W01'+k+' Stride')
    source=[.66*t for t in ticks(31)]+[.667]+[.667+.333*t for t in ticks(16)[1:]]
    around=source+[2-s for s in source[-2::-1]]
    layers=[]
    heights=[363+46*t for t in ticks(14)[:-1]]+[409+112*t for t in ticks(53)]
    for h in heights:
      layers.append([panel(h,i,j) for i in around])
    layers.append([panel(521.5,i,j,-1.24) for i in around])
    layers.append([panel(518.65,i,j,-2.27) for i in around])
    suit=grid(group,'Short'+k,layers,field('#6A2961','#441940'),reverse=j>0)
    suit.data.materials.append(field(PEARL,DOVE))
    for poly in suit.data.polygons:
      if 32<=poly.index%96<64:
        poly.material_index=1
    # The last colour ramp before the woven seam should stay narrower than the stitch.
    def fibre(p,r,i):
      x,h,d=p
      if 32<=i<=64:
        return tone(PEARL),tone('#CFB4CA')
      pocket=exp(-(x/26.15)**2-((h-440)/25.29)**2)
      seam=exp(-((x-34*j)/31)**2-((h-455+.76*abs(x))/21)**2)
      light=mix(tone('#69245F'),tone('#913879'),seam*.42)
      dark=mix(tone('#43183F'),light,pocket*.742)
      return light,dark
    wash(suit,layers,fibre)
    ink(group,suit,.591,'#2E1330')
    for side in [.667,1.333]:
      guide=[panel(h,side,j,.266) for h in heights]
      line(group,'Inlay'+k+str(side),guide,.37,silk('#663758'),count=6)
    for a,b,shade in [(0,.667,'#421635'),(.667,1.333,'#B797B5'),(1.333,2,'#431539')]:
      edge=[panel(516.66,mix(a,b,t),j,.317) for t in ticks(49)]
      line(group,'Edge'+k+str(a),edge,.386,silk(shade),count=6)


def ankle(k,j):
  g=item('W02'+k+' Ankle')
  def cuff(t,a,d):
    h=mix(879.55,908.17,t)+1.19*cos(a)+1.13*sin(a)
    return anatomy(j,h,a,1.85+.453*cos(2*pi*t)+d)
  binding(g,'AnkleBand'+k,cuff,j)
  rows=[[anatomy(j,mix(902,963,t),s*2*pi,1.124)
         for s in ticks(44,True)] for t in ticks(27)]
  sock=grid(g,'Sock'+k,rows,silk('#FFF9FF','#D3B9D8'),join=True,reverse=j>0,caps=True)
  ink(g,sock,.369,'#794A66')
