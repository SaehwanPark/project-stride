"""Small nail beds and muscle accents projected onto Aoi's actual surfaces."""
from math import sin, pi
import bpy
from mathutils import Vector

from atelier import UNIT, grid, paper, rail, spans, swatch


def nail(side,index,finger,sections):
  thumb = index == 0
  _,_,_,_,_,_,p,q,r,_ = sections
  y0,y1 = p[0]-1,r[0]-.6
  tag = finger.name+'.nail'
  paint = swatch('Peach','#ffd1a5','#da885f')
  rows = []
  for t in spans(7):
    y = y0 + (y1-y0)*t
    x,d,w,h,_ = rail(sections,y)
    half = (w if thumb else h)*(.33+.36*sin(pi*t)**.55)
    row = []
    for s in spans(5):
      offset = (2*s-1)*half
      if thumb:
        origin = paper(side*(x+offset),y,100)
        normal = Vector((0,-1,0))
      else:
        origin = paper(side*199,y,d-offset)
        normal = Vector((side,0,0))
      hit,point,n,_ = finger.ray_cast(origin,-normal)
      assert hit, (tag,t,s)
      row.append(point+n*UNIT*.22)
    rows.append(row)
  return grid(finger['part'],tag,rows,paint,reverse=side < 0)


def brush(host,side,mark,shape,color,*,rear=False):
  # The drawing axes remain fixed. Intersect each strip with the sculpt first.
  rows = []
  n = Vector((0,1 if rear else -1,0))
  for t in spans(22):
    y = shape[0][0] + (shape[-1][0] - shape[0][0])*t
    start,stop = rail(shape,y)
    row = []
    for u in spans(5):
      x = (start+(stop-start)*u)*side
      hit,point,normal,_ = host.ray_cast(paper(x,y,0)+n*0.4,-n)
      if not hit:
        raise ValueError((mark,x,y))
      row.append(point + normal*UNIT*.27)
    rows.append(row)
  tag = mark+'.'+('L' if side==1 else 'R')
  return grid(host['part'],tag,rows,color,reverse=(side<0)!=rear)


def lateral(host,side,name,shape,color):
  aim = Vector((side,0,0))
  rows = []
  for t in spans(18):
    y = shape[0][0]+(shape[-1][0]-shape[0][0])*t
    a,b = rail(shape,y)
    row = []
    for u in spans(5):
      hit,p,n,_ = host.ray_cast(paper(side*235,y,a+(b-a)*u),-aim)
      if not hit:
        raise ValueError((name,y,u))
      row.append(p+n*UNIT*.27)
    rows.append(row)
  return grid(host['part'],name+'.'+('L' if side==1 else 'R'),rows,color,reverse=side>0)


def highlights():
  light = swatch('Honey','#ffcc92','#dc855b')
  warm = swatch('Gold.skin','#ffc185','#d17b52')
  fold = swatch('Soft.crease','#e28b57','#b0593d')
  deep = swatch('Elbow.fold','#c16a40','#9c452e')
  top = bpy.data.objects['Aoi.upper']
  for s in (-1,1):
    shin = bpy.data.objects['Quadriceps.' + ('L' if s>0 else 'R')]
    brush(top,s,'Chin.shade',[(126,0,19),(143,0,20.6),(155,0,15.2),
                             (167,0,4.2),(169,0,.1)],deep)
    lateral(top,s,'Acromion',[(190,1,1.1),(197,-6,8.5),(205,-5,6.1),(219,2,2.1)],warm)
    lateral(top,s,'Triceps.fold',[(223,-18,-17.9),(237,-15,-7),
                                (245,-9,2),(258,0,.1)],fold)
    lateral(shin,s,'Outer.thigh',[(526,58,58.1),(537,48,62),
                                (554,40,56),(588,35,35.1)],warm)
    lateral(shin,s,'Gastrocnemius',[(704,-8,-7.9),(721,-14,-4),
                                   (741,-10,1),(760,0,.1)],warm)
    brush(top,s,'Deltoid',[(193,76,76.1),(196,74,86),(201,78,89),(213,87,88)],light)
    brush(top,s,'Cuff',[(223,75,75.1),(235,78,84),(241,82,92),(254,94,94.1)],fold)
    brush(top,s,'Biceps',[(258,96,96.2),(271,97,103),(287,103,106),
                          (299,108,108.1)],warm)
    brush(top,s,'Elbow',[(307,108,108.1),(327,104,112),(333,102,107),
                         (349,101,101.1)],fold)
    brush(top,s,'Elbow.inner',[(329,105,105.1),(337,101.9,105),
                               (351,100,100.1)],deep)
    brush(top,s,'Radius',[(350,127,127.1),(365,124,136),(379,132,137),
                          (403,142,142.1)],warm)
    brush(top,s,'Shoulder.back',[(216,86,86.1),(230,76,89),
                                 (236,74,83),(252,70,70.1)],fold,rear=True)
    brush(top,s,'Triceps',[(246,92,92.1),(261,91,99),(288,101,101.1)],warm,rear=True)
    brush(top,s,'Neck.line',[(156,18.4,18.5),(169,12,17),(187,7,7.1)],fold)
    brush(top,s,'Collar',[(184,30,30.1),(187,9.7,25),(190,7.4,7.5)],fold)
    brush(shin,s,'Quadriceps.light',[(529,63,64),(539,56,67),
                                    (557,57,64),(586,60.4,60.5)],warm)
    brush(shin,s,'Medialis',[(596,39,39.2),(620,43,48),(633,50,57),
                             (646,58,58.1)],fold)
    brush(shin,s,'Lateralis',[(602,84,84.1),(617,82,87),
                              (626,76,87.2),(644,71.6,71.7)],fold)
    brush(shin,s,'Patella',[(642,64,64.1),(648,60,72),(653,62,71),
                            (657,68,68.1)],light)
    brush(shin,s,'Knee.fold',[(657,52,52.3),(664,52.7,58.5),
                             (668,57.2,62),(681,62.2,62.4)],fold)
    brush(shin,s,'Tibia',[(685,75,75.1),(711,81,89.2),(734,90,97.3),
                          (773,95,95.1)],warm)
    brush(shin,s,'Soleus',[(693,90,90.1),(722,89,99.3),
                           (742,89,93),(767,87,87.1)],warm,rear=True)
    brush(shin,s,'Fossa',[(629,63,63.1),(653,71,77),(671,62,66),
                          (680,59,59.1)],fold,rear=True)
