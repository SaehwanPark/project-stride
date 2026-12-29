"""Head stages on the four-view original. +90 degrees points to image left."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from mountain import begin
from porch import archive,board,task
import peach,umber,breathline
from umber import Mood as E
from breathline import Speech as M

FACES={
  'quiet':(E(),M()),
  'smile':(E(grin=.16),M(13.56,127.36,3.22)),
  'laugh':(E(close=1.,grin=.92),M(16.78,124.71,2.94,12.91,.845,.19,.52)),
  'serious':(E(fight=.81),M(7.11,126.13,-.81)),
  'startled':(E(high=1.),M(5.52,124.53,-1.41,11.7,.77,.0,.82)),
  'sorry':(E(tired=.13,sad=1.),M(12.3,125.51,-1.64,4.5,.31,.11,.2,.74)),
  'wink':(E(wink=1.,grin=.66),M(14.5,124.82,3.31,4.72,.37,.27,.41,.63)),
  'blow':(E(close=1.,sad=.44),M(3.76,125.86,-.38,5.7,.26,.0,.95)),
  'winded':(E(tired=.79,sad=.73),M(10.5,124.61,-1.84,7.96,.72,.27,.82)),
  'climb':(E(fight=.21,rise=.87),M(7.81,126.51,-1.6,.03)),
  'bound':(E(fight=.52,rise=.15),M(8.5,126.05,-1.24,2.3,.241,.83,.093)),
  'draw':(E(fight=.28),M(5.12,124.82,-.3,5.3,.36,.14,.44))
}


def make(stage,mood):
  look,words=FACES[mood]
  peach.shape(words.jaw)
  if stage=='chin':return
  import shells
  shells.curves()
  if stage=='ear':return
  umber.whites(look)
  if stage=='white':return
  umber.eyes(look)
  if stage=='eyes':return
  umber.upper(look)
  if stage=='upper':return
  umber.lower(look)
  if stage=='lids':return
  umber.bows(look)
  if stage=='brow':return
  import flint
  flint.fleck()
  if stage=='nose':return
  breathline.shape(words)
  if stage=='smile':return
  breathline.teeth(words)
  if stage=='teeth':return
  if stage=='face':return
  raise KeyError(stage)


def expressions(path):
  import bpy
  from math import radians
  from mathutils import Matrix
  from mountain import xyz,SCALE
  from porch import render
  w,h=152.*SCALE,144.*SCALE
  for i,key in enumerate(FACES):
    previous=set(bpy.context.scene.collection.children)
    make('face',key)
    rotate=Matrix.Rotation(radians([0.,-21.,0.,31.,-17.,0.,7.,-30.,0.,16.,-32.,46.][i]),4,'Z')
    loc=Matrix.Translation(((i%4-1.5)*w,0.,(1.-i//4)*h))
    frame=loc@rotate@Matrix.Translation(-xyz((0.,88.,-6.)))
    for group in set(bpy.context.scene.collection.children)-previous:
      group.name=key+' '+group.name
      for ob in list(group.objects):
        ob.matrix_world=frame
        ob.name=key+' '+ob.name
  render(path,1224,870,4.*w,3.*h)


def build(path,stage,mood='quiet',what=''):
  begin()
  if stage=='chart':return expressions(path/'chart.png')
  make(stage,mood)
  if what=='parts':archive(path,stage,True)
  board(path/(stage+'.png'),[0.,34.45,-45.,90.],(0.,88.,-6.),(158.,150.),px=329)


if __name__=='__main__':task(build)
