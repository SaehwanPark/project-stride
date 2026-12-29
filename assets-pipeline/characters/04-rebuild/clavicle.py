"""04T01. Ren holds her neck long above a sloping clavicle."""
from math import exp,pi,sin,cos
from draft import Profile,grid,ink,item,line,ticks,bezier,PAIR,fade,mix
from dyes import silk
from silver import field,tone

# Half-width, center, anterior and posterior extents, traced in sections.
CUT=Profile(
  (128,10.4,4,17.44,-6),(140,15.29,4.29,19.33,-10.73),
  (151.16,16.72,4.07,19.91,-13.41),(161.6,16.94,3.29,19.02,-14.26),
  (173.6,17.34,1.44,17.88,-16.59),(182.8,18.13,-.49,17.55,-20.59),
  (189,20.41,-3.58,18.12,-26.17),(194,28.24,-5.34,19.3,-32.84),
  (199,45.19,-6.49,21.02,-37.54),(204,65.63,-7.77,24.06,-41.93),
  (211,75.85,-6.87,28.04,-44.97),(218,75.43,-5.16,31.27,-47),
  (224,69.81,-4.43,36.98,-47.21),(232,58.19,-6.12,37.39,-46.75),
  (241,52.44,-7.71,39.41,-40.19))


def chest(h,a):
  radius,ax,front,back=CUT(h)
  x=radius*sin(a)
  c=cos(a)
  end=front if c>0 else back
  d=ax+(end-ax)*abs(c)**.84
  if c>0:
    # Taper the hollow between the tendons and open toward the shoulders.
    ridge=1.62*exp(-((abs(x)-6-.549*(189-h))/2.73)**2-((h-186)/13.61)**2)
    cleft=2.33*exp(-(x/7.32)**2-((h-201.48)/4.51)**2)
    blade=2.75*exp(-((h-204+.184*abs(x))/3.33)**2-((abs(x)-16)/17)**2)
    d+=c*(ridge-cleft+blade)
  return (x,h,d)


def draw():
  from math import asin
  g=item('T01 Neck')
  rows=[[chest(h,2*pi*s) for s in ticks(60,True)]
        for h in [128+59*t for t in ticks(20)[:-1]]+[187+54*t for t in ticks(34)]]
  ob=grid(g,'Stem',rows,field('#FFDCCF','#E79E90'),join=True,caps=True,reverse=True)
  for name,base,low in [('Satin','#FFDCCF','#E69F90'),('SatinDark','#E79E90','#C5796D')]:
    colours=[]
    for row in rows:
      for x,h,d in row:
        depth=fade(-16,22,d)
        shade=fade(185+depth*2,154+depth*11+abs(x)*.28,h)
        colours.extend(mix(tone(base),tone(low),shade))
    layer=ob.data.color_attributes.new(name=name,type='FLOAT_COLOR',domain='POINT')
    layer.data.foreach_set('color',colours)
  ink(g,ob,.446,'#672E3E')
  for k,j in PAIR.items():
    for label,sketch,r in [
      ('Collarbone',[(3.3,205),(10.47,201.67),(21.16,201.42),(27.16,199)],.46),
      ('Tendon',[(15.94,171.55),(10.11,190.19),(7.3,198.04)],.296)]:
      points=[]
      widths=[]
      for t in ticks(16):
        x,h=bezier(sketch,t)
        x,h,d=chest(h,asin(j*x/CUT(h)[0]))
        points.append((x,h,d+.122))
        widths.append(.029+sin(pi*t)**.722)
      line(g,label+k,points,r,silk('#C27A74'),widths=widths)
