"""Short ivory knit inside the Aero Carbon collar."""
from math import cos, pi, sin
from atelier import UNIT, grid, rail, shell, swatch
from legs import calf
from tape import cord

WELT = [(851,1.8),(852,3.1),(855,3.6),(861,3.1),(864,3.6),(866,2.3),
        (871,2.1),(881,2.8),(888,2.2),(895,2.6),(903,3.4),(906,3.1),(917,2.8),(923,1.9)]


def knit(s,y,t):
  offset, = rail(WELT,y)
  corrugation = max(0,min(1,(878-y)/12))*(.26*sin(29*t))
  p = calf(y,t,s,offset+corrugation)
  p.z += UNIT*(2.4*sin(t)+.96*cos(t)+.6*sin(y*.31+t*4))
  return p


def sock(s):
  group = '02G1 Socks'
  tag = '.L' if s>0 else '.R'
  levels = [851,852,853,854,856,859,861,864,865,866,868,871,875,878,
            880,882,885,887,890,892,894,896,898,900,902,904,906,912,917,923]
  rows = [[knit(s,y,i*pi/48) for i in range(96)] for y in levels]
  mat = swatch('Ivory.knit','#fff6ec','#d3b8b4')
  body = grid(group,'Short.sock'+tag,rows,mat,wrap=True,reverse=s<0)
  shell(body,.65*UNIT,'#77342d')
  for y in (852,865):
    path = [knit(s,y,i*pi/48) for i in range(96)]
    cord(group,'Sock.'+str(y)+tag,path,.67,swatch('Thread','#f6e6df','#c59493'),
         loop=True,sides=6)
