"""Trail spike footprint read along the profile, heel to toe."""
from math import cos,sin,pi,copysign
from mountain import Stroke,LR,sweep,net,trace,FULL,shade,lerp,part,ease
from midsun import paint

RUBBER='#362A26'
BLACK='#211B19'
OIL='#594239'
ROCK='#6F574D'
FIRE='#FB751B'
VARNISH='#C74710'

# Distance forward, half width, orange upper lip, rubber rail, outsole bottom.
FLOOR=Stroke((-63.,.52,960.,961.,962.),(-61.,11.,955.,964.,967.),
             (-56.,21.,952.,966.,975.),(-47.,28.,952.,970.,980.),
             (-36.,30.,954.,971.,982.),(-15.,28.,959.,973.,982.),
             (0.,26.,962.,972.,979.),(15.,27.,965.,973.,981.),
             (32.,31.,967.,975.,982.),(51.,35.,967.,976.,982.),
             (68.,35.5,967.,975.,981.8),(82.,31.,964.,974.,981.),
             (92.,24.,960.,970.,976.),(99.,14.,958.,966.,970.),
             (102.,.37,961.,963.,964.))


def x_at(f):
  return 90.1+.086*(f+19.)


def cross(j,f,angle,top,bottom,width,soft=.44):
  def bend(x):
    return copysign(abs(x)**soft,x)
  return (j*(x_at(f)+width*bend(sin(angle))),
          lerp(top,bottom,.5-.5*bend(cos(angle))),f)


def road():
  c=part('AP','Outsole')
  for k,j in LR:
    rows=[]
    for t in sweep(64):
      f=lerp(-63.,102.,t)
      width,_,rail,bottom=FLOOR(f)
      rows.append([cross(j,f,FULL*s,rail-.66,bottom,width) for s in sweep(28,True)])
    rim=net(c,'Outsole '+k,rows,paint(RUBBER,BLACK),ring=True,reverse=j<0,shoe=k,rubber=True)
    trace(c,rim,.739,'#23140F')


def tread(f):
  return 991.-.0131*max(f-65.,0.)**2-.0097*max(-39.-f,0.)**2-2.2*shade(f,11.)


def chevron(c,k,j,x,f,w,depth,bank,label,mark=''):
  rings=[]
  rim=16
  for t,r in [(0.,1.),(.31,1.),(.89,.79),(1.,.716),(1.,.001)]:
    row=[]
    for s in sweep(rim,True):
      a=FULL*s
      u=copysign(abs(sin(a))**.51,sin(a))*r
      v=copysign(abs(cos(a))**.51,cos(a))*r
      z=f+v*depth+bank*u-abs(u)*.83
      h=lerp(FLOOR(z)[3]-2.92,tread(z),t)
      row.append((j*(x_at(z)+x+w*u),h,z))
    rings.append(row)
  tag=net(c,label+' '+k,rings,paint('#45372F','#221F1D'),ring=True,
          reverse=j<0,shoe=k,rubber=True)
  # The literal last ring is inset by less than 0.02 mm.
  if mark:
    tag['contact']=mark+k
    tag['soleIndex']=rim*(len(rings)-1)
  return tag


def studs():
  c=part('AQ','Bite')
  for k,j in LR:
    for i,f in enumerate([-45.,-27.,-9.,10.,28.,46.,64.,81.]):
      radius=FLOOR(f)[0]
      for side,sign in [('Lateral',1.),('Medial',-1.)]:
        name={1:'Heel',5:'Ball',7:'Tip'}.get(i,'')
        chevron(c,k,j,sign*.627*radius,f,radius*.307,6.23,-sign*1.84,
                side+' lug '+str(i),name+side if name else '')
      if i not in (2,3):
        chevron(c,k,j,0.,f+.5,radius*.251,4.72,.0,'Bridge '+str(i))
    chevron(c,k,j,0.,93.,13.6,3.79,0.,'Front bumper')
    chevron(c,k,j,0.,-54.5,12.6,3.27,0.,'Rear bumper')


def cushion():
  c=part('AR','Foam')
  for k,j in LR:
    rows=[]
    for t in sweep(62):
      f=lerp(-62.8,101.87,t)
      width,top,bottom,_=FLOOR(f)
      rows.append([cross(j,f,FULL*s,top-.64,bottom+.38,width+.24,.59)
                   for s in sweep(32,True)])
    foam=net(c,'Mandarin sole '+k,rows,paint(FIRE,VARNISH),ring=True,reverse=j<0,shoe=k)
    trace(c,foam,.56,'#5F301B')
    for m in [1.,-1.]:
      rows=[]
      for t in sweep(42):
        f=lerp(-54.,88.,t)
        width,top,bottom,_=FLOOR(f)
        line=[]
        for h in sweep(4):
          a=m*(pi*.5-.66*cos(pi*t*2.7)+.32*h-.167)
          line.append(cross(j,f,a,top-.91,bottom+.51,width+.76,.59))
        rows.append(line)
      net(c,'Foam groove '+str(m)+' '+k,rows,paint('#E5560B','#923409'),
          reverse=j*m<0,shoe=k)
