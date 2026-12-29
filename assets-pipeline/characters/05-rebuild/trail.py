"""05BK–BN. Rockered gold carrier, traction lugs and twelve labelled contact vertices."""
from math import sin,cos,pi,exp
from marks import Rail,piece,cloth,keyline,even,soft,ease,blend,drawing
from lacquer import paint,tone,stroke

# Fore-aft station, half width, upper and lower rims, lateral shift.
PLATE=Rail([
 (-61.86,.62,977.04,978.21,-2.03),(-60.34,8.87,973.14,984.72,-1.97),
 (-56.43,19.96,969.67,991.61,-1.58),(-48,26.54,969.48,994.39,-1.11),
 (-36,28.86,970.23,994.76,.06),(-24,28.19,972.48,994.16,.993),
 (-7,24.51,976.77,988.44,2.36),(4,24.38,979.07,988.83,3.63),
 (19,29.56,980.48,993.74,5.76),(34,32.67,981.24,995.08,7.71),
 (48,34.23,980.84,995.11,9.87),(59,34.51,980.06,994.54,10.96),
 (69,32.44,978.63,993.87,11.84),(77,28.08,977.36,991.62,12.29),
 (84,19.71,975.12,988.53,12.96),(88.6,7.71,973.74,981.24,13.22),
 (89.32,.96,975.58,978.15,13.43)])
HEEL=-61.86
TIP=89.32
DARK='#412316'
SUN='#FBB913'


def point(j,x,y,z):
  return (106.52+PLATE(z)[3]+x)*j,y,z


def edge(j,a,z):
  w,high,low,_=PLATE(z)
  x=w*soft(sin(a),.537)
  h=blend(.5-.5*soft(cos(a),.474),high,low)
  arch=1.69*ease(sin(a),.52,-.89)*exp(-((z+5)/21)**2)
  channel=2.13*ease(cos(a),-.26,-.91)*exp(-(x/6.71)**2)
  return point(j,x,h-arch-channel,z)


def slab(k,j,code):
  c=piece(code+' Trail base '+k)
  rows=[[edge(j,2*pi*i/68,blend(t,HEEL,TIP)) for i in range(68)] for t in even(101)]
  o=cloth(c,'Carrier'+k,rows,paint(SUN,'#C07306'),inward=j>0,
          seal=True,wrap=True,shoe=k,rubber=True)
  keyline(c,o,.657,DARK)


def channel(k,j,code):
  c=piece(code+' Split tread '+k)
  for n,(lo,hi,w) in enumerate([(-55,-15,.147),(-13,17,.416),(18,82,.153)]):
    rows=[]
    for u in even(54):
      row=[]
      z=blend(u,lo,hi)
      for t in even(13):
        x,y,h=edge(j,pi+(2*t-1)*w*(.133+.866*sin(pi*u)**.491),z)
        row.append((x,y+.55,h))
      rows.append(row)
    cloth(c,'Split'+k+str(n),rows,paint('#63412B','#452F21'),inward=j>0,shoe=k,rubber=True)


# Station, centres, half breadth and depth, contact plane and pad role.
LUGS=[(-46.12,14.11,8.97,9.13,1002,'Heel'),(-27.13,17.87,8.09,8.12,1002,''),
      (-11.8,17.01,5.88,6.31,994.3,''),(9.27,18.17,6.89,6.88,995.7,''),
      (25.73,20.38,8.93,7.71,1001.47,''),(42.51,21.98,9.89,8.07,1002,'Ball'),
      (59.14,21.42,9.66,8.29,1002,''),(74.98,15.19,8.68,7.71,999.27,'Tip')]


def lugs(k,j,code):
  c=piece(code+' Traction '+k)
  taper=[(0,1),(.39,.932),(.63,.723),(.83,.451),(.966,.418),(1,.36)]
  for i,(z,x,w,d,base,role) in enumerate(LUGS):
    for tag,sign in [('Medial',-1),('Lateral',1)]:
      rows=[]
      for t,f in taper:
        row=[]
        for b in range(12):
          a=b*pi/6
          u=soft(sin(a),.679)
          h=soft(cos(a),.637)
          tongue=-sign*u*(1 if z>0 else -1)*.26
          ahead=z+(h+tongue)*d*f
          y=blend(t,PLATE(ahead)[2]-5.43,base)
          row.append(point(j,x*sign+u*w*f,y,ahead))
        rows.append(row)
      o=cloth(c,'Claw'+k+tag+str(i),rows,paint('#E5960B','#AF6006'),wrap=True,
              seal=True,inward=j>0,shoe=k,rubber=True)
      o.data.materials.append(paint('#704022','#4A2B1A'))
      for p in o.data.polygons:
        if 48<=p.index<60 or p.index==61:
          p.material_index=1
      if role:
        o['contact']=role+tag+k
        o['soleIndex']=60
      ink=keyline(c,o,.313,DARK)
      for vertex in ink.data.vertices:
        vertex.co.z=max(0,vertex.co.z)


def siping(k,j,code):
  c=piece(code+' Reverse chevrons '+k)
  for i,z in enumerate([-46,-31,-5,25,39,53,67]):
    rows=[]
    for t in even(5):
      row=[]
      for v in even(24):
        a=(v*2-1)
        forward=z+(5.13*abs(a)-2.71)*(1 if z>0 else -1)+t*5.26
        width=14.79 if i==2 else 10.61
        angle=pi+a*(abs(a)*width/PLATE(forward)[0])**1.86
        x,y,h=edge(j,angle,forward)
        row.append((x,y+.86+.741*sin(pi*t),h))
      rows.append(row)
    cloth(c,'Herringbone'+str(i)+k,rows,paint('#D6860B','#815120'),
          inward=j>0,shoe=k,rubber=True)
