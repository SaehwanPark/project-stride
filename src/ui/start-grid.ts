import { litSignals } from '@shared/start-signal';
import './start-grid.css';

export { GRID_SECONDS } from '@shared/start-signal';

export const createStartGrid = (host: HTMLElement, onSkip: () => void) => {
  const grid = document.createElement('section');
  grid.className = 'start-grid hidden';
  grid.innerHTML = `<div class="grid-light" role="status">
    <div><i></i><i></i><i></i></div>
    <strong></strong>
  </div>
  <div class="grid-entry">
    <b>01</b><div><strong>한이솔</strong><span></span></div>
  </div>
  <button type="button">건너뛰기 <kbd>Esc</kbd></button>`;
  host.appendChild(grid);
  const caption = grid.querySelector('.grid-entry span')!;
  const count = grid.querySelector('.grid-light strong')!;
  const lamps = grid.querySelectorAll('i');
  const button = grid.querySelector('button')!;
  button.addEventListener('click', onSkip);
  let previous = -1;
  return {
    begin(shoe: string) {
      caption.textContent = shoe;
      previous = -1;
      grid.classList.remove('hidden', 'go');
      button.hidden = false;
    },
    hide() {
      if (!grid.classList.contains('hidden')) grid.classList.add('hidden');
    },
    signal() {
      grid.classList.remove('hidden');
      grid.classList.add('go');
      button.hidden = true;
      count.textContent = '출발!';
    },
    update(elapsed: number) {
      const stage = litSignals(elapsed);
      if (stage === previous) return false;
      previous = stage;
      grid.classList.toggle('counting', stage > 0);
      count.textContent = stage > 0 ? String(4 - stage) : '출발 준비';
      lamps.forEach((lamp, i) => lamp.classList.toggle('lit', i < stage));
      return stage > 0;
    },
  };
};
