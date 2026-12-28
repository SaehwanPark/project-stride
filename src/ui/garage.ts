import './garage.css';
import source from 'virtual:stride-source';
import { version } from '../../package.json';
import { courseDetails } from './garage-details';
import { asShoeId, asSkillId } from '@shared/branded';
import { AUDIO_CHANNELS, type AudioChannel, type AudioLevels } from '@shared/index';
import type { CampaignStatus, ResolvedStats, StyleTag, TuningError, TuningLoadout } from '@shared/index';
import {
  resolveTuning,
  SHOE_CATALOG,
  SKILL_BUDGET_MAX,
  SKILL_CATALOG,
  STYLE_CATALOG,
  type CompiledTrack,
} from '@sim/index';

const formatTuningError = (error: TuningError): string => {
  switch (error.tag) {
    case 'skill_budget_exceeded':
      return `스킬 코스트 초과 (${error.used}/${error.max} pt). 다른 스킬을 ${error.used - error.max} pt 이상 해제하세요.`;
    case 'duplicate_skill':
      return `같은 스킬을 하나만 선택하세요.`;
    case 'unknown_shoe':
      return `목록에서 러닝화를 다시 선택하세요.`;
    case 'unknown_skill':
      return `목록에서 스킬을 다시 선택하세요.`;
  }
};

export interface GarageCallbacks {
  readonly isolEdition: string | null;
  readonly campaign: () => CampaignStatus;
  readonly onSelectRound: (round: 1 | 2) => void;
  readonly onStartRace: (loadout: TuningLoadout) => void;
  readonly onLoadoutChange: (loadout: TuningLoadout) => void;
  readonly audioSettings: () => { levels: AudioLevels; muted: boolean };
  readonly onMute: (muted: boolean) => void;
  readonly onLevel: (channel: AudioChannel, level: number) => void;
  readonly reducedMotion: boolean;
  readonly onMotionChange: (reduced: boolean) => void;
  readonly previewRunning: boolean;
  readonly onPreview: (running: boolean) => void;
  readonly onToggleEditor?: () => void;
  readonly onLoadCustomVrm?: (url: string) => void;
  readonly onLoadCustomMotion?: (url: string) => void;
}

export interface GarageOverlayHandle {
  readonly element: HTMLElement;
  setOpen(open: boolean): void;
  syncMute(muted: boolean): void;
  syncBuildLabel(): void;
  updateTrack(track: CompiledTrack, bestTimeSec: number | null, loadout: TuningLoadout): void;
  dispose(): void;
}

export const createGarageOverlay = (
  parent: HTMLElement,
  initialTrack: CompiledTrack,
  initialLoadout: TuningLoadout,
  bestTimeSec: number | null,
  callbacks: GarageCallbacks,
): GarageOverlayHandle => {
  let track = initialTrack;
  let bestSec = bestTimeSec;
  let loadout: TuningLoadout = {
    style: initialLoadout.style,
    shoeId: initialLoadout.shoeId,
    skillIds: [...initialLoadout.skillIds],
  };
  const initial = resolveTuning(initialLoadout);
  let lastValidStats = initial.ok ? initial.value : null;
  let prevStats: ResolvedStats | null = null;
  let currentError: TuningError | null = initial.ok ? null : initial.error;

  const root = document.createElement('section');
  root.className = 'garage-overlay';
  root.setAttribute('aria-label', '레이스 준비 및 튜닝 개러지');
  parent.appendChild(root);

  const tabs = ['주법', '러닝화', '스킬', '코스', '설정'] as const;
  const developerMode = new URLSearchParams(location.search).get('editor') === '1';
  let reducedMotion = callbacks.reducedMotion;
  let running = callbacks.previewRunning;
  let panel = 0;

  const stat = (label: string, value: number, prev: number, precision: number) => {
    const delta = +(value - prev).toFixed(precision);
    return `<div><small>${label}</small><strong>${value.toFixed(precision)}</strong>
      <span class="${delta > 0 ? 'up' : 'down'}">${delta ? (delta > 0 ? '+' : '') + delta : ''}</span></div>`;
  };

  const stats = () => {
    if (!lastValidStats) return '';
    const a = lastValidStats;
    const b = prevStats ?? a;
    return `<div class="kit-stats" aria-live="polite" aria-label="현재 능력과 직전 선택 대비 변화">
        ${stat('최고속 km/h', a.baseTopSpeed * 3.6, b.baseTopSpeed * 3.6, 1)}
        ${stat('가속력', a.accel, b.accel, 2)}
        ${stat('코너링', a.cornerGrip, b.cornerGrip, 2)}
        ${stat('체력 효율 %', a.staminaEfficiency * 100, b.staminaEfficiency * 100, 0)}
      </div>`;
  };

  const soundOptions = () => {
    const { levels, muted } = callbacks.audioSettings();
    const names = { master: '전체', effects: '효과', music: '음악', voice: '보이스' };
    return `<div class="mix-panel">
      <label class="mix-mute">
        <input type="checkbox" name="mute" ${muted ? 'checked' : ''}>음소거 <kbd>M</kbd>
      </label>
      ${AUDIO_CHANNELS.map(
        (channel) => `<label class="mix-channel">
        <span>${names[channel]}</span>
        <input type="range" min="0" max="100" value="${levels[channel]}" data-channel="${channel}">
        <output>${levels[channel]}%</output>
      </label>`,
      ).join('')}
    </div>`;
  };

  const renderChoices = () => {
    if (panel === 0) {
      return (['balanced', 'pitch', 'stride'] as StyleTag[])
        .map((tag) => {
          const option = STYLE_CATALOG[tag];
          return `<label class="kit-option">
          <input type="radio" name="running-style" value="${tag}" ${loadout.style === tag ? 'checked' : ''}>
          <span><strong>${option.nameKo}</strong><small>${option.descriptionKo}</small></span>
          <span class="option-code">${option.nameEn}</span>
        </label>`;
        })
        .join('');
    }
    if (panel === 1) {
      const items = SHOE_CATALOG.map(
        (shoe) =>
          `<label class="kit-option shoe-pick">
            <input type="radio" name="shoe-id" value="${shoe.id}" ${loadout.shoeId === shoe.id ? 'checked' : ''}>
            <img width="102" height="54" alt="" src="/assets/characters/shoes/${shoe.id}.png">
            <span><strong>${shoe.nameKo}</strong><small>${shoe.descriptionKo}</small></span>
          </label>`,
      ).join('');
      return `<div class="shoe-pairs">${items}</div>`;
    }
    if (panel === 2)
      return SKILL_CATALOG.map(
        (skill) =>
          `<label class="kit-option">
        <input type="checkbox" data-skill="${skill.id}" ${loadout.skillIds.includes(skill.id) ? 'checked' : ''}>
        <span><strong>${skill.nameKo}</strong><small>${skill.descriptionKo}</small></span>
        <b>${skill.cost} pt</b>
      </label>`,
      ).join('');
    if (panel === 4)
      return `${soundOptions()}<label class="kit-option">
        <input type="checkbox" name="reduced-motion" ${reducedMotion ? 'checked' : ''}>
        <span><strong>움직임 감소</strong><small>카메라 흔들림과 추가 시야 확장, 잔상 효과를 끕니다.</small></span>
      </label>`;
    return lastValidStats ? courseDetails(track, lastValidStats, prevStats) : '';
  };

  const syncBuildLabel = () => {
    const model = callbacks.isolEdition ? '한이솔 ' + callbacks.isolEdition : '01 미사용';
    root.querySelector('.garage-build strong')!.textContent = 'v' + version + ' · ' + model;
    root.querySelector('.garage-build span')!.textContent = source;
  };

  const render = () => {
    const previousFocus = document.activeElement;
    const focusIndex = Array.from(root.querySelectorAll('input,button')).findIndex(
      (el) => el === previousFocus,
    );
    const scroll = root.querySelector('.kit-body')?.scrollTop ?? 0;
    const shoe = SHOE_CATALOG.find((s) => s.id === loadout.shoeId);
    const used = SKILL_CATALOG.reduce(
      (sum, s) => sum + (loadout.skillIds.includes(s.id) ? s.cost : 0),
      0,
    );
    const { round, unlocked, coastAvailable, harborAvailable, sessionOnly } = callbacks.campaign();
    const locked = !unlocked || !harborAvailable;
    const hint = !harborAvailable ? '불러오기 실패' : !unlocked ? '01 완주 시 열림' : '';
    const best = bestSec === null ? '첫 도전' : `내 고스트 ${bestSec.toFixed(2)}초`;
    root.innerHTML = `
      <section class="garage-hero" aria-label="선수 미리보기">
        <div class="stride-wordmark"><i></i>STRIDE</div>
        <div class="garage-build"><strong></strong><span></span></div>
        <div class="runner-id">
          <div><strong>한이솔</strong><b>01</b></div>
          <span>${STYLE_CATALOG[loadout.style].nameKo} · ${shoe?.nameKo ?? '러닝화 선택'}</span>
        </div>
        <button class="motion-toggle" type="button" data-act="preview" aria-pressed="${running}">${running ? 'Ⅱ  정지 자세' : '▷  주법 보기'}</button>
      </section>
      <div class="garage-shell">
        <header class="race-title">
          <div class="entry-meta">
            <div class="tour" role="group" aria-label="대회 선택">
              <button data-act="coast" aria-pressed="${round === 1}" ${coastAvailable ? '' : 'disabled'}>01 해안 신사${coastAvailable ? '' : ' · 오류'}</button>
              <button data-act="harbor" aria-pressed="${round === 2}" ${locked ? 'disabled' : ''}>02 노을항${hint ? ` · ${hint}` : ''}</button>
            </div>
            <span role="status">${!round ? '연습 · ' : sessionOnly ? '이 탭 한정 · ' : ''}${best}</span>
          </div>
          <h1></h1>
          <div class="race-detail">${Math.round(track.totalLength).toLocaleString('ko-KR')} m <i></i> ${track.branchList.length}개 지름길 <i></i> 8인 레이스</div>
        </header>
        ${stats()}
        <div class="kit-tabs" role="tablist" aria-label="출전 설정">
          ${tabs.map((title, i) => `<button role="tab" id="kit-tab-${i}" aria-controls="kit-panel" tabindex="${panel === i ? 0 : -1}" data-panel="${i}" aria-selected="${panel === i}">${title}${i === 2 ? ` <small>${used}/${SKILL_BUDGET_MAX}</small>` : ''}</button>`).join('')}
        </div>
        <div class="kit-body" role="tabpanel" id="kit-panel" aria-labelledby="kit-tab-${panel}" ${panel === 3 ? 'tabindex="0"' : ''}>
          ${renderChoices()}
          ${
            developerMode
              ? `<details class="kit-dev"><summary>개발 도구</summary>
            <button data-act="editor">코스 에디터</button>
            <label>VRM 교체<input type="file" accept=".vrm,.glb" data-act="upload-vrm"></label>
            <label>모션 교체<input type="file" accept=".glb,.gltf" data-act="upload-motion"></label>
          </details>`
              : ''
          }
        </div>
        ${currentError ? `<div class="kit-error" role="alert">${formatTuningError(currentError)} <button data-act="undo">되돌리기</button></div>` : ''}
        <footer class="kit-footer">
          <div class="kit-help"><span><kbd>A D</kbd> 조향</span><span><kbd>W S</kbd> 페이스</span><span><kbd>Shift</kbd> 린·추종</span><span><kbd>Space</kbd> 스퍼트</span></div>
          <button type="button" class="launch" data-act="start" ${currentError ? 'disabled' : ''}>레이스 출발 <kbd>Enter</kbd><span aria-hidden="true">➜</span></button>
        </footer>
      </div>`;
    syncBuildLabel();
    root.querySelector('h1')!.textContent = track.nameKo;
    const description = root.querySelector('[data-course-description]');
    if (description) description.textContent = track.descriptionKo;
    const container = root.querySelector('.kit-body')!;
    container.scrollTop = scroll;
    if (focusIndex >= 0) {
      const focus = root.querySelectorAll<HTMLElement>('input,button')[focusIndex];
      focus?.focus({ preventScroll: true });
      focus?.closest('.kit-option')?.scrollIntoView({ block: 'nearest' });
    }
  };

  let valid = loadout;
  const apply = (next: TuningLoadout) => {
    const result = resolveTuning(next);
    loadout = next;
    if (result.ok) {
      prevStats = lastValidStats;
      lastValidStats = result.value;
      valid = loadout;
      currentError = null;
      callbacks.onLoadoutChange(next);
    } else {
      currentError = result.error;
      // Changing shoes during a budget error still previews that shoe with the last valid skills.
      if (result.error.tag === 'skill_budget_exceeded') {
        const preview = { ...next, skillIds: valid.skillIds };
        const stats = resolveTuning(preview);
        if (stats.ok) {
          valid = preview;
          prevStats = lastValidStats;
          lastValidStats = stats.value;
          callbacks.onLoadoutChange(valid);
        }
      }
    }
    render();
  };
  const selectPanel = (index: number) => {
    panel = (index + tabs.length) % tabs.length;
    render();
    root.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
    root.querySelector('.kit-body')!.scrollTop = 0;
  };
  const launch = () => {
    if (!currentError) callbacks.onStartRace(loadout);
  };
  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('button');
    if (!button) return;
    if (button.dataset.panel !== undefined) selectPanel(Number(button.dataset.panel));
    switch (button.dataset.act) {
      case 'coast':
      case 'harbor':
        callbacks.onSelectRound(button.dataset.act === 'coast' ? 1 : 2);
        break;
      case 'start':
        launch();
        break;
      case 'editor':
        callbacks.onToggleEditor?.();
        break;
      case 'preview':
        running = !running;
        callbacks.onPreview(running);
        render();
        break;
      case 'undo':
        apply(valid);
        root.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
        break;
    }
  });
  root.addEventListener('input', (event) => {
    const el = event.target;
    if (!(el instanceof HTMLInputElement)) return;
    const channel = AUDIO_CHANNELS.find((c) => c === el.dataset.channel);
    if (!channel) return;
    callbacks.onLevel(channel, el.valueAsNumber);
    el.closest('label')!.querySelector('output')!.textContent = el.value + '%';
  });
  root.addEventListener('change', (event) => {
    const el = event.target;
    if (!(el instanceof HTMLInputElement)) return;
    if (el.name === 'mute') callbacks.onMute(el.checked);
    if (el.name === 'reduced-motion') {
      reducedMotion = el.checked;
      callbacks.onMotionChange(reducedMotion);
      if (reducedMotion) {
        running = false;
        callbacks.onPreview(false);
        render();
      }
    }
    if (el.name === 'running-style') apply({ ...loadout, style: el.value as StyleTag });
    if (el.name === 'shoe-id') apply({ ...loadout, shoeId: asShoeId(el.value) });
    if (el.dataset.skill) {
      const skill = asSkillId(el.dataset.skill);
      apply({
        ...loadout,
        skillIds: el.checked
          ? [...loadout.skillIds, skill]
          : loadout.skillIds.filter((id) => id !== skill),
      });
    }
    const file = el.files?.[0];
    if (file && el.dataset.act === 'upload-vrm')
      callbacks.onLoadCustomVrm?.(URL.createObjectURL(file));
    if (file && el.dataset.act === 'upload-motion')
      callbacks.onLoadCustomMotion?.(URL.createObjectURL(file));
  });

  const onKey = (event: KeyboardEvent) => {
    if (root.classList.contains('hidden') || event.repeat || event.isComposing) return;
    const target = event.target;
    if (!(target instanceof HTMLElement) || (target !== document.body && !root.contains(target)))
      return;
    if (
      target.hasAttribute('data-panel') &&
      ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)
    ) {
      event.preventDefault();
      selectPanel(
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? tabs.length - 1
            : panel + (event.key === 'ArrowLeft' ? -1 : 1),
      );
    } else if (event.key === 'Enter' && !target.closest('button,details,.mix-panel')) {
      event.preventDefault();
      launch();
    }
  };
  window.addEventListener('keydown', onKey);
  render();
  return {
    element: root,
    syncBuildLabel,
    setOpen(open) {
      root.classList.toggle('hidden', !open);
    },
    syncMute(muted) {
      const toggle = root.querySelector<HTMLInputElement>('[name="mute"]');
      if (toggle) toggle.checked = muted;
    },
    updateTrack(nextTrack, best, nextKit) {
      track = nextTrack;
      bestSec = best;
      const result = resolveTuning(nextKit);
      if (result.ok) {
        valid = loadout = nextKit;
        prevStats = currentError = null;
        lastValidStats = result.value;
      }
      render();
    },
    dispose() {
      window.removeEventListener('keydown', onKey);
      root.remove();
    },
  };
};
