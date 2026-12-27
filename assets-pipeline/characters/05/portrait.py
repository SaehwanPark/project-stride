from features import Features
from lips import Mouth
from mask import Mask

face = Mask(
  cheeks=0.65, jaw=0.076, nose=0.78, cheekbone=0.43, eye=0.056, rise=0.065, bow=0.45, corners=0.064
)
brow = [
  (1.39, 151.68, 0.182),
  (2.53, 152.44, 0.51),
  (4.61, 153.52, 0.81),
  (6.1, 153.56, 0.69),
  (7.65, 152.67, 0.16),
]
lash = [
  (5.36, 150.83, 0.084),
  (6.61, 150.43, 0.574),
  (7.3, 150.34, 0.565),
  (8.0, 150.56, 0.254),
  (8.54, 150.92, 0.015),
]
lower = [(4.09, 147.44, 0.012), (5.28, 147.47, 0.127), (6.57, 148.04, 0.138), (7.26, 148.73, 0.025)]
spots = []


def paint(arm, frame):
  features = Features(
    spacing=0.024,
    tip=-0.47,
    arch=0.032,
    bowl=0.061,
    cheek=-0.1,
    jaw=-0.02,
    chin=0.33,
    bridge=-0.62,
  )
  face.paint(
    arm,
    frame,
    __file__,
    features,
    Mouth(1.11, 1.46, 0.82, -0.008, 0.094, 0.028, 1.14, "f48968"),
    ["bd876b", "220f19", "100816", "511225", "622027", "3a0c17"],
    brow,
    lash,
    lower,
    spots,
    1.09,
  )
