"""Bake original full-body controls into Iseol's editable Blender Action slots."""
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import sys

import bpy
import numpy as np
from mathutils import Quaternion, Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from chart import BASE, GROUPS, ROLL, STRAIGHT_ROLL
from portrait import sculpt
from support import handoff
from sequence import run
from push import BACK, PUSH, FIRST, push
from space import RIG, bind, blend, turn

RATE = 60
EDITION = '01.100.1'
SCENE = bpy.context.scene
SIGNAL = 5.2


def channels(action):
  curves = defaultdict(list)
  for f in action.layers[0].strips[0].channelbag(action.slots[0]).fcurves:
    name = f.data_path.split('"')[1]
    prop = f.data_path.rsplit('.', 1)[1]
    curves[name, prop].append(f)
  return curves


def write(curve, times, values):
  linear = bpy.types.Keyframe.bl_rna.properties['interpolation'].enum_items['LINEAR'].value
  if np.ptp(values) < 1.e-8:
    times, values = times[[0, -1]], values[[0, -1]]
  points = curve.keyframe_points
  points.clear()
  points.add(len(times))
  points.foreach_set('co', np.stack((times, values), axis=1).astype('f').ravel())
  points.foreach_set('interpolation', np.full(len(times), linear, np.int32))
  curve.update()


def keys(action, times, frames, onset=None):
  curves = channels(action)
  for prop, table in [('rotation_quaternion', 'rot'), ('location', 'loc')]:
    for name in getattr(frames[0], table):
      axes = curves[name, prop]
      basis = bind(name)
      values = []
      for frame in frames:
        v = getattr(frame, table)[name]
        if table == 'rot':
          q = (basis.conjugated() @ v @ basis).normalized()
          if values and q.dot(values[-1]) < 0:
            q.negate()
          values.append(q)
        else:
          values.append(basis.conjugated() @ v)
      samples = np.array(values)
      if RIG.data.bones[name]['Role'] == 'key':
        samples = samples[:, :1]
      if len(axes) != samples.shape[1]:
        raise ValueError(f'{name}.{prop} has {len(axes)} channels')
      if onset is not None:
        # Preserve the pre-signal acting, with a short overlap into the push.
        lead = np.array([c.evaluate(RATE * onset) for c in axes])
        if table == 'rot' and samples[0].dot(lead) < 0:
          samples *= -1
        for j, t in enumerate(times):
          if t >= onset + .10:
            break
          w = blend(t, onset, onset + .10)
          if len(axes) == 1:
            samples[j] = lead + w * (samples[j] - lead)
          elif table == 'rot':
            samples[j] = Quaternion(lead).slerp(Quaternion(samples[j]), w)
          else:
            samples[j] = Vector(lead).lerp(Vector(samples[j]), w)
      for curve, data in zip(axes, samples.T, strict=True):
        at = times * RATE
        if onset is not None:
          prev = [p.co[:] for p in curve.keyframe_points if p.co.x < onset * RATE - .001]
          at = np.r_[[p[0] for p in prev], at]
          data = np.r_[[p[1] for p in prev], data]
        write(curve, at, data)


def annotate(action, beats):
  for marker in list(action.pose_markers):
    action.pose_markers.remove(marker)
  for t, name in beats:
    action.pose_markers.new(name).frame = round(RATE * t)


def cycle(name, gait, book):
  action = bpy.data.actions[name]
  duration = 1. / gait.hz
  # Only the face, attached accessories and loose hair retain their art keys.
  # Retiming those controls before replacing the full skeleton keeps lip and
  # cloth tracks aligned with the new period without resampling their detail.
  ratio = duration / action['Duration']
  if abs(ratio - 1.) > 1.e-7:
    for axes in channels(action).values():
      for curve in axes:
        pts = curve.keyframe_points
        data = np.empty((len(pts), 2), 'f')
        pts.foreach_get('co', data.ravel())
        data[:, 0] *= ratio
        pts.foreach_set('co', data.ravel())
        curve.update()
  action['Duration'] = duration
  action['Edition'] = EDITION
  book['clips'][name]['seconds'] = duration
  events = [(0, 'Strike'), (.40 * gait.support, 'Load'), (.71 * gait.support, 'Extend'),
            (gait.support, 'Toe off'), (.385, 'Fold'), (.452, 'Sweep opposite')]
  if name in ('Straight', 'Race'):
    events = [(0., 'Strike'), (.084, 'Load'), (.76 * gait.support, 'Transfer'),
              (gait.support, 'Toe off'), (.414, 'Fold'), (.452, 'Sweep opposite')]
  beats = [(round((offset + t) * duration, 7), label + ' ' + side)
           for offset, side in [(0., 'L'), (.5, 'R')] for t, label in events]
  annotate(action, beats)
  if name in BASE or name in ('Straight', 'Race'):
    book['clips'][name]['beats'] = beats
    book['gait'][name].update(metres=gait.metres, hz=gait.hz, support=gait.support,
                              plantForward=gait.lead, plantLateral=gait.width)
  # Preserve roll and toe hinges even when contact is below two frames.
  roll = STRAIGHT_ROLL if name in ('Straight', 'Race') else ROLL
  knots = [t for t, _ in events] + [u * gait.support for u, *_ in roll if u <= 1]
  if name in ('Straight', 'Race'):
    knots += [.70 * gait.support, .83 * gait.support]
    knots += [.5 - t for t in (.046, .034, .023, .015, .009, .006)]
  if name == 'Race':
    knots += [.5 - t for t in (.091, .076, .061)]
  knots += [.5 - .003, .003, gait.support + .003]
  times = np.unique(np.round(np.r_[np.linspace(0., 1., 97),
                                   [u + t for u in (0., .5) for t in knots]], 6))
  poses = [run(name, t) for t in times]
  if name in ('Tired', 'PassL', 'PassR'):
    # The nod and glance bring the plume through the lowered hood. Keep
    # the secondary keys, lifting the tie on the rebound of either leg.
    axis = bind('TailKnot')
    curves = channels(action)['TailKnot', 'rotation_quaternion']
    for t, pose in zip(times, poses, strict=True):
      old = Quaternion([c.evaluate(t * RATE * duration) for c in curves]).normalized()
      u = t % .5
      rise = blend(u, .008, .119) * (1 - blend(u, .119, .247))
      pose.rot['TailKnot'] = turn(3.8 + 3.1 * rise) @ axis @ old @ axis.conjugated()
  keys(action, times * duration, poses)
  print('Baked', name, flush=True)


def save(dest, book):
  action = bpy.data.actions['Sprint']
  RIG.animation_data.action = action
  RIG.animation_data.action_slot = action.slots[0]
  RIG['Edition'] = EDITION
  SCENE.render.fps = RATE
  SCENE.frame_start = 0
  SCENE.frame_end = round(RATE * action['Duration'])
  SCENE.frame_set(0)
  bpy.context.view_layer.update()
  bpy.context.preferences.filepaths.save_version = 0
  assert not bpy.data.libraries and not bpy.data.texts
  assert not [im for im in bpy.data.images if im.filepath]
  output = dest / 'field.blend'
  bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
  book['revision'] = EDITION
  book['sha256'] = sha256(output.read_bytes()).hexdigest()
  (dest / 'motion.json').write_text(json.dumps(book, indent=2, ensure_ascii=False) + '\n')


def starting(book):
  action = bpy.data.actions['Start']
  action['Edition'] = EDITION
  beats = [(0., 'Breathe'), (2.92, 'Set'), (SIGNAL, 'Signal'),
           (SIGNAL + BACK, 'Release R'), (SIGNAL + PUSH, 'Release L'),
           (SIGNAL + FIRST, 'Strike R'), (SIGNAL + FIRST + .5 / BASE['Piston'].hz, 'Strike L'),
           (SIGNAL + FIRST + 1 / BASE['Piston'].hz, 'Strike R')]
  annotate(action, beats)
  book['clips']['Start']['beats'] = beats
  knots = np.unique(np.round(np.r_[np.linspace(0., 1.3, 181), BACK, PUSH, FIRST,
                                  [t - SIGNAL for t, _ in beats[3:]]], 6))
  frames = [push(t) for t in knots]
  keys(action, SIGNAL + knots, frames, SIGNAL)
  print('Baked Start', flush=True)


def main(dest):
  if RIG.get('Edition') != '01.73.1':
    raise ValueError('Use the 01.73.1 bind and secondary art tracks from 835133c')
  book = json.loads((HERE.parent / 'motion.json').read_text())
  book['base'] = '835133cd0eef7df2ff5cc44a89112aaeea16bd48'
  sculpt()
  for name, gait in GROUPS.items():
    if name in ('Straight', 'Race'):
      # Keep the independent locks, bow, jacket and mouth tracks. The
      # two new cycles have independent hand paths and incoming sweeps.
      action = bpy.data.actions['Sprint'].copy()
      action.name = name
      action.use_fake_user = True
      book['clips'][name] = dict(loop=True)
      book['gait'][name] = dict(left=0, right=.5, transfer={
        side: [handoff(side).x, -handoff(side).y] for side in 'LR'
      })
    if name == 'Brake':
      # Borrow fitted garment tracks and the action slot, then replace
      # the whole locomotor chain and its bend and pad channels.
      action = bpy.data.actions['Drive'].copy()
      action.name = name
      action.use_fake_user = True
      book['clips'][name] = dict(loop=True, timing='Drive')
    cycle(name, gait, book)
  starting(book)
  for path in ('assembly.json', 'head.blend', 'expressions.blend'):
    book['dependencies'][path] = sha256((HERE.parent / path).read_bytes()).hexdigest()
  save(dest, book)


if __name__ == '__main__':
  main(Path(sys.argv[sys.argv.index('--') + 1]).resolve())
