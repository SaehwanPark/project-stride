"""Eyes from the 07 X drawing. Lid and iris share a curved aperture."""
from dataclasses import dataclass
from math import sqrt,sin,cos,pi
from mountain import LR,net,part,Stroke,sweep,shade,lerp,ease,unit
from midsun import paint,tone,hues
from peach import onface

INK='#271716'
EDGE='#70412A'
FIRST=11.93
LAST=34.41
UP=Stroke((0.,93.),(.086,89.29),(.29,86.56),(.48,86.05),
          (.71,86.93),(.861,88.53),(1.,90.84))
LOW=Stroke((0.,93.),(.057,96.71),(.24,100.36),(.443,101.97),
           (.6,101.97),(.81,100.71),(.948,96.61),(1.,90.84))


@dataclass(frozen=True)
class Mood:
  close:float=0.
  wink:float=0.
  grin:float=0.
  fight:float=0.
  high:float=0.
  tired:float=0.
  sad:float=0.
  yaw:float=0.
  rise:float=0.


def opening(m,k):
  return 1.-max(m.close,m.wink if k=='L' else 0.)


def rims(m,k,t):
  a=opening(m,k)
  bell=max(0.,sin(t*pi))**.68
  top=UP(t)[0]+(2.27*m.fight-3.04*m.high+6.17*m.tired)*bell
  low=LOW(t)[0]+(.97*m.high-1.93*m.grin-.79*m.fight)*bell
  top+=3.52*(.51-t)*m.fight
  low+=3.52*(.51-t)*m.fight
  shut=94.86-1.68*t+(1.64-5.69*max(m.grin,m.wink))*sin(pi*t)
  return lerp(shut-.17,top,a),lerp(shut+.17,low,a)


def eye(u,v,j,extra):
  swell=.81*shade(u-22.,9.71)*shade(v-94.,10.12)
  return onface(u*j,v,extra+swell)


def whites(m):
  c=part('C','Ivory')
  for k,j in LR:
    surface=[]
    colours=[]
    a=opening(m,k)
    for h in sweep(16):
      row=[]
      for t in sweep(56):
        hi,lo=rims(m,k,t)
        v=lerp(hi,lo,h)
        u=lerp(FIRST,LAST,t)
        row.append(eye(u,v,j,.43-.18*(1.-a)))
        lit=lerp(tone('#B49991'),tone('#FFFEF5'),ease(h,.067,.265))
        colours.append((lit,lit*.92))
      surface.append(row)
    sclera=net(c,'Ivory '+k,surface,paint('#FFFDF6','#E1D8CE','wash'),reverse=j<0)
    hues(sclera,colours)


# The reflected light is painted into the lower iris. White points sit
# above both the shadow of the eyelid and the dark pupil.
NIGHT,TEA,GOLD,APRICOT,RING,BLACK,CATCH=map(tone,
  ['#271514','#8C4120','#E9832B','#FFBE55','#3A1A19','#201315','#FFFEEF'])


def colour(x,y,j):
  radius=x*x+y*y
  inner=lerp(NIGHT,TEA,ease(y,-.41,.43))
  fire=lerp(GOLD,APRICOT,ease(y,.33,.82))
  warm=ease(y-.4*x*x,.21,.43)
  liquid=lerp(inner,fire,warm)
  bloom=ease((x+.07)**2+(y-.79)**2,.123,.04)
  liquid=lerp(liquid,tone('#FFDC7C'),.65*bloom)
  liquid=lerp(liquid,RING,ease(radius,.695,.812))
  pupil=(x/.356)**2+((y+.098)/.551)**2
  liquid=lerp(liquid,BLACK,ease(pupil,1.19,.82))
  pearl=ease((x*j+.412)**2+((y+.453)*1.24)**2,.085,.062)
  speck=ease((x*j-.471)**2+((y+.323)*1.25)**2,.034,.018)
  glint=ease((x*j-.539)**2+((y-.461)*1.2)**2,.026,.009)
  return lerp(liquid,CATCH,max(speck,pearl,.96*glint))


def eyes(m):
  c=part('D','Chestnut')
  for k,j in LR:
    u0=22.13+3.93*m.yaw*j
    v0=93.36-2.34*m.rise
    rows=[]
    paintbox=[]
    a=opening(m,k)
    for q in sweep(44):
      row=[]
      for r in sweep(48):
        x=1.9999*(r-.5)
        y=(2.*q-1.)*sqrt(1.-x*x)
        u=u0+x*(7.18-.74*m.high)
        v=v0+y*(8.83-.91*m.high)
        top,bottom=rims(m,k,(u-FIRST)/(LAST-FIRST))
        v=min(bottom-.02,max(top+.01,v))
        row.append(eye(u,v,j,.786-.13*(1.-a)))
        pigment=colour(x,y,j)
        paintbox.append((pigment,pigment*.94))
      rows.append(row)
    iris=net(c,'Chestnut '+k,rows,paint('#774421','#57311B','wash'),reverse=j<0)
    hues(iris,paintbox)


UPPER=Stroke((0.,.074),(.047,.88),(.25,2.94),(.53,4.12),
             (.694,4.34),(.871,3.93),(1.,2.19))


def upper(m):
  c=part('E','Black tea')
  for k,j in LR:
    a=opening(m,k)
    layers=[]
    for s in sweep(4):
      edge=[]
      for t in sweep(48):
        u=lerp(FIRST-.09,LAST,t)
        v=rims(m,k,t)[0]
        thick=UPPER(t)[0]*(.627+.373*a)
        edge.append(eye(u,v+thick*(s-.771+.377*(1.-a)),j,1.26))
      layers.append(edge)
    net(c,'Sweep '+k,layers,paint(INK),reverse=j<0)
    for tag,t0,t1,tip,high in [('Wing',.797,1.,37.34,-3.04),('Thread',.683,.795,32.26,-5.17)]:
      rows=[]
      for s in sweep(11):
        path=[]
        for t in sweep(18):
          start=lerp(t0,t1,s)
          root=lerp(FIRST,LAST,start)
          h=rims(m,k,start)[0]-UPPER(start)[0]*(.47-.36*s)*(.6+.4*a)
          u=lerp(root,tip-1.64*(1.-a),t)
          y=lerp(h,rims(m,k,t1)[0]+high*(.52+.48*a),t)+.61*sin(pi*t)
          path.append(eye(u,y,j,1.37))
        rows.append(path)
      net(c,tag+' '+k,rows,paint(INK),normal=(j*.63,0.,1.))


def lower(m):
  c=part('F','Edges')
  for k,j in LR:
    a=opening(m,k)
    lines=[('Under',.171,.864,False,.54,'#884734',.21),
           ('Point',.782,1.,False,1.83,INK,.08),
           ('Fold',.054,.812,True,.57,'#B96439',-.4)]
    for name,t0,t1,up,width,hue,dy in lines:
      rows=[]
      for h in (-.5,0.,.5):
        row=[]
        for s in sweep(30):
          t=lerp(t0,t1,s)
          u=lerp(FIRST,LAST,t)
          hi,low=rims(m,k,t)
          sideways=width*ease(s,.05,.91)*a if name=='Point' else 0.
          bulge=(.05+.95*sin(pi*s)**.61)*width*a
          if up:
            v=hi-dy-4.71*a-1.32*sin(pi*s)*a
          else:
            v=low+dy*a-(1.2*s**8 if name=='Point' else 0.)*a
          row.append(eye(u+sideways*h,v+bulge*h,j,1.17 if not up else .49))
        rows.append(row)
      net(c,name+' '+k,rows,paint(hue),normal=(.42*j,0.,1.))


BOW=Stroke((0.,9.72,81.26,.72),(.14,12.1,79.32,1.94),
           (.52,21.17,74.36,2.02),(.72,26.96,73.56,1.22),
           (.88,31.17,74.32,.59),(1.,34.79,76.81,.04))


def bows(m):
  c=part('G','Arches')
  for k,j in LR:
    rows=[]
    for r in [-1.,-.59,.55,1.]:
      row=[]
      for t in sweep(32):
        u,y,w=BOW(t)
        v=y+m.fight*(6.4-9.8*t)-m.high*5.64-m.sad*(6.1-11.2*t)
        v+=1.44*m.tired-1.96*m.grin
        row.append(onface(j*(u+.39*w*r*(1.-t)),v+w*r,.68+.17*(1-r*r)))
      rows.append(row)
    brow=net(c,'Arch '+k,rows,paint('#633322'),normal=(j*.24,0.,1.))
    rim=paint('#351E12')
    brow.data.materials.append(rim)
    for polygon in brow.data.polygons:
      if polygon.index//32!=1:polygon.material_index=1
