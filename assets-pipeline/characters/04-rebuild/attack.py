"""S128. The sustained stride. Marks 0 and 50 are landings.
All eleven pairs of pressure, support and flight poses are editable.
"""
from dataclasses import replace
from draft import mix
from roll import Foot
from exchange import Body,Arm,frame

RUN_LENGTH=4.63
RATE=2.178
TOE_OFF=16
# Prescribed front-to-rear roll, then recovery of the off-side foot.
#      f, pitch, toe, next foot roll, rear arm, front arm
PATH=[
  (0,7,4,Foot(-.391,.372,88,6,.14),Arm(-62,18,30,16,4,.69,-1),Arm(25,117,123,16,22,.59,3.8)),
  (4,3,2,Foot(-.289,.422,78,3,.141),Arm(-52,37,42,16,5,.7),Arm(16,111,118,16,21,.57,3.4)),
  (9,9,7,Foot(-.125,.461,65,1,.14),Arm(-34,58,62,17,8,.66),Arm(-3,94,101,16,17,.56,2.6)),
  (13,24,20,Foot(.039,.483,47,0,.142),Arm(-14,76,78,16,13,.62),Arm(-24,73,81,17,10,.6,1.4)),
  (16,39,32,Foot(.16,.482,34,0,.14),Arm(2,95,92,16,17,.61),Arm(-42,49,61,17,7,.62)),
  (21,54,34,Foot(.337,.437,21,0,.137),Arm(17,114,109,16,18,.58,2),Arm(-61,18,22,16,4,.65,-1)),
  (26,68,24,Foot(.479,.363,12,0,.127),Arm(29,123,119,16,22,.54,4),Arm(-73,-4,-7,16,3,.74,-2)),
  (32,84,12,Foot(.582,.249,3,0,.12),Arm(34,128,126,15,24,.52,5),Arm(-81,-19,-25,16,3,.78,-3)),
  (38,95,8,Foot(.632,.151,0,0,.114),Arm(36,129,130,14,24,.53,5),Arm(-83,-23,-29,17,4,.76,-3)),
  (43,98,6,Foot(.603,.084,3,1,.111),Arm(34,126,130,14,24,.54,5),Arm(-78,-11,-19,17,4,.73,-2)),
  (47,94,5,Foot(.546,.036,6,4,.11),Arm(30,122,127,15,23,.56,4.1),Arm(-70,4,9,17,4,.717,-1.5))
]
PUSH={
  21:Foot(-.407,.052,54,34,.116),26:Foot(-.536,.092,68,24,.122),
  32:Foot(-.613,.168,84,12,.129),38:Foot(-.618,.242,95,8,.134),
  43:Foot(-.547,.299,98,6,.139),47:Foot(-.462,.342,94,5,.141)}
# The high phase is just under three centimetres above the end of stance.
BODY=[
  Body(.992,19.3,-8.3,11.7,6.1,.008,1.19,.206,0,-3.51),
  Body(.976,20.61,-6.42,8.51,6.92,.014,1.88,.21,.001,-3.84),
  Body(.971,21.13,-2.1,2.01,7.2,.02,2.31,-.13,.003,-3.42),
  Body(.981,20.47,2.7,-3.24,6.14,.022,2.12,-.28,.005,-2.1),
  Body(.993,19.7,5.2,-6.6,5.75,.021,1.72,-.51,.005,-1.23),
  Body(1.006,18.54,8.8,-10.8,5.1,.019,.95,-.68,.006,.129),
  Body(1.017,17.64,11.37,-13.84,4.54,.016,.12,-.82,.004,1.14),
  Body(1.022,17.32,12.54,-14.91,4.21,.011,-.35,-.925,.002,1.93),
  Body(1.019,17.66,12.08,-15.22,4.3,.006,-.61,-.89,.001,2.47),
  Body(1.012,18.07,10.96,-14.56,4.93,.001,-.72,-.76,0,2.79),
  Body(1.001,18.73,9.68,-13.14,5.52,-.004,-.85,-.44,0,3.19)]
# Angular follow-through of the central loop, free hem, side locks and lateral swing.
LAG=[(2.8,6,19,1.35),(.2,7.1,17.45,1.93),(-2.34,7.71,15.1,2.26),
     (-3.21,5.3,13.4,2.33),(-2.8,2.6,12.75,2.19),(-.27,.73,13.08,1.8),
     (2.88,.214,14.26,1.04),(5.13,1.54,16.07,.57),(5.74,3.49,18.7,-.17),
     (5.01,4.37,20.41,-.57),(3.78,5.66,19.86,-.99)]


def opposite(b):
  return replace(b,hip=-b.hip,counter=-b.counter,side=-b.side,bank=-b.bank,
                 look=-b.look,twist=-b.twist)


def plan():
  for half in [0,1]:
    for (t,pitch,flex,recover,rear,front),b,lag in zip(PATH,BODY,LAG):
      pressure=.11+RUN_LENGTH*(.08-t/100)
      f=PUSH[t] if t>TOE_OFF else Foot(pressure,0,pitch,flex)
      if half:
        lag=(*lag[:3],-lag[3])
        yield t+50,opposite(b),recover,f,front,rear,lag
      else:
        yield t,b,f,recover,rear,front,lag


def solve(rig,soles,name,rows,loop=True):
  values=[(t,frame(rig,soles,*data,(name,t))) for t,*data in rows]
  if loop:
    values.append((100,values[0][1]))
  return values
