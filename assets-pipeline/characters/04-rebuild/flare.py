"""04X05–07. Heel shield, wave and toe wrap, following the dimensions of the last."""
from math import pi,sin,cos,sqrt
from draft import grid,ink,item,mix,ticks,line,Profile,bound
from dyes import silk
from last import LAST,path
from upper import cap

ROSE='#B45A97'
SHADE='#703569'


def fraction(d,h):
  *_,lip,top=LAST(d)
  v=bound((lip+2.1-h)/(lip+2.1-top))
  return (1-v**(1/.544))**(1/2.048)


def heel(j,x,h,offset=.42):
  # Solve the curved rear face for a given width and height.
  low,high=-54.5,-34.4
  s=1 if x>=0 else -1
  for k in range(15):
    d=(low+high)/2
    u=s*fraction(d,h)
    axis=LAST(d)[0]
    test=cap(1,d,u)[0]-axis
    if s*test<abs(x) or LAST(d)[-1]>h:
      low=d
    else:
      high=d
  return j*(x+LAST(high)[0]),h,high-offset


def shield(k,j):
  g=item('X05'+k+' Shield')
  for label,a,b,c,d,material,level in [
    ('Backstay',934.51,971.44,.74,16.41,silk('#E9DBF0','#A183AD'),.55),
    ('Triangle',939.21,970.53,.62,13.41,silk('#8F4078','#612A60'),1.04)]:
    rows=[]
    for t in ticks(26):
      w=mix(c,d,t**.851)
      rows.append([heel(j,w*(2*s-1),mix(a,b,t)+.933*(2*s-1)**2,level)
                   for s in ticks(32)])
    grid(g,label+k,rows,material,reverse=j<0)
  path=[heel(j,(t*2-1)*16.47,970.91,.798) for t in ticks(32)]
  line(g,'BackLip'+k,path,.46,silk('#703760'),count=6)


# Depth, centre row and half-width of the silk strip on either side.
SWEEP=Profile(
  (-44.2,943.52,.39),(-38.8,951.46,2.16),(-29.14,956.77,3.44),
  (-15.54,956.08,3.96),(-2.34,955.36,4.81),(10.32,958.18,5.51),
  (29,969.27,4.67),(43,974.19,3.96),(58.43,973.23,2.54),
  (72.7,972.05,.29))


def wave(k,j):
  g=item('X06'+k+' Inlay')
  for side in [-1,1]:
    rows=[]
    for t in ticks(67):
      d=mix(-44.2,72.7,t)
      y,r=SWEEP(d)
      rows.append([cap(j,d,side*fraction(d,y+r*(2*u-1)),.857) for u in ticks(9)])
    ob=grid(g,'Wave'+str(side)+k,rows,silk(ROSE,SHADE),reverse=side*j>0)
    path=[row[0] for row in rows]
    line(g,'Strand'+str(side)+k,path,.274,silk('#7D4168'),count=5)


def guard(k,j):
  g=item('X07'+k+' Toe')
  rows=[]
  for t in ticks(17):
    row=[]
    for s in ticks(46):
      v=2*s-1
      h=mix(979.76+12.04*v*v,993.88+4.56*v*v,t)
      d=90.32-(6.89 if v<0 else 9.11)*v*v-1.116*t
      x=(111.4+18.9*v)*j
      row.append((x,h,d))
    inset=[(x*.97+j*111.4*.03,h-.68,d-6.16) for x,h,d in row[::-1]]
    rows.append(row+inset)
  tip=grid(g,'ToeWrap'+k,rows,silk('#843577','#491943'),reverse=j>0,rubber=True,join=True,caps=True)
  ink(g,tip,.373,'#361433')
  seam=[]
  for t in ticks(2):
    seam.append([cap(j,mix(71.3,74.91,t),1.991*s-.996,.64) for s in ticks(36)])
  grid(g,'ToeJoin'+k,seam,silk('#F1E7F3','#C9ADC8'),reverse=j>0)
