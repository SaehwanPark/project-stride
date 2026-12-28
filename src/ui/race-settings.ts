import { AUDIO_CHANNELS, type AudioChannel, type AudioLevels } from '@shared/index';

export interface RaceSettings {
  read(): { levels: AudioLevels; muted: boolean; reducedMotion: boolean };
  onMute(muted: boolean): void;
  onLevel(channel: AudioChannel, level: number): void;
  onMotionChange(reduced: boolean): void;
}

export function raceSettings(settings: RaceSettings) {
  const { levels, muted, reducedMotion } = settings.read();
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
    </div><label class="kit-option">
        <input type="checkbox" name="reduced-motion" ${reducedMotion ? 'checked' : ''}>
        <span><strong>움직임 감소</strong><small>카메라 흔들림과 추가 시야 확장, 잔상 효과를 끕니다.</small></span>
      </label>`;
}

export function bindSettings(root: HTMLElement, settings: RaceSettings, onReduced?: () => void) {
  root.addEventListener('input', (event) => {
    const el = event.target;
    if (!(el instanceof HTMLInputElement)) return;
    const channel = AUDIO_CHANNELS.find((c) => c === el.dataset.channel);
    if (!channel) return;
    settings.onLevel(channel, el.valueAsNumber);
    el.closest('label')!.querySelector('output')!.textContent = el.value + '%';
  });
  root.addEventListener('change', (event) => {
    const el = event.target;
    if (!(el instanceof HTMLInputElement)) return;
    if (el.name === 'mute') settings.onMute(el.checked);
    if (el.name === 'reduced-motion') {
      settings.onMotionChange(el.checked);
      if (el.checked) onReduced?.();
    }
  });
}
