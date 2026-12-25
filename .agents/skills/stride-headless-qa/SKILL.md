---
name: stride-headless-qa
description: Write or refactor contract unit tests, run Tier 1 Vitest headless simulation, determinism, or balance checks, and perform Tier 3 Playwright ?testMode=1 visual/telemetry QA.
---

# Stride Headless QA

`project-stride`의 3계층 자동 검증 중 Tier 1(Vitest Headless)과 Tier 3(Playwright MCP + 디버그 브릿지)을 저비용·고신뢰도로 수행한다. 테스트 원칙은 [testing-strategy.md](../../../docs/engineering/testing-strategy.md), 마일스톤 게이트는 [03-roadmap-qa-strategy.md](../../../docs/03-roadmap-qa-strategy.md)를 따른다.

## 1. 실행 전 게이트

- **코드·런타임 변화가 없으면 테스트·CI를 실행하지 않는다.**
- 현재 저장소가 스캐폴딩 전이라면 존재하지 않는 `npm`/`pnpm`/`vitest` 명령을 추측해 실행하지 않는다. 도구 구성 후 실제 실행 명령을 `AGENTS.md`에 기록한다.

## 2. Tier 1 — Vitest Headless 시뮬레이션 계약

- **계약 중심 단언:** 내부 헬퍼 호출이 아니라 도메인 불변식과 `DomainEvent`로 검증한다.
  - 예: 60Hz 고정 스텝 주행 시 속도·체력 범위 불변식, 코너 린 감속 완화, 슬립스트림 체력 보존, 고갈 시 `bonk_triggered` 전이.
- **리플레이 결정론:** 동일 시드 + `ReplayTape`(`InputFrame[]`) 재생 시 원본과 최종 좌표·순위 오차가 `0`인지 검증한다.
- **오토파일럿 완주:** 정규 코스 및 모든 지름길(`branchId`)에서 벽 뚫림·추락·끼임 `0`건.
- **몬테카를로 밸런스:** AI·튜닝 조합 500판 이상 고속 시뮬레이션으로 특정 세팅·각질의 승률 과편중(`> 70%`)을 탐지한다.
- **과도한 테스트 금지 & 리팩토링:** 타입이 보장하는 사실이나 중복 케이스는 제거하고, 취성 테스트는 공개 계약 단위로 재작성한다.

## 3. Tier 3 — Playwright MCP + `?testMode=1` 시각·E2E QA

1. **수동 결정론 스텝 모드:** `?testMode=1`로 자동 `requestAnimationFrame` 루프를 멈춘 상태에서 `window.__GAME_DEBUG__.advance(ticks)`로 정확히 지정 틱만 진행하고 1회 렌더링한다.
2. **스크린샷 + 텔레메트리 페어링:** 매 핵심 시점(출발·최고속·급코너·스퍼트·완주)에서 후방·측면 2개 앵글 스크린샷과 `window.__GAME_DEBUG__.getTelemetry()` JSON(속도, 체력, 노면, 스플라인 진행률, 카메라 FOV, 최근 프레임 할당 통계)을 함께 대조한다.
3. **핵심 시각 회귀 항목:**
   - 발 미끄러짐(관성 조향 vs 모션 페이즈 동기화)
   - 의상·머리카락·벽면 클리핑
   - 개러지 세팅 변경 → 레이스 진입 → 완주 결과창 E2E
   - 장시간(2분 연속) 주행 시 JS 힙 누수 및 1% Low 프레임 타임 악화 여부

## 4. 진단 보고 형식

실패나 회귀를 보고할 때는 **재현 시드/틱**, **텔레메트리 수치**, **관련 `DomainEvent`**, **스크린샷 관찰(Tier 3)**을 함께 제시해 원인을 즉시 좁힐 수 있게 한다.
