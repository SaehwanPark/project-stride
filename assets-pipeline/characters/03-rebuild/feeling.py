"""Facial poses use the archived S113 brush paths for this athlete."""
from collections import defaultdict
import bpy
import numpy as np
from drafting import reset
from eyes import Look
from breath import Air
import portrait

EXTRA={
  'pace':(Look(effort=.43,below=-.42),Air(7.11,.8,1.32,-.42,.38,.83)),
  'focus':(Look(effort=.84,below=-.48),Air(8.05,1.23,1.25,-.86,.98,.46)),
  'gasp':(Look(uneasy=.88,below=.19),Air(6.41,2.2,4.22,-.81,.18,2.17,-.31)),
  'left':(Look(horizontal=.9,effort=.46),Air()),
  'right':(Look(horizontal=-.9,effort=.46),Air()),
}
STUDY={
 'prepare':('Read','Inhale'),'pace':('Steady','Flow'),'focus':('Intent','Press'),
 'gasp':('Worry','Gasp'),'laugh':('Joy','Laugh'),'smile':('','Glad'),
 'blink':('Close',''),'left':('LookL',''),'right':('LookR',''),
 'surprise':('Notice','Catch'),
}
TIMES={'Read':8,'Inhale':8,'Close':17,'Steady':28,'Flow':28,'LookR':36,
       'LookL':44,'Intent':52,'Press':52,'Notice':62,'Catch':62,
       'Worry':72,'Gasp':72,'Joy':82,'Laugh':82,'Glad':92}


def samples():
  portrait.ACTING.update(EXTRA)
  faces=defaultdict(dict)
  for mood,(look,air) in STUDY.items():
    reset()
    portrait.build('ready',mood)
    for obj in bpy.context.scene.objects:
      group=obj['part'].split()[0]
      key=look if group in ['03C','03D','03E','03F','03G'] else air if group in [
          '03I','03J','03A'] else None
      if not key:
        continue
      coords=np.empty(3*len(obj.data.vertices),dtype='f')
      obj.data.vertices.foreach_get('co',coords)
      faces[obj.name][key]=coords
  return faces


def attach(faces):
  for name,states in faces.items():
    obj=bpy.data.objects[name]
    obj.shape_key_add(name='Basis',from_mix=False)
    for label,coords in states.items():
      frame=TIMES[label]
      key=obj.shape_key_add(name=label,from_mix=False)
      assert len(key.data)*3==len(coords),name
      key.data.foreach_set('co',coords)
      for t,v in [(frame-4,0),(frame,1),(frame+4,0)]:
        key.value=v
        key.keyframe_insert(data_path='value',frame=t)
      key.value=0.
    obj.data.shape_keys.animation_data.action.name='Mina.Face.'+name
  print('SHAPES',len(faces),len(TIMES))
