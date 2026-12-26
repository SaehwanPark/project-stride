from fit import Frame
from form import Form

frame = Frame(
  knee=52.54, hip=96.48, shoulder=137.33, neck=149.22, reach=-0.27, elbow=109.31, wrist=82.36
)
tailor = Form(
  deltoid=-0.082,
  triceps=-0.112,
  wrist=-0.103,
  chest=-0.054,
  abdomen=-0.041,
  quad=-0.49,
  outer=-0.47,
  soleus=-0.31,
  height=29.62,
).shape
