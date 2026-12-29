"""An authored light and shadow colour field along each silver lock.

Both fields live on its skin, including the turning strip inside each loop.
They follow the same weights in the race and don't use a screen-space comb.
"""
from functools import cache
from math import exp
from mathutils import Vector
from draft import grid,ink,mix,ticks
from dyes import silk,linear

@cache
def field(base,shade):
  mat=silk(base,shade).copy()
  tree=mat.node_tree
  mixnode=next(n for n in tree.nodes if n.type=='MIX_RGB')
  for i,tag in enumerate(('SatinDark','Satin')):
    read=tree.nodes.new('ShaderNodeVertexColor')
    read.layer_name=tag
    read.location=(-510,-200-195*i)
    tree.links.new(read.outputs['Color'],mixnode.inputs[i+1])
  return mat


@cache
def tone(hexcode):
  return Vector(linear(hexcode))


def bell(u,r):
  return exp(-(u/r)**2)


def weave(group,name,form,glow,base,shade,along=36,across=12,
          outline=.287,flip=False,**labels):
  """form(t,u,upper) returns front or return rail, u from -1 to 1."""
  rows=[]
  fields=([],[])
  for t in ticks(along):
    row=[]
    for upper in [True,False]:
      for s in ticks(across if upper else 4):
        u=(2*s-1)*(1 if upper else -1)
        row.append(form(t,u,upper))
        bright,dark=glow(t,u,upper)
        fields[0].extend(bright)
        fields[1].extend(dark)
    rows.append(row)
  ob=grid(group,name,rows,field(base,shade),join=True,reverse=not flip,caps=True,**labels)
  for label,values in zip(('Satin','SatinDark'),fields):
    data=ob.data.color_attributes.new(name=label,type='FLOAT_COLOR',domain='POINT')
    data.data.foreach_set('color',values)
  if outline:
    contour=ink(group,ob,outline,'#472F59')
    for key,value in labels.items():
      contour[key]=value
  return ob
