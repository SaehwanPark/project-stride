"""05BC–BF. A matching loop around each thigh returns on the shared centre seam."""
from math import pi,sin,cos,exp
from marks import piece,even,cloth,cord,keyline,blend,ease
from lacquer import paint,tone,stroke
from fit_block import pelvis
from push import thigh

LYCRA='#302A2F'
FOLD='#1D191D'
INK='#1C1317'
JOIN=467


def trunk(a,y):
  x,h,z=pelvis(a,y)
  clearance=ease(y,465,423)
  return x*(1-.029*clearance),y,z*(1-.079*clearance)


def waist():
  c=piece('BC Waist')
  rows=[[trunk(2*pi*i/120,blend(t,422,JOIN)) for i in range(120)] for t in even(28)]
  cloth(c,'Waist',rows,paint(LYCRA,FOLD),wrap=True,inward=True,shorts=1)


def shared(u,j):
  if u<=.75:
    x,y,z=trunk(pi*u/.75,JOIN)
    return x*j,y,z
  t=(u-.75)*4
  rear=trunk(pi,JOIN)[2]
  fore=trunk(0,JOIN)[2]
  return 0,JOIN+43.13*sin(pi*t)**.773,blend(.5-.5*cos(pi*t),rear,fore)


def branch(u,y,j):
  a=2*pi*u-pi*.25
  x,h,z=thigh(a,y,j)
  if y<529:
    p,q,r=shared(u,j)
    t=ease(y,JOIN,529)
    h=blend((y-JOIN)/(529-JOIN),q,529)
    x=blend(t,p,x)
    z=blend(t,r,z)
    # Separate the outer sweep from the shorter arc under the seat.
    g=sin((y-JOIN)*pi/(529-JOIN))
    z+=g*ease(z,-8,-54)*(-6.68*ease(abs(x),7,42)+7.41*ease(abs(x),33,0))
    x+=j*2.63*g*ease(abs(x),38,96)
  else:
    h+=ease(y,582,614)*(-5.37*sin(a))
  return x,h,z


def sleeve(j,k,code):
  c=piece(code+' Bike short '+k)
  rows=[]
  for s in even(76):
    rows.append([branch(i/80,blend(s,JOIN,614),j) for i in range(80)])
  o=cloth(c,'Lycra'+k,rows,paint(LYCRA,FOLD,'brush'),wrap=True,inward=j>0,thigh=k)
  def colour(i,l,p):
    x,y,z=p
    gleam=ease(y,482,528)*ease(y,607,569)
    trace=exp(-((abs(x)-75+.09*(y-552))/7.39)**2)
    return tone(LYCRA).lerp(tone('#483C40'),.49*gleam*trace),tone(FOLD)
  stroke(o,rows,colour)
  # Keep a narrow hem. The waist seam above is a shared loop, not an open end.
  line=cord(c,'Short seam'+k,[branch(u,614,j) for u in even(95)],.96,
            paint('#251E22',INK),n=11,thigh=k)
  keyline(c,line,.37,INK)
  lower=[]
  for t in even(5):
    row=[]
    for i in range(80):
      x,y,z=branch(i/80,614,j)
      row.append((blend(.22*t,x,69*j),y-1.36*t,z*(1-.22*t)))
    lower.append(row)
  cloth(c,'Turnunder'+k,lower,paint(INK),wrap=True,inward=j>0,thigh=k)


def seams():
  c=piece('BF Flatlock')
  for a,name in [(0,'Fore'),(pi,'Rear')]:
    pts=[trunk(a,427+40*t) for t in even(34)]
    cord(c,'Welt'+name,pts,.821,paint(INK),shorts=1)
  pts=[shared(.75+.25*t,1) for t in even(66)]
  cord(c,'Gusset',pts,.81,paint(INK),shorts=1)
