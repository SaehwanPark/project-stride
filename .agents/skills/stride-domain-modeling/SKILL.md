---
name: stride-domain-modeling
description: Design or change src/shared and src/sim types, Branded Types, orthogonal ADTs, physics/stamina/slipstream transitions, tuning solvers, AI strategies, or DomainEvents.
---

# Stride Domain Modeling

[현행 Pass Gate](../../../docs/06-review-guide.md#pass-gate)와 [01 신규 제작 순서](../../../docs/review/isol-from-scratch.md)를 따른다. 독립안 비교는 해당 단계에 실질적인 대안 가설이 있을 때만 [절차](../../../docs/06-review-guide.md#독립-두-안과-시각-판정)를 적용한다. 도메인·음향 계약을 관련 없는 시각 비교로 판정하지 않는다.

`project-stride`의 함수형 코어(`src/shared/`, `src/sim/`)를 타입 안전하고 결정론적으로 설계·변경한다. 아키텍처 상세와 타입 시그니처 예시는 [02-tech-architecture-domain.md](../../../docs/02-tech-architecture-domain.md), 언어별 가드레일은 [coding-standards.md](../../../docs/engineering/coding-standards.md)를 참조한다.

## 1. 유비쿼터스 언어 (KO ↔ EN)

| 기획 용어 | 도메인 식별자 / 개념 |
| --- | --- |
| 주법: 피치 / 스트라이드 / 밸런스 | `pitch` / `stride` / `balanced` (`RunningStyle`) |
| 노면 5종: 아스팔트·더트·잔디·얕은 물·계단 | `'asphalt' \| 'dirt' \| 'turf' \| 'shallow_water' \| 'stairs'` (`SurfaceType`) |
| 코너 린 | `corner_lean` (`LocomotionMode`, 인코스 기울기·탈출 가속) |
| 슬립스트림 / 슬링샷 | `drafting` / `slingshot_burst` (`AeroState`) |
| 라스트 스퍼트 / 존 / 탈진(Bonk) | `last_spurt` / `zone` / `bonk` (`LocomotionMode`) |
| 각질: 도주·선행·선입·추입 | AI 레이스 전략 프로필 (`src/sim/ai/`) |

## 2. 필수 불변식

- **계층 단절:** `src/shared/`·`src/sim/`에서 `three` 및 브라우저 DOM API를 import하지 않는다.
- **Branded Types:** `Meters`, `MetersPerSec`, `Radians`, `Ratio01`, `Stamina`, `Tick`, `RunnerId`, `BranchId`, `StageId`처럼 단위·식별자를 혼동 불가하게 유지한다.
- **직교 ADT & FSM:** 상호 배타 축은 Sum Type(`LocomotionMode`, `AeroState`, `RacePhase`), 동시 성립 축은 Product Type으로 분리한다. `isZone && isBonked` 같은 모순 불리언 조합을 만들지 않는다.
- **완전성 검사:** `SurfaceType` 등 유한 집합 확장 시 `SurfaceTable<T>` 또는 `never` 검사를 통해 물리·신발 상성·파티클·사운드 누락을 컴파일 타임에 잡는다.
- **명시적 실패:** 튜닝 제약 검증 등은 `throw` 대신 `Result<T, TuningError>`를 반환한다.
- **순수 전이 & 결정론:**
  - `StepWorld(state, inputs, track) => { nextState, events }` 형태로 부수효과 없이 갱신한다.
  - `Math.random()` 금지. `SimState`에 포함된 시드 PRNG만 상태 전이로 소비한다.
  - 거대한 정적 데이터(`CompiledTrack`)는 `SimState` 외부의 읽기 전용 인자로 분리한다.

## 3. 구조적 계약

- **좌표 하이브리드:** 진행·순위·AI 라인·슬립스트림·지름길은 트랙 상대 좌표 `(s, d, branchId)`에서 계산하고, Rapier WASM은 충돌·지면 접지·점프 보정에 집중시킨다.
- **단일 입력 파이프라인:** 플레이어, AI 라이벌, 리플레이 재생기, Headless 봇은 모두 동일한 `InputFrame`을 `sim`에 주입한다.
- **다중 소비 `DomainEvent`:** 이벤트는 VFX/오디오 트리거, 중계 리플레이 카메라 컷 자동 편성, Headless 계약 단언에 공통으로 쓰이므로 소비자 특정 필드를 섞지 않는다.

## 4. 변경 전 점검 체크리스트

- 새 상태를 추가할 때 기존 ADT로 표현 가능한지, 불가능한 상태를 만드는 불리언 필드를 추가하고 있지 않은지 확인한다.
- `DomainEvent`나 `SurfaceType` 변경 시 `view/`, `ui/`, 테스트 소비처의 완전성 영향을 함께 검토한다.
- 경계 밖 데이터(트랙 JSON, 저장된 리플레이, 외부 타입)는 어댑터에서 검증·내로잉 후 Branded Type으로 변환한다.


## 5. 수동 경쟁과 연출의 경계

- [기획](../../../docs/01-game-design-proposal.md)의 성공·조기 이탈·탈진을 동일 입력으로 재현한다. 연출 때문에 추종이나 ZONE을 강제하거나 시작 틱을 밀지 않는다.
- 상태와 일회 사건을 분리한다. 접지 순간의 발·노면, 추월 쌍이 필요하면 기존 이벤트와 발생 틱 스냅샷으로 복원 가능한지 먼저 확인한다. 부족하면 도메인 사실만 확장한다.
- [A1](../../../docs/05-audio-spec.md#a1)의 큐와 재생 시계는 app과 view 책임이다. 같은 틱의 여러 사건과 최종 틱을 보존한다. 동일 시드·입력에서 연출 설정이 순위·좌표·PB에 영향을 주면 보류한다.
