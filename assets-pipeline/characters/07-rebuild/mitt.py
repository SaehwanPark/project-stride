"""Short brown cycling-style gloves, cut at the proximal phalanx."""
from math import sin,pi
from mountain import part,LR,sweep,net,trace,FULL,lerp,ease
from midsun import paint
from cotton import DARK,CORD,orange
from grip import palm,pad,ray,RAYS

HIDE='#583327'
PIPE='#301A12'
SHADOW='#351F16'
ACCENT='#7B4530'


def back(j,y,a,d):
  return palm(j,y,a,2.41+d+1.13*ease(y,487.,505.))


def palm_piece():
  c=part('AL','Glove')
  for k,j in LR:
    rows=[]
    for t in sweep(27):
      rows.append([back(j,lerp(455.,507.,t),s*FULL,.0) for s in sweep(42,True)])
    for y,d in [(509.,1.03),(511.,1.55),(513.,.64),(515.,-.34)]:
      rows.append([back(j,y,s*FULL,d) for s in sweep(42,True)])
    wrap=net(c,'Glove '+k,rows,paint(HIDE,SHADOW),ring=True,reverse=j<0,grip=k)
    trace(c,wrap,.71,PIPE)


def wrists():
  c=part('AM','Fastener')
  for k,j in LR:
    rows=[]
    for y,d in [(449.,-.97),(449.,2.12),(450.,2.61),(452.,2.4),
                (460.,2.49),(464.,2.92),(465.,2.13),(465.,.0)]:
      ring=[]
      for s in sweep(42,True):
        a=FULL*s
        x,h,z=back(j,y,a,d)
        ring.append((x,h-2.57*sin(a),z))
      rows.append(ring)
    cuff=net(c,'Strap '+k,rows,paint('#633728',SHADOW),ring=True,reverse=j<0,grip=k)
    trace(c,cuff,.684,PIPE)
    rows=[]
    for y in (450.,451.,459.,460.):
      strip=[]
      for t in sweep(22):
        a=lerp(.46,2.478-.097*abs(y-455.)/5.,t)
        strip.append(back(j,y,a,3.45))
      rows.append(strip)
    tab=net(c,'Tab '+k,rows,paint(HIDE,DARK),reverse=j<0,grip=k)
    trace(c,tab,.473,PIPE)


HEMS={'Thumb':502.,'Index':517.,'Middle':521.,'Ring':519.,'Little':513.}


def stubs():
  c=part('AN','Loops')
  for k,j in LR:
    for name,points in RAYS.items():
      line=ray(name)
      rows=[]
      for t in sweep(16):
        y=lerp(points[0][0],HEMS[name],t)
        extra=1.41+2.04*ease(t,.86,.26)+.36*ease(t,.86,1.)
        rows.append([pad(j,name,line,y,s*FULL,extra) for s in sweep(22,True)])
      rows.append([pad(j,name,line,HEMS[name]-.36,s*FULL,-.17) for s in sweep(22,True)])
      wrap=net(c,name+' loop '+k,rows,paint(HIDE,SHADOW),ring=True,reverse=j<0,grip=k,ray=name)
      trace(c,wrap,.582,PIPE)


def patches():
  c=part('AO','Ember')
  for k,j in LR:
    rows=[]
    for t in sweep(5):
      row=[]
      for s in sweep(32):
        a=pi*.5+lerp(-.83,.83,s)
        y=477.6+sin(pi*s)**.49*(7.18+t*2.38)
        row.append(back(j,y,a,.49))
      rows.append(row)
    net(c,'Ember '+k,rows,orange(),reverse=j<0,grip=k)
    for i in range(2):
      rows=[]
      for t in sweep(11):
        row=[]
        for s in sweep(24):
          h=sin(pi*s)**.5
          a=pi*1.5+lerp(-.884,.796,s)
          y=lerp(474.1+19.*i,485.+16.2*i,t)+3.7*h
          row.append(back(j,y,a,.44+.815*h*sin(pi*t)))
        rows.append(row)
      pad=net(c,f'Palm pad {i} '+k,rows,paint(ACCENT,'#45261A'),reverse=j<0,grip=k)
      trace(c,pad,.356,'#382119')
