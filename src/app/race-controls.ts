// A menu key belongs to the menu until physical keyup. Releasing an old
// steering key still matters while the dialog owns keyboard focus.
export function raceControls() {
  const keys = new Set<string>();
  const blocked = new Set<string>();
  const mouse = { left: false, right: false };
  let paused = false;
  let previous: number | undefined;
  return {
    keys,
    mouse,
    get paused() {
      return paused;
    },
    press(code: string, repeat: boolean, button: boolean) {
      if (paused || (button && code === 'Space')) {
        if (!keys.has(code)) blocked.add(code);
      } else if (!repeat && !blocked.has(code)) {
        keys.add(code);
      }
    },
    release(code: string) {
      keys.delete(code);
      blocked.delete(code);
    },
    clear() {
      keys.clear();
      blocked.clear();
      mouse.left = mouse.right = false;
    },
    resetClock() {
      previous = undefined;
    },
    setPaused(next: boolean) {
      paused = next;
      if (keys.delete('Space')) blocked.add('Space');
      mouse.left = mouse.right = false;
      previous = undefined;
    },
    // Do not count the gap before the first resumed animation frame.
    // The fractional simulation step remains in the caller's accumulator.
    delta(now: number) {
      if (paused) return 0;
      const elapsed =
        previous === undefined ? 0 : Math.min(0.1, Math.max(0, (now - previous) / 1000));
      previous = now;
      return elapsed;
    },
  };
}
