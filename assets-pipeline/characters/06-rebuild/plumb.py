"""06. Take horizontal sections from the front and the left-facing profile.
Unit is a pixel on the concept sheet. Fore is relative to the line x=677.
"""
from math import sin,cos,exp,pi,sqrt
from tracing import TAU,Rows,unit,weave,mix,ramp,border,span,BOTH
from colours import dye
from melon import DERMIS,TAN,INK

COLUMNS=Rows([(92.5,21.1,13.12,-29.5),(109.4,23.08,18.76,-30.62),
              (127.6,20.45,14.95,-28.79),(143.26,19.74,13.43,-29.54),
              (151.6,22.83,12.11,-31.19),(160.8,34.41,10.06,-34.38),
              (171.09,56.42,18.34,-34.96)])


def bell(delta,r):
  return exp(-(delta/r)**2)


def roundel(az,w,front,back,y,centre=0.):
  return centre+w*sin(az),y,(front+back)*.5+(front-back)*cos(az)*.5


def throat():
  c=unit('V Neck')
  lines=[]
  for t in span(41):
    y=mix(92.5,171.09,t)
    w,lead,nape=COLUMNS(y)
    row=[]
    for p in span(48,True):
      az=p*TAU
      x,_,z=roundel(az,w,lead,nape,y)
      scm=bell(abs(x)-13.+(y-127)*.179,4.51)*ramp(.1,.6,cos(az))
      row.append((x,y,z+.76*scm))
    lines.append(row)
  skin=weave(c,'Neck',lines,dye(DERMIS,TAN),circ=True)
  border(c,skin,.57,INK)


# Width, centre seam in front, spine at rear, lateral seam in profile.
RIB=Rows([(144.6,19.32,13.46,-29.69,-6.03),
          (153.05,25.41,11.47,-32.12,-7.65),
          (162.58,45.85,14.41,-36.21,-9.98),
          (168.74,66.71,19.71,-39.83,-12.67),
          (179.76,72.68,31.82,-44.61,-15.1),
          (194.55,69.95,52.8,-47.27,-13.06),
          (207.87,66.26,69.35,-46.73,-8.41),
          (223.8,65.86,78.36,-43.41,-4.26),
          (233.24,65.01,79.59,-40.17,-.46),
          (246.48,62.1,75.73,-34.54,3.33),
          (259.58,58.46,68.21,-27.09,8.59),
          (276.75,52.28,67.55,-20.67,13.31),
          (298.19,44.52,63.14,-16.92,17.6),
          (320.65,45.91,59.21,-20.43,18.61),
          (336.97,53.66,58.6,-27.58,18.46)])


def chest(az,y):
  w,front,back,seam=RIB(y)
  q=cos(az)
  x=w*sin(az)
  z=mix(seam,front if q>0 else back,abs(q))
  if q>0:
    rise=bell(y-231.,31.6)*bell(abs(x)-32,24.5)
    z+=q*(12.51*rise-2.11*bell(x,14.31)*bell(y-241,18))
    z-=2.38*bell(y-261.-.013*abs(x)**1.86,5.72)*q
    z+=1.84*bell(y-177+.14*abs(x),2.81)*q
  else:
    z+=q*(2.1*bell(y-196,31)*bell(abs(x)-29,15)-2.33*bell(x,7))
  if y<174.:
    width,tip,rear=COLUMNS(y)
    ax,_,azp=roundel(az,width+1.18,tip+1.12,rear-1.12,y)
    ease=ramp(165.,173.97,y)
    x=mix(ax,x,ease)
    z=mix(azp,z,ease)
  return x,y,z


def dummy(c,title,levels,section,slices=64,edge=.58,**flags):
  body=weave(c,title,[[section(p*TAU,y) for p in span(slices,True)] for y in levels],
             dye('#79868C','#515663'),circ=True,pattern=True,**flags)
  border(c,body,edge,'#1B2531')


def trunk():
  c=unit('W Chest')
  dummy(c,'Base layer',[mix(144.6,336.97,t) for t in span(79)],chest,84)


# Arms hang free of the rib cage. Radius and width part company near the wrist.
REACH=Rows([(168.1,59.81,-13.43,3.2,8.31),(173.5,69.91,-13.76,12.89,16.6),
            (184.86,77.93,-14.46,14.83,23.4),(202,80.18,-14.42,19.46,25.72),
            (224.11,82.8,-12.38,19.57,25.68),(239.85,85.68,-10.54,19.24,24.14),
            (264.16,90.01,-5.16,20.91,23.57),(284.47,96.04,-1.97,18.3,22.71),
            (299.1,102.63,4.17,17.93,23.84),(316.07,111.06,10.06,22.64,25.96),
            (331.61,116.67,14.34,22.86,25.11),(347.88,121.78,16.36,21.21,21.8),
            (369.09,132.61,17.68,16.26,18.53),(392.42,145.26,18.74,11.8,15.31),
            (406.8,152.09,21.12,11.45,14.6),(413.41,154.72,21.9,10.89,14.18)])


def arm(j,az,y,extra=0.):
  mid,z,w,d=REACH(y)
  s,q=sin(az),cos(az)
  elbow=bell(y-292.6,9.36)
  radius=w+extra-.96*elbow*max(-s,0)
  front=d+extra-1.61*elbow*max(q,0)
  return j*(mid+radius*s),y,z+q*front


def reach():
  c=unit('Z Arms')
  for k,j in BOTH:
    dummy(c,'Base sleeve '+k,[mix(168.1,413.41,p) for p in span(74)],
          lambda a,y:arm(j,a,y),48,flip=j<0)
