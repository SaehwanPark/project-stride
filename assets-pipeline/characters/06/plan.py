from fit import Frame
from form import Form

frame = Frame(
  knee=45.53,
  hip=85.13,
  shoulder=124.71,
  neck=134.04,
  reach=-1.04,
  elbow=98.87,
  wrist=76.93,
  slope=1.32,
  setback=0.97,
  ribs=-0.022,
  pelvis=0.022,
)
tailor = Form(
  deltoid=0.048,
  triceps=0.062,
  wrist=-0.026,
  chest=-0.048,
  abdomen=0.056,
  quad=0.61,
  outer=0.41,
  soleus=0.28,
  height=27.4,
).shape
