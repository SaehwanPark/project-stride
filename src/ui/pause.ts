import { bindSettings, raceSettings, type RaceSettings } from './race-settings';
import './pause.css';

type Page = 'menu' | 'settings' | 'leave';

export function createPauseMenu(
  host: HTMLElement,
  settings: RaceSettings,
  resume: () => void,
  leave: () => void,
) {
  const dialog = document.createElement('dialog');
  dialog.className = 'race-pause';
  dialog.setAttribute('aria-labelledby', 'pause-heading');
  dialog.innerHTML = `
    <header><b>STRIDE</b><span></span></header>
    <h1 id="pause-heading"></h1>
    <div class="pause-actions"></div>
    <footer></footer>`;
  host.appendChild(dialog);
  const controls = dialog.querySelector<HTMLElement>('.pause-actions')!;
  const heading = dialog.querySelector('h1')!;
  const keys = dialog.querySelector('footer')!;
  const context = dialog.querySelector('header span')!;
  let page: Page = 'menu';
  bindSettings(dialog, settings);

  const show = (next: Page, focus?: string) => {
    page = next;
    const menu = page === 'menu';
    const options = page === 'settings';
    heading.textContent = menu ? '일시정지' : options ? '설정' : '메인 메뉴로 나갈까요?';
    controls.innerHTML = menu
      ? `<button type="button" data-action="resume"><i aria-hidden="true">▶</i>계속 달리기</button>
         <button type="button" data-action="settings">설정</button>
         <button type="button" data-action="leave">메인 메뉴</button>`
      : options
        ? raceSettings(settings) + '<button type="button" data-action="back">돌아가기</button>'
        : `<p>이번 레이스는 기록에 남지 않습니다.<br>기존 최고 기록과 설정은 유지됩니다.</p>
           <button type="button" data-action="back">취소</button>
           <button type="button" data-action="confirm">레이스 중단하고 나가기</button>`;
    keys.innerHTML = options
      ? '<span><kbd>↑ ↓</kbd> 이동</span><span><kbd>← →</kbd> 음량</span><span><kbd>Esc</kbd> 뒤로</span>'
      : `<span><kbd>↑ ↓</kbd> 이동</span><span><kbd>Enter</kbd> 선택</span><span><kbd>Esc</kbd> ${menu ? '재개' : '뒤로'}</span>`;
    if (!dialog.open) dialog.showModal();
    controls
      .querySelector<HTMLElement>(focus ? '[data-action="' + focus + '"]' : 'input,button')
      ?.focus();
  };

  const back = () => (page === 'menu' ? resume() : show('menu', page));
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    back();
  });
  dialog.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    switch (event.target.closest('button')?.dataset.action) {
      case 'resume':
        resume();
        break;
      case 'settings':
        show('settings');
        break;
      case 'leave':
        show('leave');
        break;
      case 'back':
        back();
        break;
      case 'confirm':
        leave();
        break;
    }
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.repeat && (event.key === 'Enter' || event.code === 'Space')) {
      event.preventDefault();
      return;
    }
    if (
      event.key === 'Enter' &&
      event.target instanceof HTMLInputElement &&
      event.target.type === 'checkbox'
    ) {
      event.preventDefault();
      event.target.click();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const items = Array.from(controls.querySelectorAll<HTMLElement>('button,input'));
    const index = items.findIndex((item) => item === document.activeElement);
    items[(items.length + index + (event.key === 'ArrowDown' ? 1 : -1)) % items.length]?.focus();
  });
  return {
    open(rank: number, elapsed: number) {
      const minutes = Math.floor(elapsed / 60);
      const seconds = String(Math.floor(elapsed % 60)).padStart(2, '0');
      context.textContent = rank + '위   /   ' + minutes + ':' + seconds;
      show('menu');
    },
    close() {
      dialog.close();
      // A focused HUD button would consume the next fresh Space.
      if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
    },
    back,
    syncMute(muted: boolean) {
      const toggle = controls.querySelector<HTMLInputElement>('[name="mute"]');
      if (toggle) toggle.checked = muted;
    },
  };
}
