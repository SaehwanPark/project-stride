"""Hand-fitted arm loops, from both acromia through the radial styloids."""
from math import cos, exp, pi, sin
from atelier import paper, rail

# Oblique shoulder rings. Positive sine is the anterior surface.
DELTOID = [
  [(77,185,4),(74,194,26),(69,216,36),(64,246,32),
   (62,265,14),(65,246,-10),(69,215,-29),(74,193,-21)],
  [(89,191,4),(86,201,26),(78,225,37),(69,250,33),
   (65,262,15),(70,248,-11),(78,226,-29),(86,201,-20)],
  [(99,203,3),(95,213,24),(82,233,36),(71,254,30),
   (66,264,16),(72,253,-10),(83,231,-27),(95,212,-18)],
  [(103,218,4),(99,225,23),(84,241,31),(72,259,27),
   (67,269,13),(73,258,-9),(85,240,-24),(98,225,-17)],
  [(106,234,5),(101,239,23),(85,249,27),(74,266,27),
   (69,276,13),(75,269,-8),(87,253,-21),(101,239,-14)],
]
# centre x, y, ahead, radii across and fore, slope at outer edge, depth bias
HUMERUS = [
  (89,264,8,15.9,23.1,-14,-3),(92,275,8.4,17.6,24.2,-12,-3),
  (96,289,9,18.6,23.7,-10,-2),(101,303,9,17.5,20.4,-8,-2),
  (106,315,8.5,15.8,18.4,-5,-1.7),(109,323,8,14.8,18.1,-4,-.9),
  (110.5,330,7,14.4,18.9,-4,-.5),(112,335,7,14.9,19.5,-4,-.4),
  (114,341,8,16,20,-4,.6),
]


def muscle(side, row):
  x,y,a,w,d,tilt,yaw = row
  loop = []
  for i in range(48):
    angle = i*pi/24
    c,s = cos(angle),sin(angle)
    biceps = 4.6*exp(-((y-279)/23)**2 - ((s-1)/.4)**2)
    tendons = 3.8*exp(-((y-324)/9)**2 - ((s-.86)/.21)**2)
    triceps = 3.7*exp(-((y-258)/31)**2 - ((s+1)/.35)**2)
    crease = exp(-((y-263+8*c)/8)**2 - ((s-.88)/.25)**2)
    x1 = x + w*c + .8*s
    a1 = a + d*s + yaw*c + biceps - triceps - tendons - crease*4.4
    loop.append(paper(side*x1,y+tilt*c,a1))
  return loop


def shoulders(side):
  for row in DELTOID:
    keys = [(i*6,*row[i%8]) for i in range(-1,10)]
    loop = []
    for q in range(48):
      x,y,a = rail(keys,q)
      loop.append(paper(side*x,y,a))
    yield loop
  for row in HUMERUS:
    yield muscle(side,row)


RADIUS = [
  (117.4,348,8.7,17.7,21.2,-4,1.3),(120,356,10.6,19.6,22.4,-4,1.5),
  (123,369,13.9,20.1,22.5,-5,1.8),(128,383,17.5,18.2,20.3,-6,2),
  (134,397,19.5,15.3,18.4,-6,2.4),(139,411,21,13.4,16.8,-5,2.7),
  (144,426,22.3,11.6,15.9,-4,2.9),(147.5,438,22.8,11.3,16.1,-4,2.8),
  (150,447,23.2,11.9,16.7,-4,2.4),(151,453,24.1,11.4,16.1,-3,2.2),
  (152,459,24.3,10.9,15.3,-2,1.7),(153,465,24.6,9.7,13,-1,.8),
]


def sleeve(side):
  yield from shoulders(side)
  for row in RADIUS:
    yield muscle(side,row)
