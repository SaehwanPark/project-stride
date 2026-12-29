"""Ribbed orange socks. The paired brown bars wrap the outer calf only."""
from math import cos
from mountain import part,LR,sweep,net,trace,FULL,lerp,ease
from grades import limb
from midsun import paint,hues,tone
from cotton import CORD,HEMMED,BROWN,DARK,orange


def wool(j,a,t,d=0.):
  y=lerp(730.+6.16*cos(a),921.,t)
  return limb(j,y,a,d+1.827+.91*ease(t,.861,.92))


def sock():
  c=part('AJ','Hike')
  for k,j in LR:
    rows=[]
    for t in sweep(46):
      rows.append([wool(j,FULL*s,t) for s in sweep(58,True)])
    sock=net(c,'Hike '+k,rows,orange(),ring=True,reverse=j<0,sock=k)
    trace(c,sock,.97,CORD)
    rows=[]
    shades=[]
    for t,d in [(-.012,-1.84),(-.01,.89),(.0,1.26),(.061,1.4),(.077,.99),(.086,.0)]:
      row=[]
      for s in sweep(124,True):
        a=s*FULL
        r=cos(a*31.)
        col=tone('#FF7817')*(.948+.073*r)
        shades.append((col,col*.53))
        row.append(wool(j,a,t,d+.231*r))
      rows.append(row)
    welt=net(c,'Rib '+k,rows,paint('#FF7817','#D54210','wash'),ring=True,reverse=j<0,sock=k)
    trace(c,welt,.645,HEMMED)
    hues(welt,shades)


def bars():
  c=part('AK','Climb')
  for k,j in LR:
    for i in range(2):
      rows=[]
      for t in sweep(9):
        row=[]
        for s in sweep(27):
          a=lerp(.206+.035*i,1.839,s)
          h=.17+.203*i-.154*s+t*.147
          row.append(wool(j,a,h,.62))
        rows.append(row)
      net(c,'Bar '+str(i)+' '+k,rows,paint(BROWN,DARK),
          reverse=j<0,sock=k)
