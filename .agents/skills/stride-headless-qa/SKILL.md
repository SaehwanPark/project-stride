---
name: stride-headless-qa
description: Write or refactor contract unit tests, run Tier 1 Vitest headless simulation, determinism, or balance checks, and perform Tier 3 Playwright ?testMode=1 visual/telemetry QA.
---

# Stride Headless QA

S25부터 각 설계·구현 단계에 [독립 두 안과 시각 판정](../../../docs/06-review-guide.md#독립-두-안과-시각-판정)을 적용한다. AI가 서로 다른 가정으로 독립 제작하고 두 안을 가림 평가한 뒤 우마무스메 일반 경기와 시각 비교한다. 우세한 안이 없으면 두 안을 다시 만든다. 사람 입력·승인을 요구하거나 기다리지 않는다.

`project-stride`의 3계층 검증 중 Tier 1(Vitest Headless)과 Tier 3(Playwright MCP + 디버그 브릿지)을 저비용·고신뢰도로 수행한다. 테스트 원칙은 [testing-strategy.md](../../../docs/engineering/testing-strategy.md), 마일스톤 게이트는 [03-roadmap-qa-strategy.md](../../../docs/03-roadmap-qa-strategy.md)를 따른다.

## 1. 실행 전 게이트

- **코드·런타임 변화가 없으면 테스트·CI를 실행하지 않는다.**
- 코드 변경 시 AGENTS.md 네 명령을 실행한다. 추가 검수 항목은 슬라이스별로 고른다.

## 2. Tier 1 — Vitest Headless 시뮬레이션 계약

- **계약 중심 단언:** 내부 헬퍼 호출이 아니라 도메인 불변식과 `DomainEvent`로 검증한다.
  - 예: 60Hz 고정 스텝 주행 시 속도·체력 범위 불변식, 코너 린 감속 완화, 슬립스트림 체력 보존, 고갈 시 `bonk_triggered` 전이.
- **리플레이 결정론:** 동일 시드 + `ReplayTape`(`InputFrame[]`) 재생 시 원본과 최종 좌표·순위 오차가 `0`인지 검증한다.
- **오토파일럿 완주:** 정규 코스 및 모든 지름길(`branchId`)에서 벽 뚫림·추락·끼임 `0`건.
- **몬테카를로 밸런스:** AI·튜닝 조합 500판 이상 고속 시뮬레이션으로 특정 세팅·각질의 승률 과편중(`> 70%`)을 탐지한다.
- **과도한 테스트 금지 & 리팩토링:** 타입이 보장하는 사실이나 중복 케이스는 제거하고, 취성 테스트는 공개 계약 단위로 재작성한다.

## 3. Tier 3 — Playwright MCP + `?testMode=1` 시각·E2E QA

1. **수동 결정론 스텝 모드:** `?testMode=1`로 자동 `requestAnimationFrame` 루프를 멈춘 상태에서 `window.__GAME_DEBUG__.advance(ticks)`로 정확히 지정 틱만 진행하고 1회 렌더링한다.
2. **스크린샷 + 텔레메트리 페어링:** 매 핵심 시점(출발·최고속·급코너·스퍼트·완주)에서 후방·측면 2개 앵글 스크린샷과 `window.__GAME_DEBUG__.getTelemetry()` JSON(속도, 체력, 노면, 스플라인 진행률, 카메라 FOV, 제공되는 지표)을 함께 대조한다.
3. **핵심 시각 회귀 항목:**
   - 발 미끄러짐(관성 조향 vs 모션 페이즈 동기화)
   - 의상·머리카락·벽면 클리핑
   - 개러지 세팅 변경 → 레이스 진입 → 완주 결과창 E2E
   - 접촉 전후의 발목·무릎·골반 튐, 장비 변경과 중계 점프 후 잘못된 자세

## 4. 실시간 시청각 승인

[검수표](../../../docs/06-review-guide.md)의 시드·입력·기기 조건을 먼저 고정한다. advance(n)은 여러 틱 후 한 번 렌더링하므로 실제 카메라 추종, 청취, 성능은 일반 모드에서 확인한다. 접지 구간은 한 틱씩 최종 밑창을 추적한다. 로컬 솔버 값과 실제 좌표를 분리한다.

- [V1~V6](../../../docs/04-visual-animation-spec.md)에서 관련 장면을 고르고 정상 속도·무HUD·측면 확대를 비교한다.
- [A1~A6](../../../docs/05-audio-spec.md)에서 발생·예약·청취를 분리한다. 0·복수 스텝 프레임과 재생 점프를 포함한다.
- 제작 중에는 AI가 최종 영상·음원을 판독하고 재관람 근거와 동작 오류를 기록한다. S31부터 HUD·VFX·소리 없는 12문항을 별도 판독한다. 장시간 성능 검사는 별도 과제로 둔다. P3·P4에서는 성공·실패와 중계를 함께 확인한다. 사람의 초견·헤드폰·자발적 재관람 검수는 제작 완료 후 비동기로 진행한다.

## 5. 진단 보고 형식

실패나 회귀를 보고할 때는 **재현 시드/틱**, **텔레메트리 수치**, **관련 `DomainEvent`**, **스크린샷 관찰(Tier 3)**을 함께 제시해 원인을 즉시 좁힐 수 있게 한다.
