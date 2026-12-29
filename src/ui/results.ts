import './results.css';
import { raceClock, verdict } from './verdict';
import { SHOE_CATALOG, STYLE_CATALOG } from '@sim/index';
import type { CampaignStatus, RaceSummary, RivalStrategy, TuningLoadout } from '@shared/index';

const STRATEGY_KO: Record<RivalStrategy, string> = {
  front_runner: '도주',
  pace_chaser: '선행',
  late_surger: '선입',
  end_closer: '추입',
};

export interface ResultsCallbacks {
  readonly onWatchReplay: (full: boolean) => void;
  readonly onBackToGarage: () => void;
  readonly onRetry: () => void;
  readonly onNext: () => void;
}

export interface ResultsHandle {
  readonly element: HTMLElement;
  show(
    summary: RaceSummary,
    highlightSeconds: number,
    campaign: CampaignStatus,
    stage: string,
    kit: TuningLoadout,
    returnTo?: 'replay' | 'full-replay',
  ): void;
  hide(): void;
  dispose(): void;
}

export const createResultsOverlay = (
  parent: HTMLElement,
  callbacks: ResultsCallbacks,
): ResultsHandle => {
  const root = document.createElement('section');
  root.className = 'results-overlay hidden';
  root.setAttribute('aria-label', '레이스 완주 결과');
  parent.appendChild(root);

  return {
    element: root,
    show(summary, highlightSeconds, campaign, stage, kit, returnTo) {
      const player = summary.standings.find((row) => row.isPlayer);
      const shoe = SHOE_CATALOG.find((item) => item.id === kit.shoeId)?.nameKo;
      const gear = [STYLE_CATALOG[kit.style].nameKo, shoe].filter(Boolean).join(' · ');
      const { kind, place, record, detail, margin } = verdict(summary);
      const dnf = kind === 'dnf';
      const next = !dnf && campaign.round === 1 && campaign.unlocked && campaign.harborAvailable;
      const tourComplete = !dnf && campaign.round === 2 && campaign.unlocked;
      const note = campaign.recordMismatch ? '다른 판본 보존 · 이 탭 한정' :
        !campaign.round ? '연습' : campaign.sessionOnly ? '이 탭에만 저장' : campaign.round === 'metre' ? '별도 기록' : '';
      const rows = summary.standings
        .slice(0, 8)
        .map((entry) => {
          const t =
            entry.finishTimeSec !== null
              ? raceClock(entry.finishTimeSec)
              : entry.isPlayer
                ? '미완주'
                : `주행 중 · ${Math.min(99, Math.floor(entry.progress01 * 100))}%`;
          return `
            <tr class="${entry.isPlayer ? 'is-player' : ''}">
              <td>${dnf && entry.isPlayer ? '—' : entry.rank}</td>
              <td><span class="bib" style="border-color:#${entry.colorHex.toString(16).padStart(6, '0')}">${String(entry.bibNumber).padStart(2, '0')}</span>${entry.name}</td>
              <td><span class="strat-pill">${STRATEGY_KO[entry.strategy]}</span></td>
              <td class="num">${t}</td>
            </tr>
          `;
        })
        .join('');

      root.innerHTML = `
        <aside class="finish-sitter">
          <div class="finish-number"><b>${String(player?.bibNumber ?? 1).padStart(2, '0')}</b> ${player?.name ?? '선수'}</div>
          <span class="finish-kit">${gear}</span>
        </aside>
        <div class="results-card">
          <div class="results-header">
            <div>
              <div class="finish-stage"><span data-race></span>${note ? ' · ' + note : ''}</div>
              <h2>${place}${tourComplete ? ' <small>두 대회 완주</small>' : ''}</h2>
              <span class="finish-margin">${margin}</span>
            </div>
            <div class="results-time" data-record="${kind}">${record}<small>${detail}</small></div>
          </div>

          <div class="summary-stats">
            <div><strong>${summary.overtakeCount}</strong><span>추월</span></div>
            <div><strong>${summary.zoneCount}</strong><span>ZONE 발동</span></div>
            <div><strong>${summary.shortcutCount}</strong><span>지름길 돌파</span></div>
            <div><strong>${summary.bonkCount}</strong><span>탈진</span></div>
          </div>

          <table class="standings-table" aria-label="통과 시점의 순위">
            <thead>
              <tr><th>${dnf ? '중단 시' : '통과 시'}</th><th>러너</th><th>각질</th><th class="num">기록</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>

          <div class="results-actions">
            <button type="button" class="btn-primary" data-act="replay" ${dnf ? 'hidden' : ''}><span class="play-triangle" aria-hidden="true"></span>하이라이트 · ${highlightSeconds}초</button>
            <button type="button" class="btn-secondary" data-act="full-replay" ${dnf ? 'hidden' : ''}>전체 중계</button>
            <button type="button" class="btn-secondary" data-act="retry">즉시 재도전</button>
            <button type="button" class="btn-secondary" data-act="garage">개러지로</button>
            ${next ? '<button type="button" class="btn-secondary tour-next" data-act="next-stage">노을항 진출 →</button>' : ''}
          </div>
        </div>
      `;

      root.querySelector('[data-race]')!.textContent = stage;
      root.querySelector('[data-act="next-stage"]')?.addEventListener('click', callbacks.onNext);
      root
        .querySelector('[data-act="replay"]')
        ?.addEventListener('click', () => callbacks.onWatchReplay(false));
      root
        .querySelector('[data-act="full-replay"]')
        ?.addEventListener('click', () => callbacks.onWatchReplay(true));
      root.querySelector('[data-act="retry"]')?.addEventListener('click', callbacks.onRetry);
      root
        .querySelector('[data-act="garage"]')
        ?.addEventListener('click', callbacks.onBackToGarage);
      root.classList.remove('hidden');
      root.scrollTop = 0;
      const action = returnTo ?? (dnf ? 'retry' : 'replay');
      root
        .querySelector<HTMLButtonElement>(`[data-act="${action}"]`)
        ?.focus({ preventScroll: true });
    },
    hide() {
      root.classList.add('hidden');
    },
    dispose() {
      root.remove();
    },
  };
};
