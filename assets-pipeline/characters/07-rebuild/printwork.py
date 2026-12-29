"""Colour boundaries are part of the shirt. Both sides climb to viewer right."""
from math import pi,cos,sin,copysign
from mountain import net,sweep,lerp
from cotton import cloth,cream
from midsun import paint

# Ridge coordinates on the front and back halves of the shirt.
RIDGES=(
  (-1.571,.694,.794,.843,.909),
  (-1.247,.837,.914,.924,.943),
  (-.767,.755,.85,.901,.931),
  (-.322,.674,.796,.892,.929),
  (-.163,.694,.742,.829,.892),
  (.334,.532,.637,.663,.773),
  (.466,.552,.61,.695,.781),
  (.83,.461,.564,.623,.702),
  (1.097,.543,.627,.686,.778),
  (1.318,.596,.687,.761,.839),
  (1.571,.694,.794,.843,.909))


def peaks(c,dyed):
  lines=[]
  stripes=[]
  for half in range(2):
    for first,last in zip(RIDGES,RIDGES[1:]):
      for r in sweep(max(4,round((last[0]-first[0])*24)),True):
        a,*stops=[lerp(i,j,r) for i,j in zip(first,last)]
        a=pi*(a/3.142+half)
        contour=[0.,*stops,.957]
        trail=[]
        tags=[]
        for n,steps in enumerate([46,10,8,8,8]):
          for s in sweep(steps,True):
            t=lerp(contour[n],contour[n+1],s)
            trail.append(cloth(t,a))
            tags.append(n)
        lines.append(trail+[cloth(.957,a)])
        stripes.append([abs(x)<83. and y<209. and -17.<f<4. and abs(x)>32. for x,y,f in lines[-1]])
  ob=net(c,'Vanilla',list(zip(*lines)),cream(),ring=True,shirt=True)
  for day,dusk in [('#F26C21','#B84218'),('#FF8726','#CF4712'),('#C74C11','#942C0C'),('#EF691F','#B0390D')]:
    ob.data.materials.append(paint(day,dusk))
  ob.data.materials.append(paint('#FF7516','#CA460E'))
  for face in ob.data.polygons:
    j,i=divmod(face.index,len(lines))
    side=(i+1)%len(lines)
    count=sum((stripes[q][r] for q in (i,side) for r in (j,j+1)))
    if count>=2:face.material_index=5
    elif dyed:face.material_index=tags[j]
  return ob


def cloth_ink(x,y,face):
  from math import asin
  # Invert the pattern in the chest area. Clockwise on both halves.
  a=face*pi+asin(x/80.)
  t=.37+(y-251.)/227.
  for _ in range(5):
    u,v,f=cloth(t,a)
    t+=(y-v)*.00427
    a+=(x-(-1)**face*u)/77.
  return cloth(t,a,.774)


def bib():
  from mountain import part
  c=part('AE','Seven')
  ink=paint('#643720','#4B2417')
  for face,side,y in [(0,'Front',252.),(1,'Back',249.)]:
    def spot(x,h):
      return cloth_ink(x-h*.204,h+y,face)
    rows=[]
    for depth in sweep(4):
      loop=[]
      for t in sweep(68,True):
        a=t*2.*pi
        def soft(r):return copysign(abs(r)**.704,r)
        x=-18.+(7.2+10.35*depth)*soft(sin(a))
        h=-(17.86+9.42*depth)*soft(cos(a))
        loop.append(spot(x,h))
      rows.append(loop)
    net(c,side+' 0',rows,ink,ring=True,normal=(0.,0.,(-1)**face),shirt=True)
    for label,t1,t2,lo,hi in [('bar',-27.2,-17.79,1.6,34.3),('stem',-17.79,27.2,22.51,34.3)]:
      rows=[]
      for t in sweep(6 if label=='bar' else 21):
        h=lerp(t1,t2,t)
        offset=23.2*t if label=='stem' else 0.
        rows.append([spot(lerp(lo,hi,s)-offset,h) for s in sweep(16)])
      net(c,side+' 7 '+label,rows,ink,shirt=True)
