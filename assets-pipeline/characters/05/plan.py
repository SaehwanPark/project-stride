from fit import Frame
from form import Form

frame = Frame(
  knee=51.55,
  hip=95.19,
  shoulder=135.67,
  neck=146.74,
  reach=1.73,
  elbow=107.15,
  wrist=80.02,
  slope=0.89,
  setback=1.18,
  ribs=0.012,
  pelvis=0.035,
)
tailor = Form(
  deltoid=0.209,
  triceps=0.227,
  wrist=0.16,
  chest=0.111,
  abdomen=0.07,
  quad=1.24,
  outer=1.29,
  soleus=1.18,
  height=33.67,
).shape
