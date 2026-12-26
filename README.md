# Project STRIDE

> **내가 만든 역전을 다시 보고 싶은 초고속 달리기 레이싱.**

웹 브라우저에서 즐기는 **초고속 달리기 3D 아케이드 레이싱 게임**(PC 키보드 + 마우스, 싱글플레이 & 고스트 타임어택)입니다.  
차량 레이싱의 코너링·슬립스트림·튜닝 문법을 인간형 캐릭터의 보폭, 기울기, 체력 배분, 바람 물리로 재해석했습니다.

런타임 버전과 변경 이력은 [CHANGELOG.md](CHANGELOG.md)에서 확인할 수 있습니다.

현재는 해안 신사 한 코스를 달릴 수 있는 프로토타입입니다. [숲 출구부터 해안 추월까지의 20초](docs/review/S18.md)를 경기·중계·이른 이탈로 비교할 수 있습니다. [개발 로드맵](docs/03-roadmap-qa-strategy.md)에서 검수 기준과 남은 항목을 확인하세요. 전용 선수 한이솔과 러닝화 4종을 직접 고를 수 있고, 경기 중 체력에 따라 표정과 호흡이 달라집니다.

## 주요 특징

- **손맛 중심 수동 레이싱 메커니즘:** 관성이 실린 조향, 코너 린(Corner Lean) 및 탈출 가속, 바람막이 추종(Drafting) & 슬링샷 추월, 라스트 스퍼트 / **ZONE**, 체력 고갈 시 탈진(Bonk) 패널티.
- **개러지 튜닝 시스템:** 복잡한 육성 대신 코스에 맞춰 세팅을 즉시 교체합니다.
  - **주법 3종:** 피치(Pitch) · 스트라이드(Stride) · 밸런스(Balanced)
  - **러닝화 4종:** 에어로 카본 플라이 · 트레일 올그립 스파이크 · 하이드로 배수 러너 · 템포 하이브리드
  - **조건부 스킬 7종:** 코스트 예산(`8`) 내 조합 및 실시간 전후 스탯 변화(Δ) 레이더 차트 확인
- **테크니컬 스테이지 — 해안 신사 그랑프리 (`coastal-shrine`):** 5종 노면(아스팔트·더트·잔디·얕은 물·계단), 숲길 터널, 해안 절벽 다리, 붉은 도리이 신사 계단, 지름길 2종(`cliff_ledge_cut`, `shrine_back_alley`)을 포함하며 AI 라이벌 7명(총 8명)과 경쟁합니다.
- **서브컬처 3D 연출 & 리플레이:** 툰 셰이딩 캐릭터 리그(`@pixiv/three-vrm`), 코너링 다이나믹 스윙 카메라(자동 정면 복귀 Free Look), `InstancedMesh` 파티클 풀, 절차적 Web Audio 사운드, 완주 후 `DomainEvent` 기반 중계 하이라이트 리플레이, `localStorage` 개인 최고 기록(PB) 고스트 재생.
- **결정론 함수형 시뮬레이션:** 60Hz 순수 TypeScript + Rapier WASM 코어(`src/sim/`)와 Three.js 렌더링(`src/view/`)을 엄격히 분리해 브라우저와 Node Headless 환경에서 동일한 결과를 재현합니다.

## 빠른 시작

```bash
pnpm install
pnpm dev
```

브라우저에서 Vite 개발 서버 주소(기본 `http://localhost:5173`)를 열면 개러지 화면에서 튜닝 후 바로 레이스를 시작할 수 있습니다.

### URL 쿼리 모드

| URL 파라미터 | 설명 |
| --- | --- |
| 기본 (`/`) | 개러지(라이브 3D 캐릭터 쇼케이스) → 레이스 → 결과 & 하이라이트 리플레이 |
| `?editor=1` | 개발용 스플라인 에디터 열기. 닫은 뒤 개러지의 개발 도구에서 VRM·모션을 교체할 수 있습니다. |
| `?testMode=1` | 자동 루프를 정지하고 `window.__GAME_DEBUG__`로 수동 스텝·텔레메트리를 제어하는 결정론 QA 모드 |

## 조작 방법

| 입력 | 동작 |
| --- | --- |
| 개러지의 `Tab` / 방향키 / `Space` / `Enter` | 포커스 이동 / 탭·주법·신발 변경 / 스킬 선택 / 선택 항목에서 출발 |
| 준비 중 `Esc` 또는 건너뛰기 버튼 | 5.2초 소개를 생략하고 출발합니다. 누르고 있는 키는 첫 틱부터 적용됩니다. |
| `W` / `S` 또는 `↑` / `↓` | 페이스 조절 (가감속) |
| `A` / `D` 또는 `←` / `→` | 관성 조향 |
| `마우스 좌클릭` 또는 `Space` | 스퍼트 / ZONE 발동 |
| `마우스 우클릭` 또는 `Shift` | 코너 린 / 슬립스트림 추종 |
| `M` | 음소거 전환 (이 브라우저에 저장) |
| `마우스 이동` | 시점 회전(Free Look, 입력을 멈추면 자동 정면 복귀) |

## 개발 명령

```bash
pnpm typecheck     # TypeScript 엄격 타입 검사
pnpm lint          # ESLint 검사 (계층 단절·금지 API 포함)
pnpm format:check  # Prettier 포맷 확인 (수정은 pnpm format)
pnpm test          # Tier 1 Headless 시뮬레이션·밸런스·리플레이 계약 테스트 (Vitest)
pnpm build         # 타입 검사 + 프로덕션 빌드 (dist/)
pnpm preview       # 빌드 결과 미리보기 (http://localhost:4173)
```

## 디렉토리 구조

```text
project-stride/
├── src/
│   ├── shared/           # [의존성 0] Branded Types, Result, 직교 ADT, 트랙/스냅샷 스키마
│   ├── sim/              # [Headless 코어] 60Hz 순수 결정론 시뮬레이션, AI, 튜닝 솔버, Rapier WASM
│   ├── view/             # [Three.js 셸] 툰 셰이딩, 트랙 빌더, 러너 리그, 카메라, VFX, 오디오, 리플레이 연출
│   ├── ui/               # [HTML 오버레이] 개러지, 미니멀 HUD, 결과창, 개발용 스플라인 에디터
│   └── app/              # 입력 어댑터, 실시간/테스트 루프, 고스트 저장소, __GAME_DEBUG__ 브릿지
├── public/assets/        # 스테이지 JSON(coastal-shrine.json), 빌드된 GLB 프롭 및 manifest.json
├── assets-pipeline/      # Bndrwe/bob .pipe 프롭 스크립트 및 UV/bbox 검증 파이프라인(Python/uv)
├── tests/                # Headless 계약·오토파일럿·몬테카를로 밸런스·하이라이트 디렉터 테스트
└── docs/                 # 기획서, 기술 아키텍처, 로드맵/QA 전략, 엔지니어링 표준
```

> **핵심 아키텍처 불변식:** `src/shared/`와 `src/sim/`에서는 `three`, 브라우저 DOM API, `Math.random()`을 사용할 수 없으며 ESLint 규칙으로 강제됩니다.

## 3D 프롭 파이프라인 (선택)

`public/assets/props/`의 모듈형 정적 프롭 7종(`start_gate`, `guardrail`, `bridge_pillar`, `torii_gate`, `grandstand`, `lantern`, `stairs_step`)은 이미 빌드되어 포함되어 있어 **일반 실행에는 필요하지 않습니다**. 프롭 `.pipe` 스크립트를 수정해 다시 빌드할 때만 `Bndrwe/bob`과 `uv` 환경에서 실행합니다.

```bash
cd assets-pipeline
uv run python build_props.py
```

`build_props.py`는 각 `.pipe`를 GLB로 평가한 뒤 UV 주입(`glb_uv.py`)과 `bob inspect --json` 기반 watertight/`bbox` 검증을 수행하고 `public/assets/props/manifest.json`을 갱신합니다.

## 기술 스택

- **Language & Build:** TypeScript (Strict), Vite
- **3D & Character:** Three.js, `@pixiv/three-vrm`
- **Physics:** `@dimforge/rapier3d-compat` (WASM)
- **Test & Quality:** Vitest, ESLint, Prettier
- **Prop Assets:** `Bndrwe/bob`, Python (`uv`)

## 문서 안내

- [게임 기획 제안서](docs/01-game-design-proposal.md) — 컨셉, 코어 루프, 조작·튜닝 설계
- [기술 아키텍처 및 도메인 설계서](docs/02-tech-architecture-domain.md) — 5계층 구조, Branded Types, ADT
- [개발 로드맵 및 QA 전략서](docs/03-roadmap-qa-strategy.md) — 5단계 24개 이슈와 승인 기준
- [비주얼·인체·모션 구현 명세서](docs/04-visual-animation-spec.md) — V1~V6 구도·선수·접지·연기·환경·중계
- [오디오 명세](docs/05-audio-spec.md) — A1~A6 사건·풍압·발·공간·호흡·음악
- [감사 기준선과 검수표](docs/06-review-guide.md) — 비교 방법과 증거 양식
- [코딩 표준](docs/engineering/coding-standards.md) · [테스트 전략](docs/engineering/testing-strategy.md)
- [AGENTS.md](AGENTS.md) — AI 에이전트 작업 규율 및 스킬 라우팅
- [CHANGELOG.md](CHANGELOG.md) — 버전 규칙 및 변경 이력
