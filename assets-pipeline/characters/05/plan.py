from fit import Frame
from form import Form

frame = Frame(knee=51.86, hip=95.19, shoulder=135.67, neck=146.74, reach=2.07, elbow=107.92, wrist=81.06)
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
