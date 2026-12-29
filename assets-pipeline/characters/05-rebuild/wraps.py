"""05BG–BJ. Overlapping wrist tape and short ribbed black socks."""
from math import pi,sin,cos
from marks import piece,cloth,keyline,cord,ease,blend,even
from cut import GOLD,AMBER
from lacquer import paint
from throw import limb
from push import point,LOWER


def wrap(k,j,code):
  c=piece(code+' Tape '+k)
  def hem(a,t):
    return blend(t,424.13-7.29*sin(a),481.86-3.71*sin(a))
  def surface(a,t,d):
    y=hem(a,t)
    return limb(j,a,y,1.22+d+ease(y,465,482)*1.36)
  for r in (0,1):
    end=[[surface(i*2*pi/52,r,blend(t,-4,.736)) for i in range(52)] for t in even(4)]
    cloth(c,'Tape fold'+str(r)+k,end,paint('#E2930E','#A3560B'),wrap=True,
          inward=(j>0)==(r==0),arm=k)
  rows=[]
  for f in even(39):
    rows.append([surface(2*pi*i/52,f,0) for i in range(52)])
  cloth(c,'Tape base'+k,rows,paint(GOLD,AMBER),wrap=True,inward=j>0,arm=k)
  for i in range(6):
    def selvedge(a,idx):
      angle=a+(idx%2)*pi+.617*idx
      return idx/6+.056*sin(angle)*sin(idx*pi/6)**.6
    rows=[]
    for v in even(7):
      row=[]
      for q in range(62):
        a=2*pi*q/62
        t=blend(v,selvedge(a,i),selvedge(a,i+1))
        row.append(surface(a,t,.36+.31*sin(pi*v)+.47*(1-v)))
      rows.append(row)
    cloth(c,'Turn%d'%i+k,rows,paint('#FFC32B','#CC7906'),wrap=True,inward=j>0,arm=k)
    rim=[surface(2*pi*u,selvedge(2*pi*u,i),.836) for u in even(71)]
    cord(c,'Overlap%d'%i+k,rim,.571 if i==0 else .309,
         paint('#633014' if i==0 else '#B16505','#7E3708'),n=7,arm=k)
  pts=[surface(u*2*pi,1,.31) for u in even(67)]
  cord(c,'Wrist edge'+k,pts,.68,paint('#723109'),n=8,arm=k)


def sock(k,j,code):
  c=piece(code+' Sock '+k)
  def hem(a,t,extra=0):
    y=blend(t,905.21+1.82*cos(a-.38),949.47+3.42*cos(a))
    x,h,z=point(y,a,j)
    height=1.4+.24*cos(a*29)*ease(t,.51,.21)+extra
    return x+height*j*sin(a),y,z+height*cos(a)
  rows=[[hem(i*2*pi/94,t) for i in range(94)] for t in even(24)]
  sock=cloth(c,'Cuff'+k,rows,paint('#342D31','#1E181B'),wrap=True,inward=j>0,leg=k)
  keyline(c,sock,.57,'#180F13')
  for i,t in enumerate([0,.103]):
    pts=[hem(2*pi*u,t,.19) for u in even(104)]
    cord(c,'Rib'+str(i)+k,pts,1.17 if i==0 else .352,paint('#251F23','#151319'),n=9,leg=k)
