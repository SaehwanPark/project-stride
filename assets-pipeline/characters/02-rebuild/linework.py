"""Cut curved ribbons on the actual face. Reuse topology between expressions."""
from atelier import grid, portrait, rail, spans
from skull import surface


def stroke(part, name, side, limits, paint, lift, *, cols=28, rows=3, points=None):
  # limits = function returning the top and bottom y-ordinate at x
  start, finish, bounds = limits
  xs = points or [start + (finish-start)*t for t in spans(cols)]
  def v(x,t):
    a,b = bounds(x)
    y = a + t*(b-a)
    return portrait(side*x, y, surface(x,y) + lift(x,y))
  mesh = [[v(x,t) for x in xs] for t in spans(rows)]
  suffix = 'L' if side > 0 else 'R'
  return grid(part, name+'.'+suffix, mesh, paint, reverse=side < 0)


def band(part, name, side, keys, paint, lift, **options):
  boundaries = (keys[0][0], keys[-1][0], lambda x: rail(keys,x))
  return stroke(part, name, side, boundaries, paint, lift, **options)
