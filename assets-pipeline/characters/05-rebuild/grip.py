"""Dorsal plane, thenar pad and five separate rays for the closing hand."""
from math import pi,sin,cos,exp
from mathutils import Vector
from marks import Rail,even,soft,ease,blend,path,cloth,cord,piece,keyline
from lacquer import paint,tone,stroke
from power import SKIN,SHADE,EDGE

# Centre, palm thickness, breadth, obliquity.
ROOT=Rail([(471,170.96,1.43,9.88,11.21,.04),(478,172.17,2.7,11.42,13.72,.099),
           (488,174.77,3.9,12.34,15.93,.193),(501,177.45,4.3,12.74,19.21,.256),
           (514,179.81,3.44,11.64,20.61,.296),(522,181.13,2.37,10.41,21.03,.353),
           (528,181.27,2.56,9.32,19.21,.37),(533,180.71,2.76,5.29,15.41,.41),
           (536,179.24,3.21,.81,8.71,.44)])


def pad(angle,y,j):
  x,z,d,w,a=ROOT(y)
  along=soft(cos(angle),.796)
  back=soft(sin(angle),.844)
  pad=exp(-((y-505)/13.41)**2-((along-.6)/.433)**2)
  width=d*back-3.52*pad*ease(back,.11,-.51)
  knuckles=sum(exp(-((along-t)/.157)**2) for t in (-.773,-.268,.278,.744))
  width+=knuckles*ease(back,.11,.71)*ease(y,499,523)*1.042
  return j*(x+width*cos(a)-w*along*sin(a)),y,z+w*along*cos(a)+width*sin(a)


def palm(side,j,label):
  c=piece(label+' Palm '+side)
  rows=[[pad(2*pi*i/49,471+65*t,j) for i in range(49)] for t in even(43)]
  o=cloth(c,'Fist'+side,rows,paint(SKIN,SHADE,'brush'),inward=j>0,wrap=True,seal=True,hand=side)
  def colour(i,k,p):
    inside=ease(sin(2*pi*k/49),.21,-.8)*ease(p[1],480,498)
    return tone(SKIN).lerp(tone('#D98754'),inside),tone(SHADE).lerp(tone('#9C4A2E'),inside)
  stroke(o,rows,colour)
  keyline(c,o,.467,EDGE)


# In full-scale drawing coordinates. Joints remain addressable for flexion.
FINGERS={
  'Thumb': [(169.1,496,14.9,7.81),(158.25,509.6,22.67,6.24),
            (154.61,524.19,26.31,5.24),(151.28,537.14,25.43,4.59)],
  'Index': [(176.34,523.47,17.44,5.66),(176.31,544.41,19.21,5.03),
            (170.3,557.81,20.74,4.24),(163.1,564.24,20.53,3.79)],
  'Middle': [(180.67,524.16,7.23,5.9),(179.02,547.97,8.14,5.19),
             (171.49,563.24,8.72,4.36),(162.83,571.94,9.44,3.97)],
  'Ring': [(184.43,523.4,-3.49,5.62),(182.21,545.37,-3.21,4.89),
           (174.91,560.38,-3.33,4.14),(166.96,566.63,-3.04,3.72)],
  'Little': [(186.55,520.01,-13.07,4.94),(184.49,539.23,-14.14,4.17),
             (178.38,551.09,-14.33,3.61),(170.7,556.19,-14.62,3.31)],
}


def finger(side,j,ray,label):
  c=piece(label+' '+ray+' '+side)
  # Bend around the three joint centres, rounding the end after the nail.
  points=FINGERS[ray]
  def knot(p):
    return Vector((j*p[0],p[1],p[2]))
  centres=list(map(knot,points))
  tangents=[(v-u).normalized() for u,v in zip(centres,centres[1:])]
  tip=points[-1][3]
  heights=[points[0][3]*.68]
  spine=[centres[0]-tangents[0]*4]
  for i in range(3):
    a,b=centres[i:i+2]
    r,s=points[i][3],points[i+1][3]
    for t in even(9)[:-1]:
      p=a.lerp(b,t)
      if i>0:
        p+=(tangents[i]-tangents[i-1])*.791*ease(t,.27,0)
      if i<2:
        p+=(tangents[i+1]-tangents[i])*.791*ease(t,.68,1)
      spine.append(p)
      heights.append(blend(t,r,s)*(1-.078*sin(t*pi)**1.46))
  d=tangents[-1]
  for u in even(6):
    spine.append(centres[-1]+tip*sin(u*1.548)*d)
    heights.append(tip*cos(u*1.548))
  tags=dict(hand=side,ray=ray)
  part=cord(c,ray+side,spine,heights,paint(SKIN,SHADE),n=18,**tags)
  keyline(c,part,.474,EDGE)
  axis=Vector((.11*j,0,1)) if ray=='Thumb' else Vector((j,0,.26))
  lateral=d.cross(axis).normalized()
  normal=lateral.cross(d).normalized()
  rows=[]
  for u in even(11):
    row=[]
    for t in even(9):
      width=tip*.679*soft(sin(pi*u),.48)*(2*t-1)
      p=centres[-1]+d*tip*blend(u,-1.4,.273)+lateral*width
      row.append(p+normal*tip*((1-(width/tip)**2)**.5+.089))
    rows.append(row)
  cloth(c,'Nail'+ray+side,rows,paint('#D6885B','#9B5536'),inward=True,**tags)


def crease(side,j,label):
  c=piece(label+' Creases '+side)
  for i,route in enumerate([
    [(2.72,490),(3.24,501),(3.72,503),(3.91,516)],
    [(3.33,512),(3.81,514),(4.34,522),(5.47,518)],
    [(4.89,510),(5.17,509),(5.34,507),(5.45,502)],
  ]):
    pts=[]
    t=even(31)
    for u in t:
      angle,y=path(route,u)
      x,h,z=pad(angle,y,j)
      pts.append((x+j*.13*sin(angle),h,z+.13*cos(angle)))
    cord(c,'Grip line'+str(i)+side,pts,[.02+.419*sin(pi*u)**.83 for u in t],
         paint('#8F4326','#79341E'),n=7,hand=side)
