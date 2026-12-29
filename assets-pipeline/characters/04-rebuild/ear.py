"""Ren. The upper rim tilts away from the long temple lock."""
from math import pi,cos,sin

from draft import PAIR,Profile,bezier,grid,ink,item,line,ticks
from dyes import silk

RINGS=Profile(
 (0,.96),(.27,.86),(.49,1.13),(.69,1.59),(.79,2.23),
 (.91,1.88),(1,1.01),(1.06,-.15),(1.12,-3.24),(1.24,-6.41))


def helix(j,x,y,z):
  return (j*(33.15+.53*x+.848*z-.096*y),127.59+y,5.53-.848*x+.53*z+.116*y)


def draw():
  group=item('B Ear')
  for key,j in PAIR.items():
    sections=[]
    for radius in [.012,.23,.38,.51,.6,.71,.8,.87,.93,.97,.993,1]:
      row=[]
      for t in ticks(46,True):
        a=2*pi*t
        y=sin(a)*10.64*radius
        x=cos(a)*6.65*radius*(1-.25*sin(a))-.039*y
        row.append(helix(j,x,y,RINGS(radius)[0]))
      sections.append(row)
    for r,depth in ((.87,-2.19),(.48,-5.72),(.02,-7.15)):
      sections.append([helix(j,6.2*cos(2*pi*t)*r,10.5*sin(2*pi*t)*r,depth)
                       for t in ticks(46,True)])
    shell=grid(group,'Pinna.'+key,sections,silk('#FFD8CC','#DB9283'),
               join=True,reverse=j<0,caps=True)
    shell.data.materials.append(silk('#F9B6A3','#CF8274'))
    for f in shell.data.polygons:
      if f.index//46<=4:
        f.material_index=1
    ink(group,shell,.389,'#662F3A')
    for label,trace,thick,shade in [
      ('Fold',[(-3.86,-2.1,1.61),(-2.9,-8.63,1.81),(5.61,-5.74,2.26),
               (4.12,-2.1,1.64)],.53,'#9C4B4C'),
      ('Arch',[(-3.33,-.35,1.15),(2.36,-2.29,.99),(2,3.92,1.32),
               (-2.47,4.55,1.51)],.39,'#AA6463'),
      ('Rim',[(3.11,-7,2.11),(5.11,-5.54,2.52),(5.81,-3.45,2.44)],
       .395,'#FFF1E4')]:
      q=ticks(18)
      line(group,label+'.'+key,[helix(j,*bezier(trace,t)) for t in q],
           thick,silk(shade),widths=[.01+sin(pi*t)**.67 for t in q])
