"""08W. Practice jersey block. Front breadth and sagittal depth are independent."""
from math import sin,cos,tau
from grid08 import Rail,gate,spot,steps,power,mix,fabric,group,lining
from tint08 import cell

# half width, sternum, mid-axilla, back
TRUNK=Rail(
  (153.,24.4,26.41,1.14,-27.37),(165.,25.21,27.73,1.93,-28.15),
  (172.4,30.73,30.9,2.41,-28.24),(179.,48.45,32.56,2.,-31.29),
  (185.2,74.23,35.83,1.93,-34.43),(193.6,88.26,39.92,.3,-38.98),
  (205.,87.53,50.8,-.92,-43.17),(226.,78.11,75.1,-1.9,-47.24),
  (243.,74.2,89.7,-1.77,-44.26),(257.,72.3,91.9,.95,-38.12),
  (273.,70.83,86.28,4.35,-30.56),(292.,66.74,77.81,11.32,-24.58),
  (313.,60.98,77.43,17.41,-21.69),(333.,54.46,74.95,21.49,-19.53),
  (348.,56.78,72.84,21.71,-21.8),(367.,63.07,71.93,21.16,-23.93),
  (390.,73.4,72.66,17.7,-38.78),(417.,84.55,73.24,11.62,-55.58),
  (427.,89.35,72.95,8.61,-59.43))


def section(a,t,ease=.0):
  w,f,o,b=TRUNK(t)
  c=cos(a)
  e=.976-.125*spot(t-236.,43.)-.084*spot(t-386.,61.)
  x=power(sin(a),e)
  p=power(c,e)
  m=spot(t-251.,33.)*gate(c,.14,.73)
  clavicle=spot(t-192.-7.*abs(x),2.27)*spot(abs(x)-.441,.259)
  scapula=gate(c,-.53,-.87)*spot(t-219.,46.)*spot(abs(x)-.46,.41)
  d=o+p*((f-o) if c>0 else (o-b))
  d+=m*6.23*spot(abs(x)-.49,.296)+1.24*clavicle-2.41*scapula
  return x*(w+ease),t,d+p*ease


def draw():
  c=group('W','Practice top')
  rows=[]
  for r in steps(83):
    row=[]
    for u in steps(84,False):
      a=tau*u
      row.append(section(a,mix(157.,399.46+12.38*cos(a),r)))
    rows.append(row)
  block=fabric(c,'Vest',rows,cell('#56405B','#342536'),loop=True,practice=True)
  lining(c,block,.81)
