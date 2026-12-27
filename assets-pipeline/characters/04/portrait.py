from features import Features
from lips import Mouth
from mask import Mask

face = Mask(
  cheeks=0.11,
  jaw=-0.13,
  nose=0.594,
  cheekbone=0.61,
  eye=-0.027,
  rise=0.084,
  bow=0.117,
  corners=0.114,
)
brow = [
  (1.62, 152.26, 0.081),
  (2.46, 152.49, 0.284),
  (4.64, 153.13, 0.39),
  (6.32, 153.2, 0.278),
  (7.66, 152.74, 0.021),
]
lash = [
  (5.63, 150.66, 0.126),
  (6.67, 150.3, 0.49),
  (7.43, 150.35, 0.486),
  (8.31, 150.67, 0.189),
  (8.88, 151.66, 0.009),
]
lower = [(5.18, 147.53, 0.017), (6.38, 148.05, 0.147), (7.62, 148.94, 0.028)]
spots = [(6.94, 146.8, 0.132)]


def paint(arm, frame):
  features = Features(
    spacing=-0.105,
    tip=-0.23,
    arch=-0.096,
    bowl=-0.16,
    cheek=0.22,
    jaw=0.039,
    chin=0.077,
    bridge=-0.59,
  )
  face.paint(
    arm,
    frame,
    __file__,
    features,
    Mouth(0.94, 1.05, 1.28, 0.08, -0.016, 0.082, 0.88, "db7587"),
    ["fff7ff", "4f2d69", "1f0822", "8a2f52", "a35967", "530e2a"],
    brow,
    lash,
    lower,
    spots,
    0.81,
  )
