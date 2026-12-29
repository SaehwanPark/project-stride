"""Original contact sheet. One cycle starts on the left metatarsals."""
from dataclasses import dataclass, replace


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


# One cycle at the source pace, in body metres (two race metres each). Only metres * support
# passes under a planted shoe. The rest of the distance is airborne.
PISTON = Gait('Piston', 2.10, 1.70, .284, .277, .082, .19, 15.)
DRIVE = Gait('Drive', 3.25, 2.10, .210, .319, .073, .65, 27.)
SPRINT = Gait('Sprint', 5.00, 2.54, .150, .365, .066, 1., 32.)
BASE = {g.name: g for g in (PISTON, DRIVE, SPRINT)}
GROUPS = dict(BASE, CornerL=DRIVE, CornerR=DRIVE, PassL=DRIVE, PassR=DRIVE,
              Release=SPRINT, Last=SPRINT, Tuck=DRIVE, Tired=PISTON, Brake=DRIVE)

# Half cycle in the torso clock. Mirror the lateral axes for right support.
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
  (0., 11., -9.8), (.18, 6., -5.6), (.32, 5., -4.8), (.48, 8., -7.6),
  (.62, 15., -14.6), (.76, 26., -24.4), (.90, 41., -34.8), (1., 52., -38.),
  (1.10, 58., -39.),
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
  (.848,  57,    9,  -6, -2, 1),
]
EASY = [
  (.246, -17, -52, 59, -21, 2), (.290, -19, -66, 73, -8, 3),
  (.355, -17, -82, 83, -3, 3), (.414, -10, -93, 89, -2, 3),
  (.474,   1, -95, 91, -1, 3), (.540,  17, -83, 76,  0, 2),
  (.614,  34, -61, 57,  0, 2), (.680,  45, -37, 35,  0, 2),
  (.734,  48, -22, 19,  0, 2), (.794,  45,  -7,  6, -1, 1),
  (.848,  40,   4, -3, -2, 1),
]

# One shoulder girdle and the arm on that side. Degrees from vertical
# down, then upper/forearm outward angles, collar lift and protraction,
# wrist flexion, palm rotation, and grasp. The scapula leads both reversals.
ARM = [
  (0.,   -55,  15, 19,   6,  -1, -2,  5,   9, .48),
  (.056, -31,  39, 21,   9,  -2,  1,  6,   8, .41),
  (.107,  -3,  72, 22,   5,  -1,  4,  4,   6, .39),
  (.166,  27, 111, 19,  -4,   1,  8,  0,   2, .50),
  (.230,  49, 137, 17, -11,   4, 10, -3,  -4, .68),
  (.293,  60, 151, 16, -13,   5,  9, -5,  -8, .81),
  (.345,  57, 158, 16, -14, 3.5,  7, -4, -10, .86),
  (.405,  39, 149, 17, -12,   1,  4,  1,  -8, .80),
  (.480,   7, 119, 19,  -6,  -2,  0,  5,  -4, .71),
  (.547, -27,  82, 21,   4,  -2, -4,  7,   1, .58),
  (.610, -57,  41, 20,   9,   0, -8,  5,   6, .50),
  (.680, -81,   0, 18,   9,   3,-11,  0,  10, .44),
  (.769, -95, -34, 20,   9,   5,-10, -5,  14, .39),
  (.829, -92, -41, 21,  10,   4, -8, -6,  15, .42),
  (.917, -77, -24, 20,   8,   2, -5, -3,  13, .46),
]

# Isolated flying straight. Its metres are world metres, never race stations.
STRAIGHT = Gait('Straight', 10.5 / 2.28, 2.28, .085 * 2.28, .439, .062, 1., 22.)
GROUPS['Straight'] = STRAIGHT
GROUPS['Race'] = replace(STRAIGHT, name='Race', pitch=25.)

# Time here is measured from strike. The belt starts across the loaded
# hip, then the trailing elbow draws the thorax past its turn in flight.
STRAIGHT_CORE = [
  (0.,   12, 76, 852, 7, -2, -8,   .1,  1,   13,   -.3, -.6,  1.5),
  (.042, 16, 64, 840, 6, -3, -5,  1.1,  1,    9,   -.1, -.7,  1.0),
  (.084, 19, 43, 836, 5, -3, -1,  1.9,  0,    4,    .4, -.5,   .4),
  (.135, 18, 20, 838, 5, -2,  5,  1.5, -2,   -4,    .8, -.2,  -.3),
  (.205, 14, -5, 842, 6,  0, 10,   .0, -3,  -12,    .3,  .2, -1.2),
  (.266,  9,  6, 859, 7,  1, 12, -1.0, -3,  -15,   -.2,  .5, -1.7),
  (.338,  3, 32, 872, 8,  1, 13, -1.3, -2,  -17,   -.5,  .6, -2.0),
  (.402, -4, 57, 871, 8,  1, 12, -1.0, -1,  -17,   -.6,  .7, -2.0),
  (.459, -9, 73, 862, 8,  2, 10,  -.6, -1,  -15,   -.5,  .7, -1.8),
]

# Keep the sternum moving through toe-off, then let the chest open
# after the opposite knee leads. Pelvis, roll and sightline stay on
# the original Straight keys. Values are rib pitch offsets in degrees.
RACE_CORE = [
  (*row[:7], carry, *row[8:])
  for row, carry in zip(STRAIGHT_CORE, (.6, .9, 1.8, 2.4, 2.5, 2.1, 1.2, .3, .2), strict=True)
]

STRAIGHT_ROLL = [
  (0., 9., -8.1), (.18, 5., -4.7), (.30, 4., -3.8), (.48, 9., -8.6),
  (.62, 17., -16.4), (.76, 30., -28.), (.90, 49., -42.), (1., 68., -54.),
  (1.10, 82., -46.),
]

# Follow-through across the two linked segments, then an uninterrupted
# descent into the incoming IK tangent. There is no hold at full reach.
STRAIGHT_FREE = [
  (.246, -26,  -56,  83, -34, 2), (.290, -28,  -79,  94, -11, 3),
  (.355, -22, -108, 104,  -4, 3), (.414,  -8, -124, 111,  -2, 3),
  (.474,  10, -121, 110,  -1, 2), (.540,  34, -104,  94,   0, 1),
  (.614,  59,  -75,  66,   0, 1), (.680,  75,  -49,  42,   0, 1),
  (.734,  80,  -34,  28,  -1, 1), (.794,  77,  -17,  13,  -2, 1),
  (.848,  70,   -6,   0,  -1, 1),
]

# The collar reverses first. Wrist and fingers keep travelling after the
# upper arm has changed direction. The back elbow opens past the waist.
STRAIGHT_ARM = [
  (0.,   -58,  10, 18,   7,  -1, -2,   5,   8, .42),
  (.055, -34,  35, 19,   9,  -2,  1,   7,   7, .40),
  (.106,  -5,  68, 19,   5,  -1,  5,   5,   5, .42),
  (.168,  29, 112, 15,  -4,   2, 10,   1,   1, .53),
  (.232,  52, 139, 16,  -4,   5, 12,  -4,  -4, .64),
  (.290,  63, 154, 18,  -3,   6, 10,  -7,  -8, .70),
  (.344,  62, 160, 18,  -3,   4,  7,  -6, -10, .77),
  (.410,  46, 153, 17,  -5,   1,  4,   1,  -9, .79),
  (.480,  12, 124, 21,  -2,  -2,  0,   6,  -5, .72),
  (.546, -24,  85, 21,   5,  -2, -5,   8,   2, .61),
  (.611, -55,  42, 14,   3,   1, -9,   6,   6, .54),
  (.687, -79,   2, 13,   4,   4,-12,   1,  10, .46),
  (.770, -91, -29, 14,   6,   5,-11,  -4,  13, .38),
  (.835, -89, -35, 15,   7,   4, -8,  -7,  14, .37),
  (.921, -76, -24, 18,   8,   2, -5,  -4,  12, .40),
]

# Shoulder first, fist beside the lower cheek, then let the elbow open
# before the cuff changes direction. The opposite forearm clears the pouch.
RACE_ARM = [
  *STRAIGHT_ARM[:3],
  (.168,  27, 108, 16,  -3,   1, 10,   2,   2, .50),
  (.232,  48, 134, 17,  -2,   4, 12,  -2,  -3, .58),
  (.287,  56, 146, 20,   2,   4, 10,  -4,  -6, .66),
  (.337,  54, 152, 20,   1,   3,  6,  -4,  -9, .72),
  (.404,  41, 145, 18,  -2,   1,  3,   0,  -7, .73),
  (.480,  11, 121, 21,  -2,  -2,  0,   5,  -4, .67),
  *STRAIGHT_ARM[9:11],
  # Draw the collar back first. The arm lengthens from the elbow
  # without raising the upper arm farther behind the shoulder.
  (.687, -79,  -8, 14,   5,   4,-15,   2,  10, .41),
  (.768, -90, -43, 15,   7,   5,-14,  -2,  13, .34),
  (.830, -87, -53, 16,   8,   4,-10,  -5,  14, .32),
  (.921, -74, -37, 18,   8,   2, -5,  -5,  12, .39),
]
