"""03. Fingertips in the openings below the right sleeve and left strap."""
from math import cos,pi,sin
from drafting import Curve,SIDE,along,drawing,ease,mix,outline,part,pigment,surface
from body import rings,warm,LINER

PALM=Curve([
  (446,130,10,8.2,10.12),(451,131.15,11.08,9.53,11.89),
  (458,132.55,12.31,10,13.1),(466,133.53,13.66,11.14,15.2),
  (475,134.4,14.11,12.46,17.8),(486,136.67,14.35,12.3,19.4),
  (494,138.94,14.64,10.49,20.65),(500,139.53,15.19,9.92,20.41),
  (505,139.35,16.48,9.14,16.34),(509,139,18,5.7,11.79)
])


def base(y,t,j):
  x,d,w,r=PALM(y)
  return j*(x+w*sin(t)*j+cos(t)*1.4*ease(454,477,y)),y+cos(t)*2.21*ease(484,505,y),d+r*cos(t)


def palms():
  for name,j in SIDE.items():
    g=part('03Z0'+('5' if j==1 else '6')+' Palm '+name)
    ob=surface(g,'Grip.'+name,rings(446,509,29,36,lambda y,t:base(y,t,j)),warm(),
               True,True,zone='palm',side=name)
    outline(g,ob,lambda v:mix(-.32,.49,ease(451,463,drawing(v.co)[1])),LINER)

# MCP, PIP and DIP bending centres are recorded on the actual finger.
# The tip curves toward the palm. The thumb leaves the wrist earlier.
DIGITS={
  'Thumb':[
    (134,465,18,6.3),(129,476,23,8.67),(126.2,485,27,7.07),
    (124.15,494.87,29,5.7),(123.69,500,29.3,5.76),
    (124.16,510.5,30,4.55),(124.82,515,30.1,3.78),(125.2,517.8,30,.25)],
  'Index':[
    (140.1,492,28,5.82),(143,503,29.28,6.05),(143.01,513.8,29.86,5.23),
    (142.4,524.2,29.96,5.57),(139.72,530.16,30.2,4.78),
    (135.7,536.9,30.17,4.42),(131.1,543,30.41,3.78),(129,545.31,30.28,.2)],
  'Middle':[
    (140,493,18.4,5.5),(144.07,504.2,18.8,5.98),(144.78,515,19.3,5.16),
    (144.69,526.1,19.16,5.64),(142.11,531.34,19,4.6),
    (137.8,539,18.7,4.71),(133.58,547,18.89,3.87),(131.64,550.27,19,.17)],
  'Ring':[
    (140,491,8.3,6.1),(144.34,502.81,8.77,5.86),(144.47,514.7,8.6,4.97),
    (143.14,523.34,8.8,5.24),(140.61,529.9,8.6,4.6),
    (136.19,536.8,8,4.4),(131,543.2,7.93,3.48),(128.6,545.52,7.71,.17)],
  'Little':[
    (138.88,488.83,.42,5.21),(143.24,498.83,-.34,5.09),(143,506.17,-.74,4.35),
    (141.41,514.82,-.9,4.67),(138.04,520.13,-1,3.99),
    (134.36,525.45,-1,3.91),(129.6,530.91,-1.05,3.26),(127.9,533,-1.08,.19)]
}


def finger(g,token,j,name):
  trace=DIGITS[token]
  fn=Curve([(i,*row) for i,row in enumerate(trace)])
  chain=[u for k in [1,3,5,7] for u in (trace[k][0]*j,*trace[k][1:3])]
  metadata=dict(zone='digit',side=name,digit=token,joints=chain)
  def locus(t,a,pad=0):
    x,y,d,r=fn(t)
    if t>6:
      r=trace[6][3]*(max(.001,1-(t-6)**2))**.49
    dx=fn(t+.29)[0]-fn(t-.29)[0]
    dy=fn(t+.29)[1]-fn(t-.29)[1]
    tilt=dx/max(.01,dy)
    nx=1/(1+tilt**2)**.5
    outward=(r+pad)*sin(a)*j*nx
    return (j*(x+outward),y-tilt*outward,d+(.91*r+pad)*cos(a))
  label=token+'.'+name
  ob=surface(g,label,rings(0,7,42,18,locus),warm(),True,True,**metadata)
  outline(g,ob,lambda v:mix(-.23,.45,ease(0,2,v.index//18*7/42)),LINER)
  direction=.39 if token=='Thumb' else 1.37
  rows=[]
  for u in along(12):
    s=.88*(.05+sin(pi*u)**.44)
    rows.append([locus(mix(5.28,6.62,u),j*(direction+s*(2*v-1)),.17) for v in along(10)])
  surface(g,'Nail.'+label,rows,pigment('#FFE3CA','#EDAC92'),flip=j<0,**metadata)


def thumbs():
  for name,j in SIDE.items():
    g=part('03Z0'+('7' if j==1 else '8')+' Thumb '+name)
    finger(g,'Thumb',j,name)


def fingers():
  for name,j in SIDE.items():
    g=part('03Z'+('09' if j==1 else '10')+' Fingers '+name)
    for token in list(DIGITS)[1:]:
      finger(g,token,j,name)
