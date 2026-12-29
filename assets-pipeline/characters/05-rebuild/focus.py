"""05C–G. The sharply inclined top line holds the iris low at centre."""
from dataclasses import dataclass
from math import sin,cos,pi,exp,sqrt
from marks import SIDES,piece,even,cloth,ease,blend,saturate
from cheek import skin
from lacquer import paint


@dataclass(frozen=True)
class Gaze:
  narrow: float=0.
  startle: float=0.
  shut: float=0.
  wink: float=0.
  cheer: float=0.
  worried: float=0.
  glance: float=0.
  up: float=0.


def lid(g,sign):
  return max(g.shut,g.wink if sign==1 else 0)


def place(j,x,y,d):
  lens=1.611*exp(-((x-17.71)/9.771)**2-((y-123.41)/7.9)**2)
  return j*x,y,skin(x,y)+d+lens


def across(t):
  return 8.45+18.63*t


def rims(t,g,j):
  a=sin(pi*saturate(t))**.794
  line=126.59-6.77*t
  arch=(3.857+2.4*g.startle+.449*g.worried-1.32*g.narrow)*(.86+.6*(1-t))
  bowl=(4.715+2.36*g.startle-.95*g.cheer-.97*g.narrow)*(.79+.45*t)
  squeeze=lid(g,j)
  ending=line+(2.3-5.53*g.cheer-4.27*g.wink)*a
  return (blend(squeeze,line-arch*a,ending-.015),
          blend(squeeze,line+bowl*a,ending+.044))


def eyes(g):
  c=piece('C Sclera')
  for k,j in SIDES:
    rows=[]
    for f in even(11):
      row=[]
      for t in even(46):
        a,b=rims(t,g,j)
        row.append(place(j,across(t),blend(f,a,b),.314))
      rows.append(row)
    o=cloth(c,'Sclera'+k,rows,paint('#FFF6E4'),inward=j>0)
    o.data.materials.append(paint('#DDBFAB'))
    for poly in o.data.polygons:
      if poly.index<46*3:
        poly.material_index=1


def light(c,k,j,g,name,a,b,h,r,d,inks):
  rows=[]
  for v in even(15):
    row=[]
    for u in even(26):
      w=(2*u-1)*.999989
      x=a+w*h
      y=b+r*sqrt(1-w*w)*(2*v-1)
      hi,lo=rims((x-8.45)/18.63,g,j)
      row.append(place(j,x,min(lo,max(hi,y)),d))
    rows.append(row)
  o=cloth(c,name+k,rows,paint(inks[0]),inward=j>0)
  for ink in inks[1:]:
    o.data.materials.append(paint(ink))
  if len(inks)>1:
    for face in o.data.polygons:
      face.material_index=(face.index//26*len(inks))//15


def honey(g):
  group=piece('D Honey')
  for k,j in SIDES:
    x=16.51+3.19*g.glance*j
    y=122.94-1.83*g.up-.613*g.startle
    r=1-.177*g.startle-.042*g.narrow
    def gem(label,dx,dy,w,h,depth,*inks):
      light(group,k,j,g,label,x+r*dx,y+r*dy,w*r,h*r,depth,inks)
    gem('Citrine',0,0,4.891,4.964,.506,'#381E0D')
    gem('Gold',0,.047,4.316,4.594,.612,
        '#351504','#5E2408','#994509','#CC6504','#E88907','#F8A711','#FFCE3D')
    gem('Lower light',-.082,2.7,3.019,1.42,.739,'#FFCD2C','#FFDD46')
    gem('Pupil',0,-.81,1.64,2.257,.917,'#201009','#462009')
    gem('Black',0,-1.207,1.036,1.53,1.026,'#1C1009')
    gem('Window',-2.029*j,-1.68,1.176,1.305,1.14,'#FFFEF5')
    gem('Reflection',2.873*j,.793,.572,.736,1.21,'#FFFBD9')
    gem('Filament',.41,2.57,.91,.54,1.13,'#FFF989')


PEN='#241014'


def quill(c,name,j,rule,ink,depth,low,high,N=55):
  rows=[]
  for u in even(4):
    row=[]
    for f in even(N):
      t=blend(f,low,high)
      y0,y1=rule(t)
      row.append(place(j,across(t),blend(u,y0,y1),depth(t)))
    rows.append(row)
  return cloth(c,name,rows,paint(ink),inward=j>0)


def arch(t,g,j):
  sharp=ease(t,.84,1.171)
  floor=rims(t,g,j)[0]+.246-2.443*sharp
  width=(1.92+1.02*t)*ease(t,-.061,.219)**.7*ease(t,1.171,.856)**.65
  return floor-width-.063,floor


def upper(g):
  c=piece('E Wing')
  for k,j in SIDES:
    def black(t):
      return arch(t,g,j)
    def height(t):
      return 1.68-.903*ease(t,.741,1.145)
    quill(c,'Ink'+k,j,black,PEN,height,-.043,1.164)
    def sienna(t):
      y=black(t)[0]
      return y-.596*ease(t,.14,.49)*ease(t,1.03,.892)-.032,y+.043
    quill(c,'Lid'+k,j,sienna,'#723123',height,.151,1.019)
    def line(t):
      f=(t-.069)/.753
      y=black(t)[0]-2.14-.397*sin(pi*f)
      return y-.323*sin(pi*f)**.6,y+.041
    quill(c,'Crease'+k,j,line,'#793322',lambda t:.84,.069,.822)
    for i,r in enumerate([.69,.891]):
      def tail(t):
        u=(t-r)/.173
        y=black(t)[0]+.31-2.194*u*u
        return y-1.13*(1-u)-.029,y+.21*(1-u)
      quill(c,'Tip'+str(i)+k,j,tail,PEN,height,r,r+.173,17)


def lower(g):
  c=piece('F Eyelid')
  for k,j in SIDES:
    def outline(t):
      end=ease(t,.566,.997)
      level=rims(t,g,j)[1]-.11*lid(g,j)-.38*ease(t,.81,1.039)
      brush=(.239+.536*end)*ease(t,-.037,.139)*ease(t,1.045,.92)
      return level-.53*brush,level+.56*brush+.019
    quill(c,'Under'+k,j,outline,'#441D12',lambda t:1.372-.76*ease(t,.7,1.1),-.018,1.027)
    for i,r in enumerate([.69,.834]):
      def tip(t):
        u=(t-r)/.106
        b=outline(r)[0]+u*(1.27-.43*i)*(1-.81*lid(g,j))
        return b-.21*(1-u),b+.63*(1-u)+.011
      quill(c,'Edge'+str(i)+k,j,tip,PEN,lambda t:1.44,r,r+.106,18)


def brows(g):
  c=piece('G Arches')
  from marks import Rail
  # The highest point lies well beyond the iris, with a short downward barb.
  rail=Rail([(-.151,116.71,.079),(-.059,113.58,4.21),(.28,110.46,5.59),
             (.651,107.61,5.146),(.83,106.82,4.17),(1.06,107.33,2.82),
             (1.265,108.39,.94),(1.319,108.89,.08)])
  for k,j in SIDES:
    def silhouette(t):
      y,w=rail(t)
      y+=(2.62-2.09*t)*g.narrow+(-4.39+1.49*t)*g.startle
      y+=(9.41*t-5.4)*g.worried-g.cheer*2.14
      y+=g.wink*j*1.41
      return y-w*.48,y+w*.52
    def centre(t):
      a,b=silhouette(t)
      return a+.41*ease(t,1.3,1),b-.74*ease(t,1.3,.871)
    quill(c,'Dark brow'+k,j,silhouette,'#170F0C',lambda t:.387,-.15,1.316,70)
    quill(c,'Bistre'+k,j,centre,'#37201B',lambda t:.564,-.079,1.226,63)
