"""Pose sheets for a staggered standing start and three independent race cycles."""

from dataclasses import dataclass

from drive import race
from press import read, start, support


@dataclass(frozen=True)
class Cycle:
  stride: int
  lift: list
  turn: list
  push: list
  flight: list
  # phase, upper and lower pitch, abduction, wrist bend, optional inward roll
  hand: list
  carry: list


@dataclass(frozen=True)
class Launch:
  # seconds, pelvis height/travel/pitch/yaw, rib pitch/roll/yaw,
  # gaze pitch/yaw, clavicle raise, rear heel elevation
  carry: list
  grid: list
  hands: list
  # The gun is at 5.2 s. Travel after it is keyed against sqrt(2*phase).
  drive: list
  swing: list
  left: list
  right: list
  rear: float
  stride: float

  def pose(self, t, u):
    ready = read(self.grid, t)
    arms = read(self.hands, t)
    shift = self.stride * 0.5
    forward = 13.4 + self.stride * 0.08
    lead = support(forward, 0)
    rear = support(self.rear, ready[-1])
    core = ready[:10]
    if u > 0:
      core = read([(0, *core), *self.drive], u)
      arms = read([(0, *arms), *self.swing], u)

      # Key both ankles around support in the moving pelvis frame. Keep
      # the loaded forefoot at the same mark until the heel rolls over.
      def roll(a, angle):
        return support(forward - shift * a * a, angle)

      k, p = self.left[0]
      if u <= k:
        (angle,) = read([(0, 0), (0.21, 0), (k, p)], u)
        lead = roll(u, angle)
      else:
        lead = read([(k, *roll(k, p)), *self.left[1:]], u)
      k, p = self.right[0]
      steps = [row for row in self.right[1:] if row[0] < 1]
      if u <= 1:
        rear = read([(0, *rear), *steps, (1, *roll(0, 0))], u)
      elif u <= k:
        (angle,) = read([(1, 0), (1.05, 1), (k, p)], u)
        rear = support(forward - shift * (u * u - 1), angle)
      else:
        steps = [row for row in self.right[1:] if row[0] > k]
        rear = read([(k, *support(forward - shift * (k * k - 1), p)), *steps], u)
    return core, [(lead, arms[:4]), (rear, arms[4:])], read(self.carry, t + u)


def sessions(rig, grid, piston, drive, sprint):
  race(rig, "Piston", piston)
  race(rig, "Drive", drive)
  race(rig, "Sprint", sprint)
  start(rig, grid.pose)
