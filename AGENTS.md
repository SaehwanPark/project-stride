# Project STRIDE — Agent Guide

**main v0.79.5** · [03 미나 G6 R02 대표 경기 통합 승인](https://github.com/SaehwanPark/project-stride/issues/302#issuecomment-8212292845). 01·02·03·04를 고정한다. [04 렌 G2 정지 시트 8장](docs/review/roster-reset.md#04-g2-정지-참조-시트)과 [G3 얼굴 R02 단독 정지 조형](docs/review/roster-reset.md#04-g3-얼굴-r02)을 승인했다. [04 헤어 H02](docs/review/roster-reset.md#04-g3-헤어-h02)는 단독 정지 조형만 승인했다. [체형 B01](docs/review/roster-reset.md#04-g3-체형-b01)은 정지 비례와 체형만 승인했다. 04 의상 C01은 보류됐고 [의상 C02](docs/review/roster-reset.md#04-g3-의상-c02)는 단독 정지 조형만 승인했다. [장비 F01](docs/review/roster-reset.md#04-g3-장비-f01)은 장비 단독 정지 조형만 승인했다. [04 G4 정적 전신 A01](docs/review/roster-reset.md#04-g4-정적-전신-a01)은 정지 조립만 승인됐다. [04 G5 M02](docs/review/roster-reset.md#04-g5-질주-m02)는 G6 진입에 한해 승인됐다. [04 G6 R01](docs/review/roster-reset.md#04-g6-대표-경기-r01)은 [대표 경기 통합만 승인됐다](https://github.com/SaehwanPark/project-stride/issues/302#issuecomment-8221826982).

[05 카이 G2 정지 시트 8장](docs/review/roster-reset.md#05-g2-정지-참조-시트)의 일관성과 [G3 얼굴 R02](docs/review/roster-reset.md#05-g3-얼굴-r02)의 단독 정지 조형을 승인했다. [G3 헤어 H02](docs/review/roster-reset.md#05-g3-헤어-h02)도 단독 정지 조형만 승인했다. [G3 체형 B01](docs/review/roster-reset.md#05-g3-체형-b01)의 정지 비례를 승인했다. [G3 의상 C02](docs/review/roster-reset.md#05-g3-의상-c02)는 의상 단독 정지 조형만 승인했다. [G3 장비 F01](docs/review/roster-reset.md#05-g3-장비-f01)까지 개별 정지 파츠 승인을 마쳤다. [G4 정적 전신 A01](docs/review/roster-reset.md#05-g4-정적-전신-a01)은 정지 조립만 승인됐다. 2027-01-02 [Dot G5 M01 한정 승인](https://github.com/SaehwanPark/project-stride/issues/301#issuecomment-8305582673)과 사용자 연속 개발 지시로 **05 G6 후보 제작·검수만** 허용한다. 05 G6 승인까지 06–08을 잠근다.

**[02–08 전면 기각 · Dot 승인 장부](docs/review/roster-reset.md)** · 01.100.1 원화·모델·모션과 기존 시연본을 보존한다. #193–199는 사용자 판정 실패다. #209·#212는 별도 보류다.

#298 반성회 G0 승인 전 제작 금지 → #299 신규 원화 7인 각각과 8인 로스터 전부 승인 전 시트·Blender 금지 → 한 명씩 #300 시트·각 파츠·정적 전신 → #301 공통 질주와 원속도 비교 → #302 실제 경기 승인 후 해당 선수만 main 병합. 매 단계 Dot의 독립 검수와 대상·단계·산출물 SHA-256을 명시한 승인 원문을 대조한다. 대기 시 보고하고 종료한다. 별도 재개 지시가 필요하다. 이 규칙이 아래 자체 검수·선병합·구 제작 순서보다 우선한다.

[G5 질주 모션과 NVIDIA Kimodo](docs/03-roadmap-qa-strategy.md#g5-질주-모션과-nvidia-kimodo) · 02 G4 승인과 별도 재개 지시 후 개발용 도구 검증부터 진행한다. 사전 설치·모션 생성 금지. 기존 단계별 독립 승인과 01 고정은 유지한다.

[Booca 연속 모션 참조](docs/review/booca-motion-reference.md) · G5에서만 선택적 관찰·진단. 실측·추정 분리, 라이선스 검토 전 이식 금지, 기존 독립 승인과 로스터 잠금 유지.

**02–08 재제작 외에는 시연 가능한 main 우선** · 정상 실행되는 체크포인트는 부분 범위와 미달·미확인 사항을 기록하고 병합한다. 미학·사용자 인수 대기로 Draft를 장기 유지하지 않는다. 미완료 이슈는 열어 두고 후속 교정은 최신 main에서 새 브랜치와 PR로 시작한다.

**[한이솔 실거리 제작 판정](docs/review/S102.md)** · 2026-12-28 18:51 EST 지시를 따른다. [주행 재감사](docs/review/isol-motion-reassessment.md)에서 기각한 구판은 보존한다. 01.100.1의 실제 지지와 전경·양팔, 가감속, 경합과 채택 외형을 검수했다. 구판 검수는 역사 기록이다. [선수별 전달 원본](assets-pipeline/characters/README.md)과 각 판본의 실제 경기·한계를 확인한다. #209·#212의 사용자 확인은 별도다.

웹 브라우저 기반 초고속 달리기 아케이드 레이싱 게임(PC 키보드+마우스, 싱글플레이 캠페인 & 고스트 타임어택).

[로드맵](docs/03-roadmap-qa-strategy.md)에서 해당 S 번호와 선행 이슈를 확인한다. 목표는 직접 만든 추월을 다시 보고 싶은 경험이다. 현재 구현과 목표를 구분하고 시청각 변경은 최종 출력으로 평가한다. 02–08 재제작 외의 제작 중 승인은 [AI 검수](docs/06-review-guide.md#제작-중-ai-검수)로 진행하며, 사람 검수는 제작 완료 후 비동기로 분리한다.

## S25 이후 최우선 지침

- **[01의 현행 제작 기준 #149 · S58–S69](docs/review/isol-from-scratch.md)**. v0.63.0의 [게임 인수와 한계](docs/review/S69.md) 및 [전달 원본](assets-pipeline/characters/01-rebuild/README.md)을 따른다. 기존 01과 S52–57은 미적 실패로 전면 기각됐다. [비공개 정본 원화·전문가 의견 및 시트](docs/review/isol-reference-sheets.md) → S58–59 실제 이미지 생성/마스터·상세 시트 → S60–66 신규 Blender 파츠 → S67 정적 전신 → S68 리깅·동작 → S69 실제 게임 인수. 기존 원형·메시·기하 생성 함수·표정/모션 키 재사용 금지. 한 파츠씩 절대 기준으로 판단하며 조합 미달이면 승인도 취소한다.
- **정본 Pass Gate: [06-review-guide.md](docs/06-review-guide.md#pass-gate)**. 실제 게임 검수는 PC Chrome 1280×720 DPR 1 WebGL2 기본 그래픽·효과·스테레오 한 가지; 정상 작동 및 시청각 품질만 판정한다. FPS·메모리·힙·프레임 시간(p95/p99)·드로콜은 통과·보류·롤백 근거가 아니다. 다중 환경·과도한 테스트·반복 계측·성능 최적화 금지. 정상 실행을 막는 결함만 관련 범위에서 바로 해결한다. S58–67의 정적 출력에 조기 인게임 검수를 강제하지 않는다.
- 절대 기준에 미달·미확인이면 해당 단계로 돌아간다. PR의 자기평가·같은 원형의 상대 비교·테스트 통과는 미학적 합격이 아니다. [독립 두 안](docs/06-review-guide.md#독립-두-안과-시각-판정)은 유의미한 가설 비교가 필요한 경우에만, 해당 단계의 적절한 자료로 시행한다. 정적·게임·사람·전문가 판정을 분리한다.
- 제작 중 사람 입력·결정·승인·자료를 요구하거나 기다리지 않는다. 필요한 원본이나 실제 이미지 생성 기능이 막히면 구체적 블로커로 보고한다. 정본과 시트는 임의로 대체하지 않고 비공개 보존한다. 사람 검수는 제작 후 비동기다.

**작업과 검수 중 스피커 출력 차단** · 검수용 브라우저는 전용 프로세스에 `--mute-audio`를 명시한다. 다른 앱도 물리 출력 없이 작업한다. 시스템 음소거와 음량, 기존 탭, 게임 기본 설정은 유지한다. 음소거를 해제하지 않는다. 소리는 필요할 때 파일·디지털 캡처와 기존 자료로 확인하고 청감 미확인은 따로 적는다.

## 검증 명령 (Verification Commands)

코드 변경분은 첫 네 명령을 한 번 적용한다. 런타임 무변화 문서·하네스 변경은 테스트·CI를 실행하지 않는다. 필요한 추가 검증만 [정본 게이트](docs/06-review-guide.md#pass-gate)에서 고른다.

- 타입 검사: `pnpm typecheck`
- 린트(계층 단절 포함): `pnpm lint`
- Tier 1 Headless 테스트: `pnpm test`
- 프로덕션 빌드: `pnpm build`
- 개발 서버: `pnpm dev` (`?testMode=1`로 결정론 수동 스텝 모드 진입)

## 정본 문서 (Canonical Docs)

- 기획·게임 루프·조작·튜닝: [01-game-design-proposal.md](docs/01-game-design-proposal.md)
- 아키텍처·도메인 ADT·에셋 파이프라인: [02-tech-architecture-domain.md](docs/02-tech-architecture-domain.md)
- 로드맵·3계층 QA 전략: [03-roadmap-qa-strategy.md](docs/03-roadmap-qa-strategy.md)
- 01 원화 기반 파츠별 리빌드: [isol-from-scratch.md](docs/review/isol-from-scratch.md) · [isol-reference-sheets.md](docs/review/isol-reference-sheets.md)
- 비주얼·인체·모션·시각 검수 기준: [04-visual-animation-spec.md](docs/04-visual-animation-spec.md)
- 소리·보이스·음악·공간 믹스 [05-audio-spec.md](docs/05-audio-spec.md)
- 현행 Pass Gate·실시간 검수 양식 [06-review-guide.md](docs/06-review-guide.md)
- 코딩 표준·언어별 가드레일: [coding-standards.md](docs/engineering/coding-standards.md)
- 테스트 전략·리팩토링 기준: [testing-strategy.md](docs/engineering/testing-strategy.md)
- 과거 작업·감사 탐색: [review/INDEX.md](docs/review/INDEX.md) (역사적 기록은 현행 작업 지시가 아님)
- 변경 이력·버전 규칙(`a.b.c`): [CHANGELOG.md](CHANGELOG.md)

## 핵심 불변식 (Non-Negotiable)

- **계층 단절:** `src/shared/`·`src/sim/`에서 `three` 및 브라우저 DOM API import 금지. (`src/view/`·`src/ui/`는 읽기 전용 스냅샷·이벤트만 소비.)
- **함수형 코어:** 상태 전이는 순수 함수(`StepWorld`)와 불변 데이터로 작성. `Math.random()` 금지(시드 PRNG 사용), 도메인 검증은 `throw` 대신 `Result`.
- **타입 안전:** Branded Types·직교 ADT·완전성 검사로 불가능한 상태를 타입으로 차단.
- **코드 규율:** 2스페이스 들여쓰기([.editorconfig](.editorconfig)), 작은 함수·파일, 린터·포맷터 적극 사용, 언어별 최적 패키지 매니저 사용(Python은 `uv`). 상세는 [coding-standards.md](docs/engineering/coding-standards.md).
- **테스트 게이트:** 계약 기반 유닛테스트만 유지하고 과도한 테스트 금지. **코드베이스/런타임 행동 변화가 없으면 테스트·CI를 실행하지 않는다.** 상세는 [testing-strategy.md](docs/engineering/testing-strategy.md).
- **UI 원칙:** 엔드유저 인지부하 최소화, 단정하고 유용한 UI, 동종 성공작 패턴 벤치마킹.
- **버전·문서:** 수직 슬라이스 완료 시 관련 문서와 [CHANGELOG.md](CHANGELOG.md)를 갱신하고, WIP PR부터 `main` 병합·브랜치 삭제까지 표준 워크플로를 따른다.
- **임시 산출물 정리:** 작업별로 임시 경로를 구분한다. 각 단계가 끝날 때 이번 작업에서 생성한 임시 파일·로그·빌드 및 테스트 산출물 중 다시 쓸 필요가 없다고 확인한 항목만 명시적으로 정리한다. 삭제 전 생성 주체와 활성 프로세스의 사용 여부를 확인한다. `/private/tmp` 등 공용 경로를 일괄 삭제하지 않는다. 다른 세션의 파일, 사용 중인 파일, 사용자 데이터, 보존할 검수 증거·빌드 산출물·캐시와 용도가 불분명한 항목은 남긴다.
- **검수 미디어 용량:** [검수 산출물 용량 관리](docs/06-review-guide.md#검수-산출물-용량-관리)를 따른다. 큰 중간 영상/프레임은 Git에 누적하지 않고, 판정에 필요한 대표 자료와 재현 기록만 보존한다.

## 작업별 스킬 라우팅

| 작업 유형 | 활성화할 스킬 |
| --- | --- |
| 수직 슬라이스 구현, PR/이슈 처리, `CHANGELOG` 갱신, `main` 병합 | [vertical-slice-workflow](.agents/skills/vertical-slice-workflow/SKILL.md) |
| `src/shared/`·`src/sim/` 도메인 모델, ADT, 물리, 튜닝, AI, `DomainEvent` | [stride-domain-modeling](.agents/skills/stride-domain-modeling/SKILL.md) |
| 테스트 작성·리팩토링, Headless 시뮬레이션, 밸런스·결정론, Playwright QA | [stride-headless-qa](.agents/skills/stride-headless-qa/SKILL.md) |
| Blender 모델링·리깅·키프레임·전용 선수·신발·모션·음원 인수, `VRoid`/`Mixamo`, `Bndrwe/bob` 프롭 빌드, 스플라인 코스 JSON | [stride-asset-pipeline](.agents/skills/stride-asset-pipeline/SKILL.md) |
| `src/ui/` 개러지·HUD·결과창·에디터 UX 및 화면 설계 | [stride-ui-design](.agents/skills/stride-ui-design/SKILL.md) |
| `src/view/` 카메라·모션·바람 물리·VFX·중계 하이라이트 리플레이 | [stride-replay-camera](.agents/skills/stride-replay-camera/SKILL.md) |
| 오디오 이벤트·발소리·풍압·근접 주자·보이스·음악·중계 믹스 | [stride-audio](.agents/skills/stride-audio/SKILL.md) |
