---
name: stride-headless-qa
description: Write or refactor contract unit tests, run Tier 1 Vitest headless simulation, determinism, or balance checks, and perform Tier 3 Playwright ?testMode=1 visual/telemetry QA.
---

# Stride Headless QA

**[02–08 전면 기각 · Dot 승인 장부](../../../docs/review/roster-reset.md)** · 01.100.1 원화·모델·모션과 기존 시연본을 보존한다. #193–199는 사용자 판정 실패다. #209·#212는 별도 보류다.

#298 반성회 G0 승인 전 제작 금지 → #299 신규 원화 7인 각각과 8인 로스터 전부 승인 전 시트·Blender 금지 → 한 명씩 #300 시트·각 파츠·정적 전신 → #301 공통 질주와 원속도 비교 → #302 실제 경기 승인 후 해당 선수만 main 병합. 매 단계 Dot의 독립 검수와 대상·단계·산출물 SHA-256을 명시한 승인 원문을 대조한다. 대기 시 보고하고 종료한다. 별도 재개 지시가 필요하다. 이 규칙이 아래 자체 검수·선병합·구 제작 순서보다 우선한다.

[현행 Pass Gate](../../../docs/06-review-guide.md#pass-gate)와 [01 신규 제작 순서](../../../docs/review/isol-from-scratch.md)를 따른다. 독립안 비교는 해당 단계에 실질적인 대안 가설이 있을 때만 [절차](../../../docs/06-review-guide.md#독립-두-안과-시각-판정)를 적용한다. 도메인·음향 계약을 관련 없는 시각 비교로 판정하지 않는다.

`project-stride`의 3계층 검증 중 Tier 1(Vitest Headless)과 Tier 3(Playwright MCP + 디버그 브릿지)을 저비용·고신뢰도로 수행한다. 테스트 원칙은 [testing-strategy.md](../../../docs/engineering/testing-strategy.md), 마일스톤 게이트는 [03-roadmap-qa-strategy.md](../../../docs/03-roadmap-qa-strategy.md)를 따른다.

## 1. 실행 전 게이트

- **코드·런타임 변화가 없으면 테스트·CI를 실행하지 않는다.**
- [단일 표준 환경과 최소 검증](../../../AGENTS.md#s25-이후-최우선-지침)이 우선이다. 코드 변경분에 기본 네 명령을 적용하고 아래에서는 영향받는 계약과 장면만 고른다. 통과한 조건은 재사용한다. 메모리·FPS·프레임 시간·드로콜로 품질 판정을 차단하지 않는다.

## 2. Tier 1 — Vitest Headless 시뮬레이션 계약

- **계약 중심 단언:** 내부 헬퍼 호출이 아니라 도메인 불변식과 `DomainEvent`로 검증한다.
  - 예: 60Hz 고정 스텝 주행 시 속도·체력 범위 불변식, 코너 린 감속 완화, 슬립스트림 체력 보존, 고갈 시 `bonk_triggered` 전이.
- **리플레이 결정론:** 동일 시드 + `ReplayTape`(`InputFrame[]`) 재생 시 원본과 최종 좌표·순위 오차가 `0`인지 검증한다.
- **오토파일럿 완주:** 정규 코스 및 모든 지름길(`branchId`)에서 벽 뚫림·추락·끼임 `0`건.
- **밸런스:** AI·튜닝 변경 시 달라진 승부 조건만 확인한다. 대량 시뮬레이션은 제외한다.
- **과도한 테스트 금지 & 리팩토링:** 타입이 보장하는 사실이나 중복 케이스는 제거하고, 취성 테스트는 공개 계약 단위로 재작성한다.

## 3. Tier 3 — Playwright MCP + `?testMode=1` 시각·E2E QA

신규 01에서는 S69의 런타임 통합 후 관련 장면에만 적용한다. S58–67은 시트/정적 Blender, S68은 Blender 리깅·동작 단계로 이 QA를 의무화하지 않는다.

1. **수동 결정론 스텝 모드:** `?testMode=1`로 자동 `requestAnimationFrame` 루프를 멈춘 상태에서 `window.__GAME_DEBUG__.advance(ticks)`로 정확히 지정 틱만 진행하고 1회 렌더링한다.
2. **진단:** 실제 플레이에서 문제가 보이면 해당 순간의 화면과 `window.__GAME_DEBUG__.getTelemetry()`를 대조한다.
3. **핵심 시각 회귀 항목:**
   - 발 미끄러짐(관성 조향 vs 모션 페이즈 동기화)
   - 의상·머리카락·벽면 클리핑
   - 개러지 세팅 변경 → 레이스 진입 → 완주 결과창 E2E
   - 접촉 전후의 발목·무릎·골반 튐, 장비 변경과 중계 점프 후 잘못된 자세

## 4. 실시간 시청각 승인

[검수표](../../../docs/06-review-guide.md)의 시드·입력·기기 조건을 먼저 고정한다. advance(n)은 여러 틱 후 한 번 렌더링하므로 실제 카메라 추종과 청취는 일반 모드에서 확인한다. 접지 오류는 해당 구간의 실제 밑창과 솔버 값을 구분해 진단한다.

- [V1~V6](../../../docs/04-visual-animation-spec.md)에서 관련 장면을 골라 정상 속도로 본다. 가림 등 원인 진단에만 무HUD·측면 확대를 쓴다.
- [A1~A6](../../../docs/05-audio-spec.md)에서 발생·예약·청취를 분리한다. 0·복수 스텝 프레임과 재생 점프를 포함한다.
- 제작 중에는 AI가 최종 영상·음원을 판독하고 재관람 근거와 동작 오류를 기록한다. 이미 통과한 판독 세트는 반복하지 않는다. 사람의 초견·헤드폰·자발적 재관람 검수는 제작 완료 후 비동기로 진행한다.

## 5. 진단 보고 형식

실패나 회귀를 보고할 때는 **재현 시드/틱**, **텔레메트리 수치**, **관련 `DomainEvent`**, **스크린샷 관찰(Tier 3)**을 함께 제시해 원인을 즉시 좁힐 수 있게 한다.
