import { METRE_RACE_ID } from '@sim/course-scale';
import type {
  DomainEvent,
  RunnerSnapshot,
  SurfaceSegment,
  SurfaceTable,
  WorldSnapshot,
} from '@shared/index';
import { draftHint, draftLabel, sameDraft, type DraftHint } from './draft-hint';

const DRAFT_IDLE = '⇄ 슬립스트림';

function zoneAction(player: RunnerSnapshot): string | null {
  switch (player.zoneStatus) {
    case 'active':
      return '★ ZONE';
    case 'ready':
      return '★ ZONE · Space';
    case 'repress':
      return '★ ZONE · 떼고 다시 누르기';
    case 'charging':
    case 'blocked':
      return player.locomotion.tag === 'last_spurt' ? '≫ 스퍼트' : null;
  }
}

const SURFACE_LABELS: SurfaceTable<{ icon: string; label: string }> = {
  asphalt: { icon: '▬', label: '아스팔트' },
  dirt: { icon: '⁖', label: '더트' },
  turf: { icon: '❋', label: '잔디' },
  shallow_water: { icon: '≈', label: '얕은 물' },
  stairs: { icon: '▤', label: '계단' },
};

const setLabel = (el: HTMLElement, value: string) => {
  if (el.textContent !== value) el.textContent = value;
};

const setProgress = (el: HTMLProgressElement, value: number) => {
  if (el.value !== value) el.value = value;
};

export interface HudCallbacks {
  readonly onPause: () => void;
  readonly onRetire: () => void;
}

export interface HudHandle {
  readonly element: HTMLElement;
  setCourse(surfaces: readonly SurfaceSegment[]): void;
  setVisible(visible: boolean): void;
  update(
    snapshot: WorldSnapshot,
    events: readonly DomainEvent[],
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
      <div class="mini-track" data-el="mini-track" aria-label="실시간 코스 및 순위 위치 바">
        <div class="mini-track-bands" data-el="mini-bands"></div>
        <div class="mini-track-dots" data-el="mini-dots"></div>
      </div>
      <progress class="course-progress sr-only" data-el="progress" max="100" value="0" aria-label="코스 진행률"></progress>
    </div>

    <div class="hud-top-right">
      <button type="button" class="hud-btn" data-act="help" aria-expanded="false">?</button>
      <button type="button" class="hud-btn" data-act="pause">일시정지 <kbd>Esc</kbd></button>
      <div class="hud-help hidden" data-el="help-box">
        <div><kbd>A</kbd>/<kbd>D</kbd> 조향 · <kbd>W</kbd>/<kbd>S</kbd> 페이스</div>
        <div><kbd>좌클릭</kbd>/<kbd>Space</kbd> 스퍼트 · ZONE 안내 시 재입력</div>
        <div><kbd>우클릭</kbd>/<kbd>Shift</kbd> 코너 린 · 추종</div>
        <div>추종 100%에서 <kbd>A</kbd> 또는 <kbd>D</kbd>로 추월</div>
        <button type="button" class="hud-btn" data-act="retire">기권하고 결과 보기</button>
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
      <div class="state-chip" data-el="chip-draft">${DRAFT_IDLE}</div>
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
  const elMiniBands = q<HTMLElement>('[data-el="mini-bands"]');
  const elMiniDots = q<HTMLElement>('[data-el="mini-dots"]');
  const bands: SurfaceTable<string> = {
    asphalt: '#64748b', turf: '#22c55e', dirt: '#d97706', shallow_water: '#06b6d4', stairs: '#d6c7ad',
  };
  const elSpeed = q<HTMLElement>('[data-el="speed"]');
  const elStamina = q<HTMLProgressElement>('[data-el="stamina"]');
  const elZone = q<HTMLProgressElement>('[data-el="zone"]');
  const elSkill = q<HTMLElement>('[data-el="skill"]');
  const elChipLean = q<HTMLElement>('[data-el="chip-lean"]');
  const elChipDraft = q<HTMLElement>('[data-el="chip-draft"]');
  let lastDraft: DraftHint | null = null;
  const setDraft = (label: string | null) => {
    elChipDraft.classList.toggle('active', label !== null);
    setLabel(elChipDraft, label ?? DRAFT_IDLE);
  };
  const elChipZone = q<HTMLElement>('[data-el="chip-zone"]');
  const elChipBonk = q<HTMLElement>('[data-el="chip-bonk"]');
  let lastPlayer: RunnerSnapshot | null = null;
  const elPip = q<HTMLElement>('[data-el="pip"]');
  const elPipAvatar = q<HTMLElement>('[data-el="pip-avatar"]');
  const elPipKicker = q<HTMLElement>('[data-el="pip-kicker"]');
  const elPipLabel = q<HTMLElement>('[data-el="pip-label"]');
  q<HTMLButtonElement>('[data-act="retire"]').addEventListener('click', callbacks.onRetire);
  const elHelpBox = q<HTMLElement>('[data-el="help-box"]');
  const btnHelp = q<HTMLButtonElement>('[data-act="help"]');

  btnHelp.addEventListener('click', (event) => {
    const hidden = elHelpBox.classList.toggle('hidden');
    btnHelp.setAttribute('aria-expanded', String(!hidden));
    // Pointer clicks return Space to racing. Keyboard clicks have a zero click count.
    if (event.detail > 0) btnHelp.blur();
  });

  q<HTMLButtonElement>('[data-act="pause"]').addEventListener('click', () => {
    elHelpBox.classList.add('hidden');
    btnHelp.setAttribute('aria-expanded', 'false');
    callbacks.onPause();
  });

  // Bib order is fixed within a race. Reuse the markers and update only their coordinates.
  const dots: HTMLElement[] = [];
  const positionDots = (runners: WorldSnapshot['runners']) => {
    while (dots.length > runners.length) dots.pop()?.remove();
    runners.forEach((runner, index) => {
      let dot = dots[index];
      if (!dot) {
        dot = document.createElement('span');
        dot.className = runner.isPlayer ? 'mini-dot player' : 'mini-dot';
        dot.style.backgroundColor = '#' + runner.colorHex.toString(16).padStart(6, '0');
        elMiniDots.appendChild(dot);
        dots.push(dot);
      }
      dot.style.left = (runner.progress01 * 100).toFixed(1) + '%';
    });
  };

  let gainUntil = 0;
  let pipHideAt = 0;
  let raceTime = 0;
  let lastRenderAt = 0;

  const showPip = (icon: string, kicker: string, label: string, accent: string): void => {
    elPipAvatar.textContent = icon;
    elPipKicker.textContent = kicker;
    elPipLabel.textContent = label;
    elPip.style.setProperty('--pip-accent', accent);
    elPip.classList.remove('hidden');
    pipHideAt = raceTime + 2.1;
  };

  return {
    element: root,
    setCourse(surfaces) {
      elMiniBands.replaceChildren(...surfaces.map(({ startT, endT, surface }) => {
        const band = document.createElement('span');
        band.style.width = (endT - startT) * 100 + '%';
        band.style.background = bands[surface];
        return band;
      }));
    },
    setVisible(visible) {
      root.classList.toggle('hidden', !visible);
      if (!visible) {
        setLabel(elModeLabel, '진행률');
        lastDraft = null;
        lastPlayer = null;
        setDraft(null);
        elPip.classList.add('hidden');
        elHelpBox.classList.add('hidden');
        btnHelp.setAttribute('aria-expanded', 'false');
        if (dots.length) {
          dots.length = 0;
          elMiniDots.replaceChildren();
        }
        gainUntil = pipHideAt = lastRenderAt = 0;
      }
    },
    update(snapshot, events, forceUpdate = false) {
      const player = snapshot.runners.find((r) => r.isPlayer) ?? snapshot.runners[0];
      if (!player) return;

      raceTime = snapshot.elapsedSec;
      // A rank change and its notification must land on the same frame.
      setLabel(elRank, String(player.rank));
      for (const ev of events) {
        if (ev.tag === 'zone_activated' && ev.runnerId === player.id) {
          showPip('★', 'ZONE ACTIVE', '초집중 질주!', '#38bdf8');
        } else if (ev.tag === 'overtake' && ev.passerId === player.id) {
          gainUntil = ev.tick + 54;
        } else if (ev.tag === 'overtake' && ev.passedId === player.id) {
          gainUntil = 0;
        } else if (ev.tag === 'slingshot_triggered' && ev.runnerId === player.id) {
          showPip('≫', 'SLINGSHOT', '바람막이 돌파!', '#2dd4bf');
        } else if (ev.tag === 'draft_lost' && ev.runnerId === player.id) {
          showPip('↗', 'DRAFT LOST', '추종 해제', '#fbbf24');
        } else if (ev.tag === 'shortcut_entered' && ev.runnerId === player.id) {
          showPip('⚡', 'SHORTCUT', '지름길 진입!', '#f97316');
        } else if (ev.tag === 'bonk_triggered' && ev.runnerId === player.id) {
          showPip('!', 'STAMINA EMPTY', '탈진 주의!', '#ef4444');
        }
      }

      elRank.classList.toggle('gained', snapshot.tick < gainUntil);
      if (pipHideAt > 0 && raceTime > pipHideAt) {
        elPip.classList.add('hidden');
        pipHideAt = 0;
      }

      // Distance and the call use this same snapshot. Even a short gauge
      // delay can leave "101 m" under the last-100 caption.
      const measured = snapshot.stageId === METRE_RACE_ID;
      const progress = Math.round(player.progress01 * 100);
      if (measured) {
        const left = Math.ceil((1 - player.progress01) * snapshot.totalLength);
        const pct = left > 0 ? Math.min(99, progress) : 100;
        setProgress(elProgress, pct);
        setLabel(elModeLabel, `${pct}% · 본선 기준 ${left} m 남음`);
      }

      const now = performance.now();
      // A new action and its neighboring gauges must agree on the first visible frame.
      const draft = draftHint(player.aero, snapshot.runners);
      const refresh = forceUpdate || snapshot.tick === 0 || now - lastRenderAt >= 58;
      const sameAction =
        lastPlayer?.zoneStatus === player.zoneStatus &&
        lastPlayer.locomotion.tag === player.locomotion.tag;
      if (!refresh && sameAction && sameDraft(lastDraft, draft)) return;
      lastPlayer = player;
      lastDraft = draft;
      setDraft(draftLabel(player, draft, snapshot.stageId === METRE_RACE_ID));
      lastRenderAt = now;

      const mins = Math.floor(snapshot.elapsedSec / 60);
      const secs = (snapshot.elapsedSec % 60).toFixed(2).padStart(5, '0');
      const surf = SURFACE_LABELS[player.surface];

      setLabel(elTotal, `/ ${snapshot.runners.length}`);
      elTime.textContent = `${String(mins).padStart(2, '0')}:${secs}`;
      setLabel(elSurface, `${surf.icon} ${surf.label}`);
      if (!measured) {
        setProgress(elProgress, progress);
        setLabel(elModeLabel, `진행률 ${progress}%`);
      }
      elBranch.classList.toggle('hidden', player.branchId === 'main');

      positionDots(snapshot.runners);

      setLabel(elSpeed, String(Math.round((player.speed as number) * 3.6)));
      const stamPct = Math.round(
        ((player.stamina as number) / Math.max(1, player.staminaMax as number)) * 100,
      );
      setProgress(elStamina, stamPct);
      elStamina.classList.toggle('low', stamPct < 25);
      setProgress(elZone, Math.round((player.zoneCharge as number) * 100));
      const charged = player.zoneStatus !== 'charging' && player.zoneStatus !== 'active';
      elZone.classList.toggle('charged', charged);

      elChipLean.classList.toggle('active', player.locomotion.tag === 'corner_lean');
      const bonk = player.locomotion.tag === 'bonk';
      const recovering = bonk && charged;
      const action = zoneAction(player);
      elChipZone.classList.toggle('active', action !== null);
      elChipZone.classList.toggle('recovering', recovering);
      setLabel(elChipZone, action ?? (recovering ? '★ ZONE · 회복 중' : '★ ZONE'));
      elChipBonk.classList.toggle('active', bonk);

      if (player.activeSkillLabel) {
        setLabel(elSkill, `✦ ${player.activeSkillLabel}`);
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
