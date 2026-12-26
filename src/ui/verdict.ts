import type { RaceSummary } from '@shared/index';

export const raceClock = (seconds: number) => {
  const cs = Math.round(seconds * 100);
  const pair = (value: number) => String(value).padStart(2, '0');
  return `${pair(Math.floor(cs / 6000))}:${pair(Math.floor(cs / 100) % 60)}.${pair(cs % 100)}`;
};

type Decision = Pick<RaceSummary, 'playerRank' | 'playerTimeSec' | 'previousBestSec' | 'standings'>;
export const verdict = ({ playerRank, playerTimeSec, previousBestSec, standings }: Decision) => {
  const won = playerRank === 1;
  const best = previousBestSec === null ? '' : '개인 최고 ' + raceClock(previousBestSec);
  if (playerTimeSec === null) {
    return {
      kind: 'dnf',
      place: '미완주',
      record: '기록 없음',
      detail: best || '완주 시 첫 기록 저장',
      margin: '경기 중단',
    } as const;
  }
  const delta = previousBestSec === null ? 0 : playerTimeSec - previousBestSec;
  const margin = () => {
    const other = standings[won ? 1 : 0];
    if (!other) return '완주';
    if (other.finishTimeSec === null) {
      const lead = other.remainingMeters;
      if (lead < 0.01) return '2위와 1cm 미만 차';
      if (lead < 1) return `2위와 ${Math.round(lead * 100)}cm 차`;
      return `2위와 ${lead.toFixed(1)}m 차`;
    }
    const gap = Math.abs(other.finishTimeSec - playerTimeSec);
    if (gap === 0) return '동시 도착 · 직전 순위 적용';
    return '선두와 ' + gap.toFixed(2) + '초 차';
  };
  return {
    kind:
      previousBestSec === null ? 'first' : delta < 0 ? 'best' : delta === 0 ? 'equal' : 'slower',
    place: won ? '1위 우승' : playerRank + '위 완주',
    record: raceClock(playerTimeSec),
    detail:
      previousBestSec === null
        ? '첫 완주 기록'
        : delta < 0
          ? '개인 최고 경신 · ' + Math.abs(delta).toFixed(2) + '초 단축'
          : delta === 0
            ? '개인 최고와 같은 기록'
            : best + ' · +' + delta.toFixed(2) + '초',
    margin: margin(),
  } as const;
};
