"""Original contact sheet. One cycle starts on the left metatarsals."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Gait:
  name: str
  metres: float
  hz: float
  support: float
  lead: float
  width: float
  effort: float
  pitch: float


# These lengths are the distance of the running surface in the model's frame.
# The unchanged race clock, course metres and finish times are separate.
PISTON = Gait('Piston', 2.10, 1.70, .284, .277, .082, .19, 15.)
DRIVE = Gait('Drive', 2.92, 2.02, .234, .315, .073, .65, 23.)
SPRINT = Gait('Sprint', 3.48, 2.32, .210, .342, .066, 1., 28.)
BASE = {g.name: g for g in (PISTON, DRIVE, SPRINT)}
GROUPS = dict(BASE, CornerL=DRIVE, CornerR=DRIVE, PassL=DRIVE, PassR=DRIVE,
              Release=SPRINT, Last=SPRINT, Tuck=DRIVE, Tired=PISTON, Brake=DRIVE)

# Half cycle in Sprint time. Mirror the lateral axes for right support.
# Phase, lateral, forward, pelvis height (mm), pelvis pitch/roll/yaw,
# thorax pitch offset/roll/yaw, head pitch offset/roll/yaw (degrees).
CORE = [
  (0.,   13, 64, 873, 6, -2, -7,   .3, 1,  9,     0,   -.6,  1.1),
  (.042, 17, 55, 855, 5, -3, -4,  1.4, .5, 5,    .25,  -.8,   .4),
  (.090, 19, 45, 844, 4, -3,  1,  2.5, -1, -.4,   .8,  -.7,  -.3),
  (.144, 20, 34, 851, 4, -2,  5,  1.8, -3, -6,   1.1,  -.4,  -.9),
  (.210, 17, 29, 866, 5, -.6, 9,   .1, -4, -12,   .5,   .1, -1.5),
  (.267, 12, 33, 880, 6, .1, 11, -1.2, -4, -15,  -.2,   .6, -1.9),
  (.336,  4, 44, 892, 7, .9, 12, -1.7, -3, -16,  -.7,   .8, -2.1),
  (.395, -3, 56, 894, 7,  1, 11, -1.4, -2, -15,  -.6,   .9, -1.9),
  (.453, -9, 63, 885, 7,  1,  9,  -.6, -1, -12,  -.3,   .8, -1.6),
]

# Support fraction, back quarter elevation, toe flexion. The upper flexes
# over the anchored ball before the toe pad takes the last push.
ROLL = [
  (0.,  7., -5.8), (.19, 3., -2.8), (.39, 2., -1.9), (.56, 7., -6.8),
  (.71, 17., -16.4), (.84, 32., -29.2), (.94, 46., -37.8), (1., 54., -39.),
]

# Free leg. Absolute thigh and shank directions from down, shoe pitch, toe
# offset, abduction. Knee passes below the pelvis BEFORE the leg unfolds.
# A second drawing at a lower gear keeps the heel closer to the ground.
FAST = [
  (.246, -28, -56,  72, -26, 2), (.290, -29, -77,  86, -11, 3),
  (.355, -23, -105, 101, -4, 4), (.414, -10, -121, 109, -2, 4),
  (.474,   9, -122, 112, -1, 3), (.540,  34, -104,  98,  0, 2),
  (.614,  62,  -73,  66,  0, 1), (.680,  77,  -45,  39,  0, 1),
  (.734,  78,  -29,  24, -1, 1), (.794,  70,   -9,   6, -2, 1),
  (.848,  57,    9,  -6, -2, 1), (.890,  46,   15,  -8, -2, 1),
  (.932,  38,   13,  -5, -2, 0), (.965,  34,    7,   2, -4, 0),
]
EASY = [
  (.246, -17, -52, 59, -21, 2), (.290, -19, -66, 73, -8, 3),
  (.355, -17, -82, 83, -3, 3), (.414, -10, -93, 89, -2, 3),
  (.474,   1, -95, 91, -1, 3), (.540,  17, -83, 76,  0, 2),
  (.614,  34, -61, 57,  0, 2), (.680,  45, -37, 35,  0, 2),
  (.734,  48, -22, 19,  0, 2), (.794,  45,  -7,  6, -1, 1),
  (.848,  40,   4, -3, -2, 1), (.890,  34,  10, -7, -2, 1),
  (.932,  30,   9, -3, -2, 1), (.965,  28,   5,  1, -3, 1),
]

# One shoulder girdle and the arm on that side. Degrees from vertical
# down, then upper/forearm outward angles, collar lift and protraction,
# wrist flexion, palm rotation, and grasp. The scapula leads both reversals.
ARM = [
  (0.,   -51,  18, 17,   6,   0, -3,  5,  10, .50),
  (.054, -27,  43, 19,   9,  -2,  0,  6,   8, .42),
  (.105,  -4,  70, 21,   5,  -2,  3,  3,   5, .39),
  (.174,  23, 104, 19,  -3,   0,  6, -1,   0, .47),
  (.243,  46, 130, 16, -10,   3,  8, -4,  -5, .65),
  (.310,  55, 150, 16, -13, 4.5,  8, -4,  -8, .80),
  (.370,  52, 153, 16, -14,   3,  6, -1,  -9, .85),
  (.432,  31, 138, 16, -10,   1,  3,  3,  -7, .78),
  (.502,   4, 111, 18,  -5,  -2,  0,  5,  -3, .69),
  (.567, -25,  80, 20,   4,  -2, -3,  6,   1, .57),
  (.632, -53,  45, 19,   8,   0, -6,  2,   6, .51),
  (.711, -76,   5, 15,   8,   2, -9, -3,  10, .45),
  (.790, -91, -35, 16,   9,   4, -9, -6,  14, .40),
  (.847, -88, -39, 17,   9,   4, -8, -6,  15, .42),
  (.922, -75, -23, 19,   7,   2, -6, -1,  13, .47),
]
