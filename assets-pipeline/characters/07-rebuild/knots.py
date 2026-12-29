"""Laces go through two dark stays and cross above the tongue."""
from math import sin,cos
from mathutils import Vector
from mountain import LR,Stroke,FULL,net,sweep,part,trace,lerp,shade,ease
from midsun import paint
from passage import BLACK,FIRE,VARNISH
from graphite import upper


def stays():
  c=part('AX','Eyelets')
  for k,j in LR:
    for m,turn in [(-1.,'In'),(1.,'Out')]:
      rows=[]
      for t in sweep(31):
        row=[]
        for s in sweep(12):
          a=m*(.434+.372*s)
          f=lerp(12.+2.2*s,69.-2.71*s,t)
          row.append(upper(j,f,a,3.37+3.24*ease(t,.53,.0)))
        rows.append(row)
      net(c,'Stay '+turn+k,rows,paint('#53403C','#31251D'),reverse=j*m<0,shoe=k)
      for i in range(5):
        rings=[]
        f=18.+i*11.49
        for r,lip in [(1.06,.01),(.91,.93),(.69,1.24),(.56,.14)]:
          row=[]
          for s in sweep(15,True):
            a=m*(.607+.103*r*sin(FULL*s))
            z=f+cos(s*FULL)*r*3.061
            d=3.54+3.33*ease((z-13.)/55.,.53,.0)+lip
            row.append(upper(j,z,a,d))
          rings.append(row)
        net(c,'Eye '+str(i)+turn+k,rings,paint('#302321','#281D19'),
            ring=True,normal=(j*m,-.81,.41),shoe=k)


def thread(c,k,name,point,guide,r=1.08,segments=21):
  rows=[]
  for t in sweep(segments):
    p=Vector(point(t))
    direction=(Vector(point(t+.004))-Vector(point(t-.004))).normalized()
    across=direction.cross(Vector(guide)).normalized()
    out=across.cross(direction).normalized()
    rows.append([p+across*(r*1.18*sin(s*FULL))+out*(r*cos(s*FULL))
                 for s in sweep(9,True)])
  lace=net(c,name+' '+k,rows,paint('#FF851F','#C54813'),ring=True,shoe=k)
  trace(c,lace,.302,'#743012')


def laces():
  c=part('AY','Crossings')
  for k,j in LR:
    for i in range(5):
      z0=18.+11.49*i
      for n,m in enumerate([1.,-1.] if i<4 else [1.]):
        def cross(t):
          f=z0+(11.49*t if i!=4 else 0.)
          a=m*(1.-2.*t)*.608
          up=ease(t,0.,.227)*ease(t,1.,.773)
          lift=3.64+3.31*ease((f-13.)/55.,.53,.0)+up*(1.42+2.02*n)
          return upper(j,f,a,lift)
        thread(c,k,f'Cross {i} {n}',cross,(0.,-.71,.51),1.18)


def bows():
  from mountain import oval
  c=part('AZ','Loops')
  for k,j in LR:
    for label,m in [('In',-1.),('Out',1.)]:
      def arc(t):
        return (j*(93.42+m*(1.-cos(t*FULL))*10.94),
                904.+3.18*sin(t*FULL)+2.51*(1.-cos(t*FULL)),
                22.64+6.73*sin(t*FULL)+3.63*(1.-cos(t*FULL)))
      thread(c,k,'Loop '+label,arc,(.0,-1.,.26),1.02,33)
      tip=Stroke((0.,.11,903.,22.),(.41,14.,907.2,30.),(.66,21.,914.,34.),
                 (1.,24.,925.+3.*m,37.))
      def fall(t):
        x,y,f=tip(t)
        return j*(93.+m*x),y,f
      thread(c,k,'Loose '+label,fall,(0.,0.,1.),1.14)
    knot=oval(c,'Knot '+k,(93.42*j,904.,22.66),(3.49,3.23,4.21),paint(FIRE,VARNISH),h=10,w=12,shoe=k)
    trace(c,knot,.5,BLACK)
