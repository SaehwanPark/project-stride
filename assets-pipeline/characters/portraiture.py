"""Wrap a painted orbital grid, its expressions and stacked ink onto a new head."""

from cloth import tan
from expression import act, trace
from face import ear, form, lid, material, panel, ridge
from lips import sculpt_lips
from mathutils import Vector
from model import Surface, spline, unit


def line(pen, side, path, colour, depth=0.068, lower=False):
  first = len(pen.points)
  last = None
  for x, y, w in spline(path, 6):
    if lower:
      # The secondary stroke leaves the outer rim, not a second eyelid.
      lower_edge, _ = lid(unit((x - 1.26) / 6.2))
      y = lower_edge - 0.047 + (y - lower_edge) * 0.23
      w *= 0.68
    strip = []
    for k in (-1, 1):
      h = y + k * w
      strip.append(pen.vertex((side * x, h, ridge(x, h) + depth), colour, "Head"))
    pen.link(last, strip, False, side > 0)
    last = strip
  trace(pen, first, "lower" if lower else colour, ridge)


def warp(surface, model, centre):
  # A smile changes the lip corner before fitting the jaw. Preserve endpoints
  # of each individual expression even when the face map is nonlinear.
  for i, p in enumerate(surface.points):
    q = Vector(model(*p))
    for delta in surface.shapes.values():
      if i in delta:
        delta[i] = Vector(model(*(p + delta[i]))) - q
    surface.points[i] = q
    if surface.name == "Complexion":
      x, y = centre
      surface.uv[i] = (0.5 + (q.x - (x if q.x > 0 else -x)) / 10, 0.5 + (q.y - y) / 4.83)


def sculpt(arm, frame, model, marks, iris, tone, centre, ink, mouth, adjust=None):
  head, ears, pen = map(Surface, ["Complexion", "Auricle", "Ink"])
  polygons, palette = form(head)
  palette.update(ink)
  act(head, panel(), lid, ridge)
  for side in (-1, 1):
    ear(ears, side)
    marks(pen, side)
  if adjust:
    adjust(head, pen)
  for part in (head, ears, pen):
    if part != pen:
      tan(part, tone)
    warp(part, model, centre)
    frame.raise_head(part)
  sculpt_lips(head, panel(), polygons, palette, mouth)
  material(head.build(arm), polygons, palette, iris)
  ears.build(arm)
  pen.build(arm)
