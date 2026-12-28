import type { WorldSnapshot } from '@shared/index';
import { SIM_HZ } from '@sim/constants';
import { COURSE_SCALE } from '@sim/course-scale';
import { straight } from '@sim/straight';
import type { StraightAngle } from '@view/straight';
import './straight.css';

interface Controls {
  toggle(): void;
  twoCycles(): void;
  seek(time: number): void;
  step(by: number): void;
  camera(view?: StraightAngle): void;
}

const titles = {
  side: '측면',
  fixed: '고정',
  front: '전방',
  quarter: '뒤 사선',
  chase: '낮은 추격',
};
const choices = [undefined, 'side', 'front', 'quarter', 'chase'] as const;
const designSpeed = 25.3;

export function straightHud(ui: HTMLElement, controls: Controls) {
  const root = document.createElement('section');
  root.className = 'straight';
  root.innerHTML = `
    <header>
      <a href="./">‹ 개러지</a>
      <div><b>01 한이솔 · 직선 시안</b><small>템포 하이브리드 · 무음 · 기록 저장 안 함</small></div>
    </header>
    <aside aria-label="같은 시간 동안의 직선 거리">
      <div><strong>실거리 1:1</strong><span data-speed></span><b data-run></b></div>
      <div><span>기존 경기 설계점</span><span>${designSpeed} m/s · ${Math.round(designSpeed * 3.6)} km/h</span><b data-official></b></div>
      <div><span>설계점의 화면 이동</span><span>${(designSpeed * COURSE_SCALE).toFixed(2)} m/s</span><b data-screen></b></div>
      <small>등속 계산 · 실제 경기 기록과 별개</small>
    </aside>
    <footer>
      <div class="straight-views">
        <b data-view></b>
        <span>눈금 1 m · 노랑 5 m</span>
        <span data-contact></span>
        <button data-hide>수치 숨김 H</button>
      </div>
      <div class="straight-timeline">
        <button data-play></button><button data-pair title="처음 두 주기 재생 · 화살표로 한 틱씩 이동">두 주기</button>
        <input aria-label="직선 구간 탐색" type="range" min="0" step="1" max="${straight.seconds * SIM_HZ}">
        <span data-time></span>
        <nav aria-label="카메라">${choices.map((view, i) => `<button data-angle="${i}" title="단축키 ${i}">${view ? titles[view] : '자동'}</button>`).join('')}</nav>
      </div>
    </footer>`;
  ui.append(root);
  const el = (key: string) => root.querySelector<HTMLElement>('[data-' + key + ']')!;
  const play = el('play'),
    hide = el('hide'),
    time = el('time'),
    view = el('view');
  const speed = el('speed'),
    run = el('run'),
    official = el('official'),
    screen = el('screen');
  const contact = el('contact');
  const seek = root.querySelector('input')!;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-angle]')];
  play.onclick = controls.toggle;
  el('pair').onclick = controls.twoCycles;
  seek.oninput = () => controls.seek(seek.valueAsNumber / SIM_HZ);
  buttons.forEach((button, i) => {
    button.onclick = () => controls.camera(choices[i]);
  });
  const numbers = () => {
    const blind = root.classList.toggle('straight-blind');
    hide.textContent = blind ? '수치 보기 H' : '수치 숨김 H';
  };
  hide.onclick = numbers;
  window.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    const { code } = event;
    if (code === 'Escape') {
      window.location.assign('./');
      return;
    }
    if (code === 'KeyH' && !event.repeat) numbers();
    if (code === 'ArrowLeft' || code === 'ArrowRight') {
      event.preventDefault();
      controls.step(code === 'ArrowRight' ? 1 : -1);
    }
    if (event.repeat) return;
    if (/^Digit[0-4]$/.test(code)) controls.camera(choices[Number(code.slice(-1))]);
    if (code === 'KeyW' || (code === 'Space' && !(event.target instanceof HTMLButtonElement))) {
      event.preventDefault();
      controls.toggle();
    }
  });
  return {
    update(
      snapshot: WorldSnapshot,
      shot: StraightAngle,
      choice: StraightAngle | undefined,
      playing: boolean,
    ) {
      const { elapsedSec, tick } = snapshot;
      const runner = snapshot.runners[0]!;
      const event = runner.lastContact!;
      const phase = (runner.stridePhase / (2 * Math.PI)) % 0.5;
      const reference = elapsedSec * designSpeed;
      contact.textContent =
        phase < event.stance ? (event.foot === 'left' ? '왼발 지지' : '오른발 지지') : '비행';
      speed.textContent =
        runner.speed.toFixed(1) + ' m/s · ' + (runner.speed * 3.6).toFixed(1) + ' km/h';
      run.textContent = (runner.s - straight.start).toFixed(2) + ' m';
      official.textContent = reference.toFixed(2) + ' m';
      screen.textContent = (reference * COURSE_SCALE).toFixed(2) + ' m';
      time.textContent = elapsedSec.toFixed(3) + ' s · ' + tick + '틱';
      view.textContent = titles[shot];
      seek.valueAsNumber = tick;
      play.textContent = playing
        ? '일시정지 W'
        : elapsedSec >= straight.seconds
          ? '다시 보기 W'
          : '재생 W';
      buttons.forEach((button, i) =>
        button.setAttribute('aria-pressed', String(choice === choices[i])),
      );
    },
  };
}
