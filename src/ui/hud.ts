import type { DomainEvent, SurfaceTable, WorldSnapshot } from '@shared/index';

const SURFACE_LABELS: SurfaceTable<{ icon: string; label: string }> = {
  asphalt: { icon: '▬', label: '아스팔트' },
  dirt: { icon: '⁖', label: '더트' },
  turf: { icon: '❋', label: '잔디' },
  shallow_water: { icon: '≈', label: '얕은 물' },
  stairs: { icon: '▤', label: '계단' },
};

export interface HudCallbacks {
  readonly onOpenGarage: () => void;
}

export interface HudHandle {
  readonly element: HTMLElement;
  setVisible(visible: boolean): void;
  update(
    snapshot: WorldSnapshot,
    events: readonly DomainEvent[],
    isReplay?: boolean,
    replayReason?: string,
    forceUpdate?: boolean,
  ): void;
  dispose(): void;
}

export const createHud = (parent: HTMLElement, callbacks: HudCallbacks): HudHandle => {
  const root = document.createElement('div');
  root.className = 'race-hud hidden';
  parent.appendChild(root);

  root.innerHTML = `
    <div class="hud-top-left">
      <div class="rank-box">
        <span class="rank-num" data-el="rank">1</span>
        <span class="rank-total" data-el="total">/ 8</span>
      </div>
      <div class="hud-meta">
        <div class="hud-time" data-el="time">00:00.00</div>
        <div class="surface-pill" data-el="surface">▬ 아스팔트</div>
      </div>
    </div>

    <div class="hud-top-center">
      <div class="progress-head">
        <span data-el="mode-label">진행률</span>
        <span data-el="branch-badge" class="branch-badge hidden">⚡ 지름길</span>
      </div>
      <progress class="course-progress" data-el="progress" max="100" value="0" aria-label="코스 진행률"></progress>
    </div>

    <div class="hud-top-right">
      <button type="button" class="hud-btn" data-act="help" aria-expanded="false">?</button>
      <button type="button" class="hud-btn" data-act="garage">개러지</button>
      <div class="hud-help hidden" data-el="help-box">
        <div><kbd>A</kbd>/<kbd>D</kbd> 조향 · <kbd>W</kbd>/<kbd>S</kbd> 페이스</div>
        <div><kbd>좌클릭</kbd>/<kbd>Space</kbd> 스퍼트 · 존</div>
        <div><kbd>우클릭</kbd>/<kbd>Shift</kbd> 코너 린 · 슬립스트림</div>
      </div>
    </div>

    <div class="hud-pip hidden" data-el="pip" role="status" aria-live="polite">
      <div class="pip-avatar" data-el="pip-avatar">⚡</div>
      <div class="pip-text">
        <div class="pip-kicker" data-el="pip-kicker">EVENT</div>
        <div class="pip-label" data-el="pip-label">추월!</div>
      </div>
    </div>

    <div class="hud-bottom-left">
      <div class="state-chip" data-el="chip-lean">◐ 코너 린</div>
      <div class="state-chip" data-el="chip-draft">⇄ 슬립스트림</div>
      <div class="state-chip" data-el="chip-zone">★ ZONE</div>
      <div class="state-chip" data-el="chip-bonk">⚠ 탈진</div>
    </div>

    <div class="hud-bottom-right">
      <div class="speed-display">
        <span class="speed-num" data-el="speed">0</span>
        <span class="speed-unit">km/h</span>
      </div>
      <div class="gauge-stack">
        <label class="gauge-row">
          <span>체력</span>
          <progress class="stamina-bar" data-el="stamina" max="100" value="100" aria-label="잔여 체력"></progress>
        </label>
        <label class="gauge-row">
          <span>ZONE</span>
          <progress class="zone-bar" data-el="zone" max="100" value="25" aria-label="존 게이지"></progress>
        </label>
      </div>
      <div class="skill-banner hidden" data-el="skill"></div>
    </div>
  `;

  const q = <T extends Element>(sel: string): T => root.querySelector(sel) as T;
  const elRank = q<HTMLElement>('[data-el="rank"]');
  const elTotal = q<HTMLElement>('[data-el="total"]');
  const elTime = q<HTMLElement>('[data-el="time"]');
  const elSurface = q<HTMLElement>('[data-el="surface"]');
  const elProgress = q<HTMLProgressElement>('[data-el="progress"]');
  const elModeLabel = q<HTMLElement>('[data-el="mode-label"]');
  const elBranch = q<HTMLElement>('[data-el="branch-badge"]');
  const elSpeed = q<HTMLElement>('[data-el="speed"]');
  const elStamina = q<HTMLProgressElement>('[data-el="stamina"]');
  const elZone = q<HTMLProgressElement>('[data-el="zone"]');
  const elSkill = q<HTMLElement>('[data-el="skill"]');
  const elChipLean = q<HTMLElement>('[data-el="chip-lean"]');
  const elChipDraft = q<HTMLElement>('[data-el="chip-draft"]');
  const elChipZone = q<HTMLElement>('[data-el="chip-zone"]');
  const elChipBonk = q<HTMLElement>('[data-el="chip-bonk"]');
  const elPip = q<HTMLElement>('[data-el="pip"]');
  const elPipAvatar = q<HTMLElement>('[data-el="pip-avatar"]');
  const elPipKicker = q<HTMLElement>('[data-el="pip-kicker"]');
  const elPipLabel = q<HTMLElement>('[data-el="pip-label"]');
  const elHelpBox = q<HTMLElement>('[data-el="help-box"]');
  const btnHelp = q<HTMLButtonElement>('[data-act="help"]');

  btnHelp.addEventListener('click', () => {
    const open = elHelpBox.classList.toggle('hidden');
    btnHelp.setAttribute('aria-expanded', String(!open));
  });

  q<HTMLButtonElement>('[data-act="garage"]').addEventListener('click', () => {
    callbacks.onOpenGarage();
  });

  let pipHideAt = 0;
  let lastRenderAt = 0;

  const showPip = (icon: string, kicker: string, label: string, accent: string): void => {
    elPipAvatar.textContent = icon;
    elPipKicker.textContent = kicker;
    elPipLabel.textContent = label;
    elPip.style.setProperty('--pip-accent', accent);
    elPip.classList.remove('hidden');
    pipHideAt = performance.now() + 2100;
  };

  return {
    element: root,
    setVisible(visible) {
      root.classList.toggle('hidden', !visible);
      if (!visible) elPip.classList.add('hidden');
    },
    update(snapshot, events, isReplay = false, replayReason, forceUpdate = false) {
      const player = snapshot.runners.find((r) => r.isPlayer) ?? snapshot.runners[0];
      if (!player) return;

      // Handle event-driven PiP cut-ins immediately
      for (const ev of events) {
        if (ev.tag === 'zone_activated' && ev.runnerId === player.id) {
          showPip('★', 'ZONE ACTIVE', '초집중 질주!', '#38bdf8');
        } else if (ev.tag === 'overtake' && ev.passerId === player.id) {
          showPip('▲', `RANK ${ev.newRank}`, '추월 성공!', '#facc15');
        } else if (ev.tag === 'slingshot_triggered' && ev.runnerId === player.id) {
          showPip('≫', 'SLINGSHOT', '바람막이 돌파!', '#2dd4bf');
        } else if (ev.tag === 'shortcut_entered' && ev.runnerId === player.id) {
          showPip('⚡', 'SHORTCUT', '지름길 진입!', '#f97316');
        } else if (ev.tag === 'bonk_triggered' && ev.runnerId === player.id) {
          showPip('!', 'STAMINA EMPTY', '탈진 주의!', '#ef4444');
        }
      }

      if (pipHideAt > 0 && performance.now() > pipHideAt) {
        elPip.classList.add('hidden');
        pipHideAt = 0;
      }

      // Low-frequency DOM throttle (~16Hz) to keep main thread lean (bypassed in deterministic testMode!)
      const now = performance.now();
      if (now - lastRenderAt < 58 && !isReplay && !forceUpdate) return;
      lastRenderAt = now;

      const mins = Math.floor(snapshot.elapsedSec / 60);
      const secs = (snapshot.elapsedSec % 60).toFixed(2).padStart(5, '0');
      const surf = SURFACE_LABELS[player.surface];

      elRank.textContent = String(player.rank);
      elTotal.textContent = `/ ${snapshot.runners.length}`;
      elTime.textContent = `${String(mins).padStart(2, '0')}:${secs}`;
      elSurface.textContent = `${surf.icon} ${surf.label}`;
      elProgress.value = Math.round((player.progress01 as number) * 100);
      elModeLabel.textContent = isReplay
        ? `하이라이트 리플레이${replayReason ? ` · ${replayReason}` : ''}`
        : `진행률 ${Math.round((player.progress01 as number) * 100)}%`;
      elBranch.classList.toggle('hidden', player.branchId === 'main');

      elSpeed.textContent = String(Math.round((player.speed as number) * 3.6));
      const stamPct = Math.round(
        ((player.stamina as number) / Math.max(1, player.staminaMax as number)) * 100,
      );
      elStamina.value = stamPct;
      elStamina.classList.toggle('low', stamPct < 25);
      elZone.value = Math.round((player.zoneCharge as number) * 100);
      elZone.classList.toggle('ready', (player.zoneCharge as number) >= 0.99);

      elChipLean.classList.toggle('active', player.locomotion.tag === 'corner_lean');
      elChipDraft.classList.toggle(
        'active',
        player.aero.tag === 'drafting' || player.aero.tag === 'slingshot_burst',
      );
      elChipZone.classList.toggle(
        'active',
        player.locomotion.tag === 'zone' || player.locomotion.tag === 'last_spurt',
      );
      elChipBonk.classList.toggle('active', player.locomotion.tag === 'bonk');

      if (player.activeSkillLabel) {
        elSkill.textContent = `✦ ${player.activeSkillLabel}`;
        elSkill.classList.remove('hidden');
      } else {
        elSkill.classList.add('hidden');
      }
    },
    dispose() {
      root.remove();
    },
  };
};
