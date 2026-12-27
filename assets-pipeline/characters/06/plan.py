from fit import Frame
from form import Form

frame = Frame(knee=45.04, hip=85.13, shoulder=124.71, neck=134.04, reach=-0.64, elbow=99.71, wrist=77.13)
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
