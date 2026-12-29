"""Profile accent, vermilion line and short breaths. Static sculpt variants."""
from math import exp, sqrt

import bpy

from atelier import CHIN, FACE, rail, swatch
from linework import band, stroke


def nose():
  def sit(x,y):
    return 1.38
  for side in (-1, 1):
    mark = [(1.4,196.2,196.4),(3.1,193.8,195.4),(4.9,192.7,194.1),(6.7,193.1,193.3)]
    band('02H Profile','Notch',side,mark,swatch('Warm.line','#984c34'),sit,cols=10)
  gleam = [(0.38,185,186.6),(1.7,174,187.5),(2.5,178,187.4),(3.45,186,186.5)]
  band('02H Profile','Ridge',1,gleam,swatch('Ridge','#ffda9f'),sit,cols=12,rows=6)
  mark = [(3.0,185,185.6),(4,181,188),(5,187,190),(7.4,191.8,192.5)]
  band('02H Profile','Alar',-1,mark,swatch('Alar','#e68a5b'),sit,cols=10,rows=4)


def width(how):
  return 14.7 - how.breath*(5.95 - 1.6*how.alert) + how.joy*13.8 + how.smile*7.6 + how.grit*7.5


def lips(how,t):
  a = abs(t)
  seam, weight = rail([(0,211.9,1.27),(.3,211.3,1.57),(.67,211.9,1.18),
                       (.91,212.5,1.55),(1,213.2,.2)],a)
  seam += (1 - 6.8*t*t - 0.9*t) * how.smile
  w = sqrt(max(0,1-t*t))
  high = (1 - how.breath - how.joy - how.grit)*seam
  high += (212.8 - (6.2 + 2.8*how.alert)*w) * how.breath
  high += (205.5 - 3.1*w) * how.joy + (214.1-6.3*w)*how.grit
  gap = ((10.8 + 6.1*how.alert)*w)*how.breath + (23.2*(1-t*t))*how.joy + 9.3*w*how.grit
  return high - weight*.48, high + gap + weight*.52


def border(how):
  length = width(how)
  outline = swatch('Sepia','#783326')
  def cut(x):
    return lips(how,x/length)
  def seat(x,y):
    return 0.95
  stroke('02I Lips','Contour',1,(-length,length,cut),outline,seat,cols=48,rows=10)
  _,bottom = cut(0)
  chin = [(x, bottom+y, bottom+z) for x,y,z in
          [(-6,5,5.3),(-2,5.3,7.9),(0,5.5,8.05),(3,5.15,7.3),(6,5,5.3)]]
  band('02I Lips','Chin',1,chin,swatch('Vermilion','#ce7248'),seat,cols=16)
  gleam = [(0.8,bottom+3.1,bottom+3.2),(4,bottom+2.0,bottom+3.3),
           (7,bottom+1.9,bottom+2.1)]
  band('02I Lips','Bow',1,gleam,swatch('Bow','#ffd298'),seat,cols=12)


def interior(how):
  """Subdivide the opening, including its outline, without a floating tooth strip."""
  length = width(how)
  aperture = how.breath + how.joy + how.grit
  def inner(name, radius, paint, rise, bounds):
    def rim(x):
      t = x / length
      a,b = lips(how,t)
      d,e = bounds(t)
      mid = (a+b)*.5
      s = min(1,max(0,aperture*2))
      return mid + (b-a)*(d-.5)*s, mid + (b-a)*(e-.5)*s
    stroke('02J Breath', name, 1, (-radius*length,radius*length,rim),
           paint,lambda x,y: rise,cols=44,rows=8)
  def inside(t):
    return 0.1, 0.93
  inner('Cavity.mouth',.94,swatch('Burgundy','#541f22'),1.28,inside)
  def tongue(t):
    return 0.48 + 0.32*t*t, 0.91
  inner('Tongue',.78,swatch('Rose','#e97c65'),1.6,tongue)
  def tooth(t):
    return 0.1, 0.17 + 0.08*how.joy + .7*how.grit - 0.08*t*t
  inner('Enamel',.82+0.1*how.grit,swatch('Pearl','#fff5e4'),1.91,tooth)
  def part(t):
    depth = how.grit * max(0,(abs(t)-.36)/.55)
    at = 0.56 + 0.05*abs(t)
    return at - .085*depth, at + .085*depth
  inner('Bite',.91,swatch('Bite','#c58065'),2.16,part)


def set_jaw(how):
  """Lower-chin arc and lip corners follow a mouth opening in profile."""
  if not (how.breath or how.joy or how.grit):
    return
  for obj in bpy.context.scene.objects:
    if obj.get('part','')[:3] not in ('02A', '02I', '02J'):
      continue
    for v in obj.data.vertices:
      ahead = -v.co.y/FACE
      y = 243 - (v.co.z-CHIN)/FACE
      if y <= 196 or ahead < 24:
        continue
      x = abs(v.co.x/FACE)
      hinge = min(1,max(0,(ahead-24)/56))
      drop, = rail([(196,0),(206,0),(215,.32),(226,.95),(240,1)],y)
      opening = (3.4*how.breath + 6.2*how.joy + 1.4*how.grit)*drop*hinge
      v.co.z -= FACE*opening
      # Corner rolls back while the centre retains the shape of the exhale.
      bend = (1-exp(-(x/6.2)**2))*exp(-(x/28)**2)
      tuck = how.breath * exp(-((y-213)/7.8)**2)*(1.85 + 5.9*bend)
      crown = how.breath * exp(-((y-221)/4.2)**2 - (x/9)**2)
      v.co.y += FACE*(0.35*opening + (tuck-2.4*crown)*hinge)
    obj.data.update()
