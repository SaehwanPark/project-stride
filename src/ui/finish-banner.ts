import type { RaceSummary } from '@shared/index';
import { verdict } from './verdict';

export const createFinishBanner = (parent: HTMLElement, skip: () => void) => {
  const bar = document.createElement('section');
  bar.className = 'finish-strip hidden';
  bar.innerHTML =
    '<div><strong></strong><span></span></div><button type="button" class="btn-secondary" data-act="skip-finish">결과 보기 <kbd>Esc</kbd></button>';
  bar.querySelector('button')!.addEventListener('click', skip);
  parent.appendChild(bar);
  return {
    show(summary: RaceSummary) {
      const { place, margin } = verdict(summary);
      bar.querySelector('strong')!.textContent = place;
      bar.querySelector('span')!.textContent = margin;
      bar.classList.remove('hidden');
    },
    hide() {
      bar.classList.add('hidden');
    },
  };
};
