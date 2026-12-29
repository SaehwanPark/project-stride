"""05BO–BU. Charcoal mesh, heel counter, layered saddle and diagonal forefoot tape."""
from math import sin,cos,pi,exp,sqrt
from marks import Rail,piece,cloth,keyline,cord,even,soft,ease,blend
from trail import PLATE,point
from lacquer import paint

INK='#241D20'
SHADE='#332F32'
# Height above the carrier, half breadth, level of the widest point.
ARCH=Rail([(-59.56,2.13,.4,.46),(-57.43,25.04,9.32,.46),(-53.71,40.43,16.61,.47),
           (-46,43.14,22.19,.56),(-35.61,39.41,24.61,.53),(-23.1,40.07,24.13,.551),
           (-10.17,48.57,23.44,.599),(-1.11,52.23,23.02,.61),(12,45.31,24.74,.673),
           (29,35.28,29.21,.673),(42,28.97,31.74,.63),(57,22.61,31.88,.61),
           (69,19.43,29.67,.64),(77,17.74,25.67,.67),(82,14.54,19.46,.55),
           (86,9.13,10.63,.46),(87.78,4.01,.69,.41)])
LAST=-59.56
NOSE=87.78


def shell(j,a,z,d=0):
  height,w,f=ARCH(z)
  y=PLATE(z)[1]+2.01
  q=cos(a)
  u=sin(a)
  mid=y-(1-f)*height
  crown=height*f if q>0 else height*(1-f)+2.16
  x=w*soft(u,.851)
  h=mid-crown*soft(q,.853)
  h+=ease(q,.18,1)*exp(-((z+32.31)/16.5)**4)*3.38
  h+=ease(q,.48,-.99)*1.76*ease(u,.42,-.77)*exp(-(z/15)**2)
  return point(j,x+d*u,h-d*q,z)


def mesh_upper(k,j,code):
  c=piece(code+' Mesh '+k)
  rows=[[shell(j,2*pi*i/63,blend(t,LAST,NOSE)) for i in range(63)] for t in even(109)]
  o=cloth(c,'Charcoal'+k,rows,paint('#625B5C',SHADE),inward=j>0,seal=True,wrap=True,shoe=k)
  keyline(c,o,.637,INK)


def lip(k,j,code):
  c=piece(code+' Padded collar '+k)
  rows=[]
  for u in even(22):
    a=2*pi*u
    row=[]
    for i in range(71):
      b=i*2*pi/71
      x=(20.61+3.63*cos(a))*sin(b)
      z=-30.94+(21.86+4.5*cos(a))*cos(b)
      h=933.07-6.91*cos(b)**2-2.11*cos(b)+5.21*sin(a)
      row.append(point(j,x,h,z))
    rows.append(row)
  o=cloth(c,'Foam'+k,rows,paint('#50474D','#33282D'),inward=j>0,wrap=True,shoe=k)
  keyline(c,o,.46,INK)


def counter(k,j,code):
  c=piece(code+' Heel cage '+k)
  def point_at(b,t):
    x=(22.91+2.01*t)*sin(b)
    z=-30.94+(24.19+1.14*t)*cos(b)
    arch=934.29-6.91*cos(b)**2-2.11*cos(b)
    y=blend(t,arch,965.27)
    return point(j,x,y,z)
  rows=[[point_at(i*2*pi/61,t) for i in range(61)] for t in even(16)]
  cloth(c,'Facing'+k,rows,paint('#50484D','#362831'),inward=j>0,wrap=True,shoe=k)
  rows=[]
  for u in even(26):
    row=[]
    for v in even(51):
      a=blend(v,1.023,2*pi-1.023)
      z=-32+(26.97-1.47*u)*cos(a)+10.81*ease(a,2.41,1.02)+10.81*ease(2*pi-a,2.41,1.02)
      x=(26.19-1.93*u+1.76*sin(pi*u))*sin(a)
      h=blend(u,945.01+6.91*abs(sin(a))**1.41,974.61+.77*sin(a)**2)
      row.append(point(j,x,h,z))
    rows.append(row)
  o=cloth(c,'Backstay'+k,rows,paint('#464045','#30282C'),inward=j>0,shoe=k)
  keyline(c,o,.557,INK)
  cord(c,'Collar seam'+k,rows[0],.681,paint(INK),n=7,shoe=k)
  cord(c,'Heel catch'+k,rows[6],.89,paint('#73696B','#594B4F'),n=9,shoe=k)


def toe(k,j,code):
  c=piece(code+' Reinforced tip '+k)
  rows=[]
  for v in even(31):
    row=[]
    for u in even(49):
      a=blend(u,-1.98,1.98)
      z=blend(v,70.21-14.71*ease(abs(a),.22,1.92),87.5)
      row.append(shell(j,a,z,1.19-.613*ease(v,.57,1)))
    rows.append(row)
  ob=cloth(c,'Bumper'+k,rows,paint('#514C50','#332B30'),inward=j>0,shoe=k)
  keyline(c,ob,.51,INK)
  cord(c,'Cap edge'+k,rows[0],.464,paint('#2C2226'),n=8,shoe=k)
  cord(c,'Cap saddle'+k,rows[4],.694,paint('#847574','#584B4A'),n=8,shoe=k)


def quarter(k,j,code):
  c=piece(code+' Quarter '+k)
  for sign,side in [(-1,'In'),(1,'Out')]:
    for i,(start,pitch,w) in enumerate([(13.37,25.69,12.77),(30.81,23.61,10.12),(48.76,17.94,9.04)]):
      rows=[]
      for v in even(11):
        row=[]
        for u in even(32):
          a=blend(u,.523,2.183)
          z=start-u*pitch-w*(1-v)+1.7*sin(pi*u)
          lead=1.241+3.04*ease(z,3,-13)
          row.append(shell(j,sign*a,z,lead))
        rows.append(row)
      name='Quarter'+str(i)+side+k
      ob=cloth(c,name,rows,paint('#52494D','#342B30'),inward=sign*j>0,shoe=k)
      keyline(c,ob,.41,INK)
      cord(c,'Piping'+name,rows[0],.61,paint('#32282B'),n=8,shoe=k)
      cord(c,'Welt'+name,rows[-1],.48,paint('#726669','#4C3B41'),n=9,shoe=k)
    rows=[]
    for t in even(46):
      z=blend(t,-41,66)
      a=1.896-.211*sin(2.5*pi*t)
      loft=.967+2.77*ease(z,4,-11)
      rows.append([shell(j,sign*(a+.32*v),z,loft) for v in even(6)])
    cloth(c,'Rand'+side+k,rows,paint('#4D4447','#272024'),inward=sign*j>0,shoe=k)
    cord(c,'Rail'+side+k,[r[0] for r in rows],.612,paint(INK),n=9,shoe=k)
