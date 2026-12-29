"""Adjust only the assembly at the collar, sleeve head and rear waist."""
import bpy
from grid08 import gate,paper,world,spot,mix


def shoulder(ob):
  band=ob['piece']
  face=band in ('J2','J4','J6')
  sleeve=band in ('J7L','J7R')
  if not (face or sleeve):return
  for v in ob.data.vertices:
    x,t,d=paper(v.co)
    if t>236.:continue
    side=abs(x)
    if face:
      # The top band goes from a circle to an ellipse in a very short
      # distance. Ease that transition on each of the three layers together.
      along=d>0.
      y=184. if along else 173.
      slope=1.112 if along else .623
      fall=.211 if along else .14
      guide=(30.78 if along else 28.39)+slope*(t-y)-fall*(side-20.)
      weight=gate(t,y-2.,y+2.)*gate(t,211.,196.)*gate(abs(d),12.,25.)
      weight*=gate(side,62.,42.)
      raised={'J2':-.92,'J4':-.36,'J6':.11}[band]
      arch=mix(abs(d),guide+raised,weight*.883)
      d=arch if along else -arch
    scale=gate(t,229.,191.)*gate(side,49.,88.)
    drop=scale*2.29
    if sleeve:drop+=gate(t,211.,188.)*3.34
    v.co=world((x,t+drop,d))
  ob.data.update()


def shorts(ob):
  if ob['piece']!='P1' or 'original' in ob:return
  day=ob.data.color_attributes['Satin'].data
  night=ob.data.color_attributes['SatinDark'].data
  for v in ob.data.vertices:
    x,t,d=paper(v.co)
    n=gate(d,4.,-21.)*spot(t-456.,28.)*spot(x,29.)
    i=v.index
    if n>.0001:
      bright=day[i].color
      shade=night[i].color
      night[i].color=tuple(mix(s,b,.806*n) for b,s in zip(bright,shade))


def apply():
  for ob in bpy.context.scene.objects:
    if ob.get('bundle08')=='kit':
      shoulder(ob)
      shorts(ob)
