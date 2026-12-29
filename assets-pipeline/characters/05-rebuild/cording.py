"""05BT–BV. Padded tongue, eyelets, a running cross lace and short bow."""
from math import pi,sin,cos
from marks import cloth,cord,path,keyline,blend,ease,even,piece
from lacquer import paint
from upper import shell,INK
from trail import point

CORD='#332D32'
DARK='#191319'
STOPS=[-.59,10.74,21.61,32.71,43.09,52.1]


def tongue(k,j,code):
  c=piece(code+' Tongue '+k)
  rows=[]
  for t in even(48):
    row=[]
    for u in even(22):
      f=2*u-1
      z=blend(t,-6.91+4.17*f*f,55.87-2.41*f*f)
      d=2.38+10.37*ease(t,.31,0)
      x,y,z=shell(j,f*blend(t,.61,.427),z,d)
      row.append((x,y,z))
    rows.append(row)
  ob=cloth(c,'Tongue'+k,rows,paint('#6B656B','#44363D'),inward=j>0,shoe=k)
  keyline(c,ob,.53,INK)
  for side,q in [('In',0),('Out',22)]:
    edge_rows=[]
    for r in rows[:21]:
      x,y,z=r[q]
      h=7.69*ease(z,17,-2)+2.41
      edge_rows.append([(x,y+h*u,z-1.91*u) for u in even(4)])
    cloth(c,'Shoe gusset'+side+k,edge_rows,paint('#4E454B','#30292F'),
          inward=(q==22)==(j>0),shoe=k)
  fold=[]
  for t in even(12):
    fold.append([(x,y+13.4*t*t,z-12.81*t) for x,y,z in rows[0]])
  cloth(c,'Lining'+k,fold,paint('#493F45','#322429'),inward=j<0,shoe=k)
  cord(c,'Tongue top'+k,rows[0],1.69,paint('#564B50','#393236'),n=11,shoe=k)
  for sign,label in [(-1,'I'),(1,'O')]:
    rows=[]
    for v in even(42):
      row=[]
      for u in even(8):
        z=blend(v,-7.86,56.98-5.37*u)
        a=blend(v,.464,.357)+.302*u
        row.append(shell(j,sign*a,z,3.31-.61*u))
      rows.append(row)
    rail=cloth(c,'Eyestay'+label+k,rows,paint('#544C50','#392E32'),inward=sign*j>0,shoe=k)
    keyline(c,rail,.54,INK)
    for i,z in enumerate(STOPS):
      centre=blend(i/5,.616,.506)
      pts=[shell(j,sign*(centre+.088*cos(t*2*pi)),z+2.31*sin(t*2*pi),3.42) for t in even(19)]
      cord(c,'Eye'+label+k+str(i),pts,.87,paint(DARK),n=7,shoe=k)


def thread(c,key,k,arc,r):
  s=cord(c,key+k,arc,r,paint('#52464A','#2C2326'),n=10,shoe=k)
  keyline(c,s,.568,DARK)


def lace(k,j,code):
  c=piece(code+' Lacing '+k)
  for i,(back,fore) in enumerate(zip(STOPS,STOPS[1:])):
    for sign,label in [(-1,'I'),(1,'O')]:
      arc=[]
      for t in even(36):
        z=blend(t,back,fore)
        a=blend((t+i)/5,.616,.506)*(1-2*t)
        d=3.46+(2.93+.94*sign)*sin(pi*t)**.713
        d+=6.04*ease(z,11,-4)*sin(pi*t)**.82
        arc.append(shell(j,sign*a,z,d))
      thread(c,'X'+str(i)+label,k,arc,1.437)
  thread(c,'Lock',k,[shell(j,(t-.5)*1.01,52.12,3.48+.699*sin(pi*t)) for t in even(28)],1.491)


def bow(k,j,code):
  c=piece(code+' Bow '+k)
  for side,sign in [('O',1),('I',-1)]:
    x=sign
    loops=[(1,913.8,5),(18*x,901.33,1),(30*x,922.07,11),
           (17*x,922.91,8),(0,915.2,6)]
    tails=[(2.03*x,915.34,5),(13.42*x,917,16.67),(24.01*x,930.97,13.37),
           (25.34*x,944.7,9.51+sign*5.36)]
    for label,track,r in [('Loop',loops,1.41),('Tail',tails,1.23)]:
      pts=[point(j,*path(track,t)) for t in even(35)]
      thread(c,label+side,k,pts,r)
    cord(c,'Tip'+side+k,pts[-4:],1.43,paint('#81706C','#483236'),n=8,shoe=k)
  thread(c,'Bridge',k,[point(j,0,919+9*t,4.71+1.2*t) for t in even(9)],2.021)
  thread(c,'Knot',k,[point(j,3.25-6.5*t,915.11+t*1.73,5.56) for t in even(11)],3.42)
