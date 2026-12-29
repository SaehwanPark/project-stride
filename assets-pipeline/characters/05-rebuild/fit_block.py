"""AM and AN. Opaque fitting blocks. Remove both when dressing the figure."""
from math import pi,sin,cos,exp
from marks import piece,even,cloth,keyline,Rail,blend,ease
from lacquer import paint
from power import chest

# Fore and aft match the running vest, with ease along the spine and waist.
BODY=Rail([
  (232,69.47,2,49,-44.47,.84),(247,71.04,3.98,62.77,-45.31,.847),
  (269,74.03,8.1,80.39,-44.81,.819),(281,73.46,11.6,84.12,-41.11,.793),
  (294,70.63,12.08,80.39,-35.14,.774),(307,65.73,9.34,71.27,-29.01,.791),
  (314,63.73,8.37,66.82,-26.03,.796),(332,59.61,9.14,66.23,-22.09,.861),
  (352,54.71,10.53,64.19,-18.81,.872),(366,54.97,11.38,61.77,-19.91,.863),
  (394,69.06,10.99,64.31,-29.31,.879),(414,79.25,8.91,65.61,-39.63,.902),
  (437,87.97,8.09,66.58,-45.11,.881),(450,90.34,7.44,67.41,-47.56,.872)])


def trunk(a,y):
  w,z,f,b,p=BODY(y)
  cos_a=cos(a)
  x=w*sin(a)
  side=abs(x)
  h=z+abs(cos_a)**p*((f if cos_a>0 else b)-z)
  if cos_a>0:
    h+=1.331*exp(-((y-271)/22)**2-((side-24)/16)**2)
  else:
    h+=2.31*exp(-(x/9.4)**2-((y-253)/61)**2)
  return x,y,h


def vest():
  c=piece('AM Grey top')
  rows=[[trunk(i*2*pi/81,247+201*t) for i in range(81)] for t in even(66)]
  o=cloth(c,'Fit top',rows,paint('#7D8590','#545760'),wrap=True,seal=True,inward=True,fit=1)
  keyline(c,o,.63,'#2E2A36')


HIPS=Rail([
  (413,70,8.61,61.18,-38.96,.941),(430,81.11,7.23,63.04,-45.28,.892),
  (444,90.27,5.75,64.34,-54.23,.788),(459,97.76,3.17,64.9,-61.77,.76),
  (476,101.78,.14,62.12,-66.14,.711),(487,99.43,-1.14,59.03,-64.1,.748),
  (496,83.03,-2.1,53.96,-56.26,.773),(504,56.14,-3.7,42.11,-38.7,.852),
  (511,23.98,-.71,24.57,-18.44,.934),(515,4,0,1,-1,.97)])


def pelvis(a,y):
  w,z,f,b,p=HIPS(y)
  x=w*sin(a)
  q=cos(a)
  return x,y,z+abs(q)**p*((f if q>0 else b)-z)


def shorts():
  from push import thigh
  c=piece('AN Grey shorts')
  m=paint('#4D5059','#2F3037')
  rows=[[pelvis(i*2*pi/93,413+102*t) for i in range(93)] for t in even(57)]
  o=cloth(c,'Fit waist',rows,m,wrap=True,inward=True,seal=True,fit=1)
  keyline(c,o,.67,'#211C22')
  for j,k in [(1,'L'),(-1,'R')]:
    rows=[[thigh(2*pi*i/71,447+t*166,j) for i in range(71)] for t in even(54)]
    o=cloth(c,'Fit shorts'+k,rows,m,wrap=True,seal=True,inward=j>0,fit=1)
    keyline(c,o,.63,'#211C22')
