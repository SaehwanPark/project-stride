---
title: 기술 아키텍처 및 함수형 도메인 설계서
stack: TypeScript, Vite, Three.js (WebGL2), @pixiv/three-vrm, Rapier WASM
paradigm: Functional Core (ADT / Type-Safe) + Imperative Shell
---

# 기술 아키텍처 및 함수형 도메인 설계서

## 1. 기술 스택 및 하이브리드 에셋 파이프라인

### 1.1 핵심 기술 스택
* **언어 & 번들러:** TypeScript (Strict Mode), Vite.
* **3D 렌더링 & 서브컬처 비주얼:** Three.js (`WebGLRenderer`, WebGPU 전환은 별도 검토), `@pixiv/three-vrm` (MToon 툰 셰이더, 표정, 머리카락·의상 SpringBone 물리 자동 지원).
* **물리 엔진:** Rapier WASM (Node Headless 환경과 브라우저 환경에서 동일한 결정론 물리 실행).
* **UI:** DOM과 CSS 오버레이로 선수 튜닝 개러지, 스탯 그래프, 인게임 HUD 및 개발용 스테이지 에디터 신속 구현.

### 1.2 제작물 경계

시제품과 승인된 제작물을 구분하고 변환·사용 조건을 기록한다.

| 제작 영역 | 담당 도구 | 출력 및 연동 방식 | 비고 |
|---|---|---|---|
| **S25 이후 선수와 질주** | Blender 모델링·스키닝·수작업 Action | 스킨 GLB와 제자리 클립·위상 정보 | VRM·CC0는 교체와 비교 경로로 보존 |
| **코스 구조물 & 프롭** | **`Bndrwe/bob`** (헤드리스 3D 엔진) | `.pipe` 스크립트 → Y-up GLB + UV 변환(`glb_uv.py`) + `bbox` JSON | 게이트·난간·교량·계단 등 모듈형 정적 프롭을 AI 에이전트가 대량 생성·검증 (Linux·macOS Apple Silicon 네이티브 구동, 기타 환경은 WSL/Docker) |
| **테크니컬 코스 레이아웃** | **자체 브라우저 스플라인 에디터** | `CatmullRomCurve3` 기반 트랙 JSON (고저차·뱅크각·노면·지름길·프롭 앵커) | 브라우저에서 코스 수정 즉시 캐릭터를 뛰게 해보며 손맛 검증 |

---

### 1.3 Blender 제작과 게임 전달 계약

**v0.79.0의 [선수 8명](../assets-pipeline/characters/README.md)**은 각자 한 파일에 몸과 동작, 표정과 경기화를 담는다. [출전표](../src/view/athlete-cue.ts)의 ID로 [선수 파일](../src/view/athlete.ts)을 정하고, 판본과 원본 해시를 확인한 뒤 그 선수의 동작에 연결한다. 01은 신발 네 켤레와 개인 기록용 별도 골격을 쓰고, 02–08은 각자의 신발을 쓴다. [진행 막대](../src/ui/loading.ts)는 디코딩과 판본 검사를 통과한 파일을 한 번씩 센다. 개인 기록용 복제와 구형 신발 묶음은 개수에 포함되지 않는다. 기존 저장과 주행 규칙에 영향이 없다. [실제 경기와 한계](review/S165.md).

아래는 판본별 제작 이력이다.

v0.63.0의 01은 [신규 Blender 원본](../assets-pipeline/characters/01-rebuild/README.md#게임용-01-내보내기)에서 내보낸다. [슬롯 검사](../src/view/isol/slot.ts)가 `01.69.1`과 원본 해시, 관절, 표정, 신발 네 켤레의 실제 고무 표식과 16개 Action을 확인한다. [01 표시](../src/view/isol/runner.ts)는 해당 선수의 보폭과 지지를 읽어 본을 배치하고, 감속과 커브, 표정과 추가 바람을 반영한다. [S69 검수](review/S69.md)와 [제작 이력](review/isol-from-scratch.md)을 따른다. 원화와 참조 도판은 비공개로 보존한다. 당시에는 03–08이 초기 공용 리그를 썼다.

v0.79.5 [04 경기 전달본](../assets-pipeline/characters/README.md#04-경기-전달본)는 전용 [렌 로더](../src/view/ren/slot.ts)로 A01·M02 계보를 확인한다. 87본 중 Travel의 이동은 시뮬레이션에 맡긴다. [렌 전용 자세](../src/view/ren/runner.ts)에서 F01 접지와 꽃잎의 양면을 처리한다.

v0.79.6 [05 경기 전달본](../assets-pipeline/characters/README.md#05-경기-전달본)은 87본과 M01 원본 키, 실제 F01 지지와 원래 13개 선형 UV 패턴을 [전용 Kai 로더](../src/view/kai/slot.ts)로 확인한다. 기존 선형 스키닝·경기 Travel·공통 지지 코어를 유지한다.

v0.79.4 [03 경기 전달본](../assets-pipeline/characters/README.md#03-경기-전달본)는 03 전용 [슬롯 검사](../src/view/mina/slot.ts)에서 M02 출처와 관절·키·밑창을 대조한다. [주법](../src/view/mina/stride.ts)이 각 동작의 이탈 시점을 경기의 발 지지 구간에 맞추고 공통 접지 코드가 마지막 자세를 조정한다. 시뮬레이션의 위치와 속도, 기존 01·02는 유지한다.

v0.79.3의 [02 경기 전달본](../assets-pipeline/characters/README.md#02-경기-전달본)은 승인 M02에서 읽은 관절과 표정 키를 사용한다. [02 전용 주법](../src/view/aoi/pose.ts)이 경기 시계에 맞춰 동작을 혼합하고 [접지](../src/view/rival/ground.ts)는 직접 연결한 다리와 실제 F01 고무를 사용한다. 01과 다른 슬롯의 관절 구성, 경기 물리, 입력 및 순위 계산을 유지한다.

v0.73.0의 [02](review/S111.md)는 [자체 리그](../assets-pipeline/characters/02-rebuild/README.md)와 당시 피치 주법, 전용 에어로 카본을 썼다. [슬롯](../src/view/aoi/slot.ts)이 판본과 원본 해시, 메시와 관절, 동작을 확인한다. [전달 도구](../assets-pipeline/characters/track_tools)와 [표시 도구](../src/view/rival)는 파일 형식, 관절 변환, 재질과 지지를 처리한다. 고유 형상과 키는 선수별 원본과 게임 파일에 둔다. 검사 시 상대를 따라가도 입력과 순위·기록은 플레이어 기준이다.

v0.42.0의 기본 01~08은 [Blender 원본과 전달 절차](../assets-pipeline/characters/README.md)로 만든 [전용 선수 리그](../src/view/athlete.ts)를 사용한다. 가속·순항·전력질주 [세 동작](../src/view/athlete-stride.ts)은 물리의 보폭 위상에서 지지와 체공을 따로 맞춘다. 신발은 같은 발목·발끝의 바인드 좌표로 연결한다. 코너 지지·추종·가속·탈진·결승은 [게임 좌표의 전신 보정](../src/view/athlete-body.ts) 뒤 [고무 접지](../src/view/athlete-contact.ts)를 푼다. 감속로는 [거리와 지지점](../src/view/run-out.ts)만 복원하고 새 사건을 내지 않는다. 피부와 옷은 실제 각도에 맞춰 보정하며 시선과 모발은 자세 뒤에 적용한다. 개별 모델을 다시 읽어도 실패한 선수는 [조립식 공통 리그](../src/view/runner-view.ts)와 [절차 보행](../src/view/gait-solver.ts)을 유지한다. 번들 VRM은 개발 옵션에서 03~08번에 적용한다. [S34의 선수 식별](review/S34.md)과 [S35의 손·빛·접지](review/S35.md)를 함께 본다. 손가락은 [좌우 그립과 이완 키](../assets-pipeline/characters/01/digits.py)를 가슴에 대한 손 위치, 선수별 준비 시점과 주행 강도로 [보정](../src/view/athlete-muscle.ts)한다.

- [대열 조정](../src/sim/physics/passing-line.ts)은 전진·횡이동 예상치와 코너·분기 양쪽 길을 이용한다. 구판 라이벌의 `d`는 조향·분기 선택·AI와 추종을 위한 목표선이다. `avoidance`가 현재 점유 위치·횡속도와 분기에서의 종방향 간격 보정을 맡는다. 월드 좌표·지지점·렌더 스냅샷은 점유선을 따른다. 플레이어가 상대를 향해 파고들 때는 그쪽 횡이동만 제한한다. 순위와 완주에는 원래 경로의 진행 거리를 사용한다.
- [발 디딜 곳](../src/sim/physics/foot-placement.ts)은 반 보폭마다 해당 도로의 좌표로 고른다. 지름길에서 본선으로 발이 먼저 나가도 본선의 단을 사용한다. 보간한 화면은 같은 접점을 사용하고 경로가 바뀌는 틱은 새 기준점에서 아직 달리지 않은 거리를 뺀다. [감속 동선](../src/view/finish-spacing.ts)은 통과 순서와 통과 순간 속도·위상에서 재구성하며 이미 디딘 발을 다음 보폭까지 보존한다.
- 01과 02는 `assets-pipeline/characters/<id>-rebuild/`, 03–08은 `assets-pipeline/characters/<id>/`에 .blend, 공개 가능한 재질, 제작자·사용 조건, Blender 버전, 내보내기 설정과 재현 절차를 관리한다. 큰 원본은 접근 가능한 버전 고정 링크를 남긴다. 게임은 `public/assets/characters/`와 `public/assets/motions/`의 출력만 읽는다.
- 미터·Y-up, 전방 축과 좌우, 바인드 자세, 본 이름·축, 신발 소켓, 밑창 표본 좌표, 표정·관절 보정 키 이름을 기록한다. 클립별 길이·반복 경계·좌우 접촉과 이탈 위상·기준 보폭·루트 처리·가산 기준 자세를 동봉한다. 제어 리그의 제약은 변형 본에 베이크하고 드라이버 기반 교정은 런타임 가중치 규칙으로 재현한다.
- sim은 거리·순위·stridePhase·lastContact를 소유한다. view는 제자리 클립 위상 정렬 → 주법·상태 혼합 → 척추·조향 → 지지발 월드 IK → 관절 교정 → 표정·헤어·의상 순으로 출력한다. 골반의 국소 상하·회전은 보존하고 전진 루트 중복을 막는다. 절차 보정이 제작 포즈를 덮지 않게 단계별 전후를 비교한다.
- 개러지·경기·고스트·중계에서 같은 선수와 장비를 복원한다. 중계 점프 때 이전 스프링·접지 상태를 초기화하고 사건을 재발행하지 않는다. 로드 실패 시 기존 표시 경로로 복구하고 대체본으로 시각 승인을 내리지 않는다.

[인물 조명](../src/view/figure-light.ts)은 경주 중인 선수의 자세가 확정된 뒤 두 방향에서 빛을 가리는 정도를 계산한다. [옷·피부·머리](../src/view/athlete-paint.ts)에 다르게 반영하고 PB와 눈·입의 선은 제외한다. 코스 시설과 숲의 그늘, 신발 접지점의 그림자는 별도다. [대열 중계](../src/view/pack-shot.ts)는 같은 경로를 달리는 선수들의 위치로 가슴과 발을 화면에 맞춘다. [측면을 가리는 선수](../src/view/stride-shot.ts)가 있으면 해당 컷의 나머지는 후방을 사용한다.

## 시청각 전달 계약 목표

- [ZONE 발동 조건](../src/sim/physics/zone.ts)은 sim에서 판정한다. 주행과 `RunnerSnapshot.zoneStatus`가 같은 충전량·체력·탈진 상태와 직전 스퍼트 입력을 읽는다. HUD는 [회복과 재입력](review/S42.md)을 이 값으로 표시한다.
- sim은 입력·시드·트랙에서 상태와 사건을 만든다. app은 연속 스냅샷을 보간하고 개별 사건은 경기 세션·틱·발행 순서대로 소비자에게 한 번씩 전달한다. 현재 lastEvents 교체 경로의 개선은 [S02](https://github.com/SaehwanPark/project-stride/issues/22)에서 추적한다.
- view는 실제 접지·표정·카메라를 투영하고 Web Audio 시계로 발음을 예약한다. UI는 접근성 설정과 준비·중계·결과 전환을 app에 요청한다. 오디오 샘플 선택은 경기 난수와 분리한다.
- 중계는 입력 테이프로 사건을 재생성한다. 구간 이동에서 지난 발소리를 재발행하지 않는다. 고스트와 기록 저장은 경기 판정과 분리한다. [오디오 계약](05-audio-spec.md)과 [화면 계약](04-visual-animation-spec.md)을 따른다.

## 2. 하이레벨 5계층 모듈 아키텍처

**핵심 원칙:** 시뮬레이션(`sim/`)과 렌더링(`view/`)을 완전히 단절합니다. ESLint 규칙으로 `shared/`와 `sim/`에서 `three` 및 브라우저 DOM API의 import를 원천 금지합니다.

```text
project-root/
├── assets-pipeline/          # [오프라인/MCP] Bob .pipe 스크립트, GLB/UV 빌드, bbox 검증
├── public/assets/            # 빌드된 GLB 프롭, VRM, 모션 클립, 스테이지 JSON
└── src/
    ├── shared/               # [의존성 0] 공용 타입, Branded Types, 트랙/튜닝 스키마, ADT
    ├── sim/                  # [Headless 코어] 60Hz 순수 TS 시뮬레이션 + Rapier WASM
    │   ├── world.ts          # 결정론 루프, 시드 PRNG
    │   ├── track-math.ts     # 트랙 상대 좌표(s, d, branchId) ↔ 3D 월드·뱅크각 변환
    │   ├── physics/          # 관성 조향, 코너 린, 경사/노면 저항, 슬립스트림·체력 연산
    │   ├── tuning-solver.ts  # Result 기반 튜닝 검증 및 파생 스탯 솔버
    │   ├── ai/               # 각질별(도주·선행·선입·추입) AI 입력 생성기
    │   └── replay.ts         # 시드 + InputFrame 배열 녹화 및 결정론 재생
    ├── view/                 # [Three.js 셸] Sim 스냅샷·이벤트를 읽기 전용으로 투영
    │   ├── track-builder.ts  # 트랙 JSON → 절차적 도로 메시 + Bob GLB 인스턴싱 배치
    │   ├── runner-view.ts    # VRM 속도 연동 모션 블렌딩, 코너 기울기, SpringBone 바람
    │   ├── camera-rig.ts     # 3인칭 추격(FOV·스윙·Auto-Center) & 중계 리플레이 캠
    │   ├── vfx-pool.ts       # 노면별 파티클·스피드라인 오브젝트 풀
    │   └── audio-engine.ts   # Web Audio 발소리(모션 페이즈 동기화)·바람·심박
    ├── ui/                   # [HTML 오버레이] 튜닝 개러지, HUD, 브라우저 스플라인 에디터
    └── app/                  # [런타임 & 브릿지] 입력 어댑터, 실시간/테스트 루프, __GAME_DEBUG__
```

### 2.1 핵심 구조적 결정 3가지
1. **트랙 상대 좌표계 `(s, d, branchId)` + Rapier 하이브리드:** 진행 거리 `s`, 중심선 오프셋 `d`, 분기 ID `branchId` 위에서 AI 라인 추종·슬립스트림·순위·지름길을 깔끔하게 계산하고, Rapier는 충돌·지면 접지·점프 보정에 집중시킵니다.
2. **`InputFrame` 단일 파이프라인:** 플레이어, AI 라이벌, 리플레이 재생기, Headless 테스트 봇이 모두 동일한 `InputFrame`을 `sim`에 주입합니다. 이를 통해 수 KB짜리 입력 로그만으로 우마무스메식 중계 하이라이트 리플레이를 오차 없이 재현합니다.
3. **단방향 데이터 흐름:** `InputFrame 수집` → `sim.stepWorld (60Hz 고정)` → `WorldSnapshot + DomainEvent 출력` → `view (모니터 주사율 보간 렌더링)` & `ui (저빈도 HUD 갱신)`.

---

## 3. 타입 안전 · ADT 기반 함수형 도메인 설계

**“불가능한 상태를 타입으로 원천 차단(Make Illegal States Unrepresentable)”**하는 것을 목표로 합니다.

### 3.1 단위 · 식별자 안전망 (Branded Types)
거리(m), 속도(m/s), 비율(0~1), 라디안, 체력, 틱 간 혼동을 컴파일 타임에 차단합니다.

```ts
declare const brand: unique symbol;
type Brand<T, Name extends string> = T & { readonly [brand]: Name };

export type Meters = Brand<number, 'Meters'>;
export type MetersPerSec = Brand<number, 'MetersPerSec'>;
export type Radians = Brand<number, 'Radians'>;
export type Ratio01 = Brand<number, 'Ratio01'>;
export type Stamina = Brand<number, 'Stamina'>;
export type Tick = Brand<number, 'Tick'>;

export type RunnerId = Brand<string, 'RunnerId'>;
export type BranchId = Brand<string, 'BranchId'>;
export type StageId = Brand<string, 'StageId'>;
```

### 3.2 직교 상태 ADT 및 최상위 FSM
모순된 불리언 플래그(`isZone && isBonked` 등)를 제거하기 위해 상호 배타적인 축은 Sum Type으로, 동시 성립 축은 Product Type으로 분리합니다.

```ts
// 주행 모드 (상호 배타적)
export type LocomotionMode =
  | { readonly tag: 'cruising' }
  | { readonly tag: 'corner_lean'; readonly side: -1 | 1; readonly bankAssist: Ratio01 }
  | { readonly tag: 'last_spurt'; readonly intensity: Ratio01 }
  | { readonly tag: 'zone'; readonly remainingTicks: Tick }
  | { readonly tag: 'bonk'; readonly recoveryTicks: Tick }
  | { readonly tag: 'airborne'; readonly verticalVel: MetersPerSec };

// 공기역학 상태 (LocomotionMode와 직교)
export type AeroState =
  | { readonly tag: 'clean_air' }
  | { readonly tag: 'drafting'; readonly targetId: RunnerId; readonly charge: Ratio01 }
  | { readonly tag: 'slingshot_burst'; readonly remainingTicks: Tick };

// 게임 전체 생명주기 FSM
export type RacePhase =
  | { readonly tag: 'garage'; readonly stageId: StageId; readonly loadout: TuningLoadout }
  | { readonly tag: 'countdown'; readonly remainingTicks: Tick; readonly sim: SimState }
  | { readonly tag: 'running'; readonly sim: SimState }
  | { readonly tag: 'finished'; readonly sim: SimState; readonly summary: RaceSummary; readonly tape: ReplayTape }
  | { readonly tag: 'broadcast_replay'; readonly tape: ReplayTape; readonly playbackTick: Tick; readonly cut: CameraCut };
```

### 3.3 완전성 검사(Exhaustiveness) 및 `Result` 기반 튜닝 솔버
노면 타입을 확장할 때 물리·신발 상성·파티클·사운드 누락을 컴파일러가 강제 검출하며, 튜닝 유효성 검사는 `throw` 대신 명시적 `Result`를 반환합니다.

```ts
export type SurfaceType = 'asphalt' | 'dirt' | 'turf' | 'shallow_water' | 'stairs';
export type SurfaceTable<T> = Readonly<Record<SurfaceType, T>>;

export type RunningStyle =
  | { readonly tag: 'pitch'; readonly cadenceBonus: number; readonly cornerGripBonus: number }
  | { readonly tag: 'stride'; readonly topSpeedBonus: number; readonly downhillAccelBonus: number }
  | { readonly tag: 'balanced' };

export type Result<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export type TuningError =
  | { readonly tag: 'skill_budget_exceeded'; readonly used: number; readonly max: number }
  | { readonly tag: 'duplicate_skill'; readonly skillId: string };
```

### 3.4 순수 전이 함수 & `DomainEvent`
시뮬레이션은 부수효과(오디오·파티클·카메라)를 직접 호출하지 않고 다음 상태와 도메인 이벤트 배열만 반환합니다. `Math.random()`은 금지하고 `SimState`에 포함된 시드 PRNG를 상태 전이로 갱신합니다.

```ts
export type DomainEvent =
  | { readonly tag: 'footstep'; readonly runnerId: RunnerId; readonly surface: SurfaceType; readonly intensity: Ratio01 }
  | { readonly tag: 'slipstream_locked'; readonly runnerId: RunnerId; readonly targetId: RunnerId }
  | { readonly tag: 'zone_activated'; readonly runnerId: RunnerId; readonly tick: Tick }
  | { readonly tag: 'overtake'; readonly passerId: RunnerId; readonly passedId: RunnerId; readonly newRank: number }
  | { readonly tag: 'bonk_triggered'; readonly runnerId: RunnerId }
  | { readonly tag: 'shortcut_entered'; readonly runnerId: RunnerId; readonly branchId: BranchId }
  | { readonly tag: 'runner_finished'; readonly runnerId: RunnerId; readonly rank: number; readonly finishTick: Tick };

export interface StepOutcome {
  readonly nextState: SimState;
  readonly events: readonly DomainEvent[];
}

export type StepWorld = (
  state: SimState,
  inputs: ReadonlyMap<RunnerId, InputFrame>,
  track: CompiledTrack,
) => StepOutcome;
```

* **`DomainEvent`의 다중 활용:** VFX/오디오 트리거, 카메라 연출, **하이라이트 리플레이 카메라 컷 자동 편성**, 그리고 Headless 테스트의 선언적 단언에 공통으로 사용됩니다.

### 3.5 불변 상태와 렌더링 객체 관리
* **도메인 코어(`sim/`):** 주자 8~12명 규모의 얕고 평탄한 불변 상태만 갱신하고, 거대한 정적 데이터(`CompiledTrack`)는 상태 외부의 읽기 전용 환경 인자로 분리해 복사 비용을 없앱니다.
* **렌더링 셸(`view/`):** 행렬·벡터 보간 및 파티클 루프는 **스냅샷 더블 버퍼링, 사전 할당 스크래치 벡터, 오브젝트 풀링**을 활용합니다. [시청각 승인](06-review-guide.md#pass-gate)에서는 메모리와 프레임 수치를 측정하거나 통과 조건으로 쓰지 않습니다.

## 개인 하이라이트와 전체 중계

[하이라이트 편성](../src/view/highlight-director.ts)은 시작과 결승을 확보하고 추종 이탈·동일 상대 추월·ZONE을 한 묶음으로 다룬다. 전체 중계에서만 빈 구간을 추격 시점으로 채운다. 원본 입력과 고정 시뮬레이션을 공유하고 [경기 중 만든 30틱 간격 인덱스](../src/app/replay-index.ts)로 다음 구간의 첫 틱 직전까지 복원한다. 복원에 쓰는 중간 사건은 화면과 소리에 전달하지 않는다. 편집점에서 잔여 이벤트와 이전 음원 예약을 끊고 실제 카메라에 맞춰 새 발소리를 배치한다. 원래 순위표·PB·고스트를 중계와 분리하고 Esc로 결과에 돌아간다. [검수 기록](review/S23.md)

[S33 추월 연속 장면](review/S33.md)은 [추종·이탈·추월 사건](../src/view/duel-cuts.ts)의 대상 ID와 순서를 맞춘다. 놓친 상대를 다시 따라붙어 ZONE으로 추월하는 경우에만 ‘재추격’으로 표시한다. 같은 촬영에서 자막만 달라질 때는 `lensStartTick`을 유지하고 렌즈를 다시 초기화하지 않는다. [두 선수 카메라](../src/view/duel-shot.ts)는 실제 뱅크의 월드 높이와 발·어깨·두상의 예상 화면 범위를 사용한다. 경기 로직은 중계의 대상·방향·자막을 읽지 않는다.

[중계 순위](../src/view/replay-rank.ts)는 각 재생 틱의 실제 순위 변화와 추월 사건을 짝짓는다. 두 사람을 따라가는 컷 뒤에 대열이 나오면 그 구도에서 새로 센다. 같은 렌즈에서 서로 다른 두 명 이상을 42틱 이내 간격으로 앞지르면 마지막 추월 후 108틱까지 출발 순위를 덧붙인다. 그 뒤 180틱 안에 같은 상대가 다시 앞서면 시작 대열의 등번호를 96틱 동안 남긴다. 바로 다음 순위 변화, 추종 이탈, 편집 점프, 판정 화면에서는 지난 설명을 지운다. [S36 기록](review/S36.md)

[중계 인덱스](../src/app/replay-index.ts)는 원 경기에서 같은 랩과 분기의 상대가 앞뒤 10m 안에 있던 마지막 틱을 기록한다. 통과한 상대의 시뮬레이션 위치는 선에 남으므로 통과 후 30틱까지만 센다. [편성기](../src/view/highlight-director.ts)는 마지막 160틱에 접전이 없을 때만 후방 190틱을 후방 94틱과 전방 96틱으로 나눈다. 간격 정보가 없거나 경기가 짧으면 후방을 유지한다. 마지막 64틱의 측면 판정은 공통이다. [S37 기록](review/S37.md)

## 두 대회와 기록의 경계

[경기 단위](../src/sim/course-scale.ts)는 코스를 컴파일할 때 고정한다. 두 대회는 기존 0.5 배치와 위상·접지·어깨 계산 및 고스트 변환을 쓴다. 별도 8인전 `coastal-shrine-m1-pack-v1`은 규칙·형상·모드를 함께 식별한다. 측정판에서는 바깥 차선, 뱅크, 횡이동을 포함한 한 틱의 이동량을 [3차원 경로](../src/sim/physics/metre-lane.ts)에서 풀고, 대열 회피량도 실제 횡이동에 반영한다. 위치·접촉·고스트·리플레이는 1 m 단위 좌표를 그대로 사용한다. 지름길은 실측한 자체 길이로 위상을 계산하고 본선 진입·합류 구간에 대응시켜 순위를 매긴다.

별도 경기는 기존 대회의 마지막 선택 키와 해금을 바꾸지 않는다. 신판 키의 무표기·판본 불일치·손상 기록은 덮어쓰지 않으며 해당 탭에서만 새 기록을 보관한다. 무표기 PB 호환은 기존 대회에만 적용한다.

[캠페인](../src/app/campaign.ts)은 두 대회와 별도 실거리 경기 JSON의 스키마와 ID를 확인한다. 첫 대회의 유효한 완주 기록이 진출 자격이다. 별도 해금 플래그를 두지 않는다. 개인 기록은 `project-stride:pb:<stageId>`, 출전 설정은 `project-stride:loadout:<stageId>`, 마지막 선택은 `project-stride:stage`에 보관한다. 설정은 주법과 신발, 스킬 중복과 예산을 다시 검증한다. ID가 없는 구형 PB는 저장 키를 기준으로 읽고 첫 표본을 0.1초로 둔다. 새 PB의 첫 표본은 0초다. 저장이 막히면 현재 탭의 메모리에서 계속한다. 편집한 코스는 공식 ID를 유지해도 연습으로만 처리한다.

v0.42.0부터 [개인 기록](../src/app/personal-record.ts)에 시드와 장비, 입력이 바뀐 틱을 보관한다. [고스트](../src/app/personal-playback.ts)는 별도 월드에서 같은 경기와 보간을 재생하고, 공식 경기와 순위·물리·음원·이벤트를 공유하지 않는다. 입력이 손상되었거나 원래 위치에서 1cm 넘게 벗어나면 저장된 위치 표본을 쓴다. 옛 기록의 장비는 추정하지 않는다. [표시](../src/view/personal-best.ts)는 독립된 깊이와 색상을 사용한다.

[트랙 컴파일](../src/sim/track-math.ts) 때 정규 경로와 분기의 안쪽 가장자리가 만나는 점을 찾는다. [분기면](../src/sim/junctions.ts)은 진입 판정 폭에서 그 점까지 동일한 꼭짓점을 공유한다. 두 갈래 모두 계단으로 이어지는 합류부는 [같은 단의 꼭짓점](../src/sim/junction-profile.ts)을 연결해 하나의 디딤면을 만든다. 계단 진입 분기, 한쪽에만 계단이 있는 경우, 경계 안에서 재질이 바뀌는 편집 코스는 각각의 면과 상단 접지 규칙을 유지한다. 경주 거리와 곡률은 기존 스플라인이 결정한다. 화면·Rapier·접지는 같은 삼각형 목록을 사용한다. 합류부에서는 경로를 합치기 전에 다른 쪽 도로를 밟을 수 있다. HUD는 선수 위치, 발소리와 입자는 해당 발의 접지 위치에서 실제로 밟은 면을 쓴다. 가속과 체력은 주행 경로의 기존 보간 가중치를 따른다. 대회 전환 시 이전 물리 월드와 코스 전용 GPU 자원을 해제하고 늦게 끝난 소품 로딩은 무시한다.
