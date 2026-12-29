"""04T04–06. Flat-of-hand chart. v points out of the glove and u to the pinky."""
from math import pi,cos,sin,exp,sqrt
from draft import Profile,grid,ink,item,ticks,mix,fade,line
from dyes import silk

# height, transverse half-width, receive edge, back and across, forward
PALM=Profile(
  (462,12.61,-8.53,9.04,120.18,1.28),(470,14.71,-9.41,9.85,120.48,2.13),
  (481.34,16.16,-10.21,10.58,122.64,2.88),(490.1,17.35,-10.67,10.42,124.93,3.29),
  (497,18.08,-9.15,9.65,126.46,3.88),(504,18.22,-7.01,8.42,127.54,4.34),
  (510,17.77,-5.96,6.62,127.92,4.48),(513,16.68,-4.48,5.76,128.04,4.57),
  (516,10.05,-2.43,3.08,128.33,4.76),(519,4.59,-.76,1.47,128.51,4.94))


def basepoint(j,h,u,v):
  *_,x,d=PALM(h)
  return j*(x+.483*u+.8756*v),h,d-.8756*u+.483*v


def cup(j,h,angle,loft=0):
  w,p,b,*_=PALM(h)
  u=(w+loft)*sin(angle)
  v=((b+loft) if cos(angle)>0 else (p-loft))*abs(cos(angle))**.78
  if v<0:
    v-=3.4*exp(-((u+10)/6.13)**2-((h-491.44)/11.28)**2)
  else:
    v+=.78*exp(-((h-506)/4.84)**2)*cos(.65*(u+3.92))
  return basepoint(j,h,u,v)


def palm(k,j):
  group=item('T04'+k+' Grip')
  rows=[[cup(j,462+57*s,2*pi*a) for a in ticks(36,True)] for s in ticks(31)]
  ob=grid(group,'FitPalm'+k,rows,silk('#6D2C6A','#3B1A40'),
          join=True,caps=True,reverse=j>0)
  ink(group,ob,.436,'#3A1839')


# Each path describes the metacarpal, proximal, middle and tip in the same chart.
RAYS={
  'Thumb':[(480,-6.94,-1.23,6.49),(492,-14.24,-5.86,6.56),
           (506,-21.35,-9.64,5.53),(517,-23.37,-11.74,4.79),(527,-22.44,-9.51,4.33)],
  'Index':[(500,-11.58,.75,5.61),(511,-12.46,.83,5.12),
           (529,-13.67,1.65,4.37),(542,-13.12,-1.06,3.82),(552.4,-12.39,-6.98,3.24)],
  'Middle':[(504,-3.69,.36,5.65),(514.67,-3.93,1.09,5.05),
            (534,-4.08,1.86,4.58),(547,-3.57,-1.77,3.93),(556.37,-3.08,-8.07,3.55)],
  'Ring':[(501,4.44,.54,5.26),(513,4.86,.27,4.71),
          (530.68,5.61,1.18,4.34),(543,5.94,-2.63,3.68),(552.49,5.51,-9.43,3.22)],
  'Little':[(497,11.86,-.58,4.9),(509,12.79,-.49,4.34),
            (523.26,14.19,-.18,3.96),(533,14.98,-4.12,3.38),(541.54,15.68,-8.76,3.06)]
}
PATHS={n:Profile(*rows) for n,rows in RAYS.items()}


def digit(j,n,h,angle,loft=0,tip=1):
  u,v,r=PATHS[n](h)
  q,dh=sin(angle),cos(angle)
  width=r*tip+loft
  if n=='Thumb':
    du,dv=-.527*dh+.85*q,.85*dh+.527*q
  else:
    du,dv=q,dh
  return basepoint(j,h,u+du*width*.982,v+dv*width*1.052)


def fingers(k,j,thumb=False):
  group=item(('T05' if thumb else 'T06')+k+(' Thumb' if thumb else ' Fingers'))
  for tag,marks in RAYS.items():
    if (tag=='Thumb')!=thumb:
      continue
    a,_,_,_=marks[0]
    end,_,_,r=marks[-1]
    span=[(mix(a,end,t),1) for t in ticks(23)]
    span+=[(end+r*sin(t*pi/2),max(.034,cos(t*pi/2))) for t in ticks(6)[1:]]
    rows=[[digit(j,tag,h,2*pi*s,0,w) for s in ticks(18,True)] for h,w in span]
    ob=grid(group,tag+k,rows,silk('#FFDFD3','#EAA092'),join=True,reverse=j>0,caps=True)
    ink(group,ob,.312,'#733648')
    # Nail beds are convex ovals set into each fingertip.
    rows=[]
    for t in ticks(14):
      h=end-1.89*r+2.12*r*t
      size=.05+sin(pi*t)**.45
      rows.append([digit(j,tag,h,.673*size*(2*v-1),.174) for v in ticks(9)])
    grid(group,'Nail'+tag+k,rows,silk('#FFEDE5','#EFB5A9'),reverse=j>0)
    for i in ([3] if thumb else [2,3]):
      h=marks[i][0]
      curve=[digit(j,tag,h+.32*sin(pi*t),pi+.891*(2*t-1),.121) for t in ticks(11)]
      line(group,'Flex'+tag+str(i)+k,curve,.192,silk('#BC7772'),
           widths=[.03+sin(pi*t)**.633 for t in ticks(11)],count=5)
