from fit import Frame
from form import Form

frame = Frame(
  knee=52.08,
  hip=96.48,
  shoulder=137.33,
  neck=149.22,
  reach=-0.66,
  elbow=107.98,
  wrist=81.24,
  slope=2.02,
  setback=0.54,
  ribs=-0.021,
  pelvis=0.024,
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
