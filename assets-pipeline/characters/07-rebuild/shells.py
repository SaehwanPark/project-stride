"""The ear seen past the short lock on the cheek."""
from math import cos,sin
from peach import DAY,DUSK,OUT
from mountain import LR,FULL,part,Stroke,net,trace,shade,sweep,lerp,ease
from midsun import paint,tone,hues

# Centre of hollow to tragus rim and back of the lobe.
BOWL=Stroke((0.,.01,1.2,0.),(.34,.41,1.5,.22),(.54,.67,1.92,.68),
            (.72,.82,3.18,1.),(.82,.96,2.76,.93),(.92,1.,.14,.81),
            (1.,.42,-5.7,.5))


def here(j,w,y,d):
  return j*(46.46+.54*w-.087*y+d),99.76+y,-14.04-.934*w-.173*y+.41*d


def curves():
  c=part('B','Shells')
  day=tone(DAY)
  sun=tone(DUSK)
  for k,j in LR:
    rows=[]
    colours=[]
    for r,d,value in BOWL.by(34):
      path=[]
      for a in sweep(52,True):
        h,w=-cos(a*FULL),sin(a*FULL)
        lobe=1.-.24*max(h,0.)+.15*max(0.,-h)
        y=h*r*16.1
        cut=shade(w+.91,.326)*shade(h-.23,.36)
        path.append(here(j,(11.64*w*lobe+1.6*cut)*r,y,d+1.2*cut))
        col=lerp(sun,day,value)
        colours.append((col,lerp(sun,col,.41)))
      rows.append(path)
    ear=net(c,'Auricle '+k,rows,paint(DAY,DUSK,'wash'),ring=True,reverse=j>0)
    trace(c,ear,.77,OUT)
    hues(ear,colours)
    for tag,points in [
      ('Rim',[(0.,-6.,-5.1,.05),(.31,-1.,-9.4,.72),(.56,4.9,-8.,.9),
              (.77,7.,-3.1,.67),(1.,6.9,2.,.09)]),
      ('Concha',[(0.,3.,-5.7,.04),(.31,-.93,-1.3,.79),(.57,.79,2.34,.88),
                 (.8,-2.1,4.1,1.12),(1.,-4.9,6.84,.06)])]:
      ink=[]
      line=Stroke(*points)
      for t in sweep(28):
        u,v,r=line(t)
        ax,ay,_=line(t-.008)
        bx,by,_=line(t+.008)
        s=r/((ax-bx)**2+(ay-by)**2)**.5
        ink.append([here(j,u+a*s*(by-ay),v+a*s*(ax-bx),3.51) for a in (-1.,0.,1.)])
      net(c,tag+' '+k,ink,paint('#8A4229','#68281B'),normal=(j,0.,.5))
