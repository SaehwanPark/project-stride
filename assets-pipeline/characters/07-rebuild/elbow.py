"""Upper arm, elbow and forearm with a shallow turn toward the thumb."""
from math import sin,cos
from mountain import part,Stroke,LR,FULL,sweep,lerp,ease,shade,net,trace
from midsun import tone,hues,paint
from ridge import SUN,DAY,LINE

# Height, centre line x and z, transverse breadth and profile.
ARM=Stroke((194.,80.,-6.,.68,.78),(199.,81.,-6.,11.,14.),
           (215.,84.,-8.,19.,23.),(243.,91.,-10.,22.,29.),
           (262.,94.,-12.,23.,28.4),(282.,96.,-13.,24.,26.),
           (296.,98.,-14.,23.,24.7),(312.,101.,-15.,21.5,22.),
           (327.,107.,-16.,19.,20.),(338.,111.,-15.,20.,20.),
           (357.,118.,-13.,24.,22.9),(372.,124.,-11.,25.2,23.17),
           (384.,129.,-10.,23.9,22.4),(399.,134.,-6.,20.82,20.),
           (421.,144.,-.5,16.3,17.),(441.,152.,3.,13.77,15.3),
           (458.,156.,4.,12.5,14.79),(469.,157.,4.,10.7,14.81))


def at(j,y,a,d=.0):
  u,z,width,depth=ARM(y)
  s,h=sin(a),cos(a)
  x=u+(width+d)*s
  f=z+(depth+d)*h
  f+=1.01*shade(y-292.,17.)*shade(s-.2,.6)*max(h,0.)
  f-=2.27*shade(y-335.,9.)*shade(s-.047,.61)*max(-h,0.)
  return j*x,y,f


def sleeves():
  c=part('Y','Switch')
  lit,low,warm=map(tone,(DAY,SUN,'#FFE0A9'))
  for k,j in LR:
    rows=[]
    colours=[]
    for t in sweep(73):
      row=[]
      y=lerp(194.,469.,t)
      for s in sweep(34,True):
        a=s*FULL
        u,y,f=at(j,y,a)
        row.append((u,y,f))
        flush=.481*shade(y-337.,15.)+.43*ease(y,293.-8.*sin(a),270.-8.*sin(a))
        highlight=shade(y-373.,20.)*shade(sin(a)-.39,.19)*max(0.,cos(a))
        col=lerp(lerp(lit,low,flush),warm,.43*highlight)
        colours.append((col,lerp(low,col,.22)))
      rows.append(row)
    arm=net(c,'Switch '+k,rows,paint(DAY,SUN,'wash'),ring=True,reverse=j<0,arm=k)
    trace(c,arm,1.026,LINE)
    hues(arm,colours)
